import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MessageSquare,
  Send,
  Search,
  Bot,
  UserCheck,
  RefreshCw,
  RotateCcw,
  User,
  Clock,
  CheckCheck,
  PauseCircle,
  PlayCircle,
  CloudUpload,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
} from 'lucide-react';
import { whatsappApi } from './APIcalls';
import { useWhatsAppFeature } from '../context/WhatsAppContext';

const formatTime = (iso) => {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    if (sameDay) {
      return d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit' }) +
      ' ' +
      d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
};

const WhatsAppDashboard = () => {
  const { whatsappBotEnabled } = useWhatsAppFeature();
  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'unread' | 'human' | 'ai'
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [backingUpIds, setBackingUpIds] = useState({});
  const [errorMsg, setErrorMsg] = useState('');
  const messagesEndRef = useRef(null);
  const selectedIdRef = useRef(null);

  useEffect(() => {
    selectedIdRef.current = selectedConv?.id || null;
  }, [selectedConv]);

  const fetchConversations = useCallback(async (silent = false) => {
    if (!silent) setLoadingConvs(true);
    try {
      const data = await whatsappApi.getConversations(search, filter === 'all' ? '' : filter);
      const list = data?.conversations || [];
      setConversations(list);
      if (selectedIdRef.current) {
        const updated = list.find((c) => c.id === selectedIdRef.current);
        if (updated) {
          setSelectedConv((prev) => (prev ? { ...prev, ...updated } : updated));
        }
      }
    } catch (err) {
      console.error('Error loading WhatsApp conversations:', err);
    } finally {
      if (!silent) setLoadingConvs(false);
    }
  }, [search, filter]);

  const fetchMessages = useCallback(async (convId, silent = false) => {
    if (!convId) return;
    if (!silent) setLoadingMsgs(true);
    try {
      const data = await whatsappApi.getMessages(convId);
      setMessages(data?.messages || []);
      if (data?.conversation) {
        setSelectedConv(data.conversation);
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, ...data.conversation } : c))
        );
      }
    } catch (err) {
      if (err?.response?.status === 404) {
        setSelectedConv(null);
        setMessages([]);
        return;
      }
      console.error('Error loading WhatsApp messages:', err);
    } finally {
      if (!silent) setLoadingMsgs(false);
    }
  }, []);

  useEffect(() => {
    fetchConversations(false);
  }, [fetchConversations]);

  // Live 3-second polling for real-time updates
  useEffect(() => {
    const timer = setInterval(() => {
      fetchConversations(true);
      if (selectedIdRef.current) {
        fetchMessages(selectedIdRef.current, true);
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [fetchConversations, fetchMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedConv?.id]);

  const handleSelectConversation = (conv) => {
    setSelectedConv(conv);
    setErrorMsg('');
    fetchMessages(conv.id, false);
  };

  const handleSendReply = async (e) => {
    if (e) e.preventDefault();
    const text = replyText.trim();
    if (!text || !selectedConv || sending) return;
    setSending(true);
    setErrorMsg('');
    try {
      const res = await whatsappApi.reply(selectedConv.id, text);
      setReplyText('');
      if (res?.message) {
        setMessages((prev) => [...prev, res.message]);
      }
      setSelectedConv((prev) => (prev ? { ...prev, ai_paused: Boolean(res?.ai_paused) } : prev));
      fetchConversations(true);
    } catch (err) {
      console.error('Failed to send WhatsApp reply:', err);
      setErrorMsg('שליחת ההודעה נכשלה. בדוק חיבור ל-Telnyx ונסה שוב.');
    } finally {
      setSending(false);
    }
  };

  const handleToggleAi = async () => {
    if (!selectedConv) return;
    try {
      const res = await whatsappApi.toggleAi(selectedConv.id, !selectedConv.ai_paused);
      setSelectedConv((prev) => (prev ? { ...prev, ai_paused: Boolean(res?.ai_paused) } : prev));
      setConversations((prev) =>
        prev.map((c) => (c.id === selectedConv.id ? { ...c, ai_paused: Boolean(res?.ai_paused) } : c))
      );
    } catch (err) {
      console.error('Failed to toggle AI:', err);
    }
  };

  const handleResetMemory = async () => {
    if (!selectedConv) return;
    if (!window.confirm('לאפס את זיכרון השיחה של הבוט עבור לקוח זה? (ההיסטוריה במסך תישמר)')) return;
    try {
      await whatsappApi.resetConversation(selectedConv.id);
    } catch (err) {
      console.error('Failed to reset conversation memory:', err);
    }
  };

  const handleBackupMedia = async (msg) => {
    if (!msg?.id || backingUpIds[msg.id]) return;
    setBackingUpIds((prev) => ({ ...prev, [msg.id]: true }));
    setErrorMsg('');
    try {
      const res = await whatsappApi.backupMedia(msg.id);
      if (res?.media_r2_url) {
        setMessages((prev) =>
          prev.map((item) =>
            item.id === msg.id
              ? { ...item, is_backed_up: true, media_r2_url: res.media_r2_url }
              : item
          )
        );
      }
    } catch (err) {
      console.error('Failed to backup WhatsApp media:', err);
      setErrorMsg('גיבוי המדיה לענן נכשל. ייתכן שהקישור מ-Telnyx פג תוקף.');
    } finally {
      setBackingUpIds((prev) => ({ ...prev, [msg.id]: false }));
    }
  };

  const totalUnread = conversations.reduce((acc, c) => acc + (c.unread_count || 0), 0);

  return (
    <div dir="rtl" style={styles.page}>
      {/* Top Status Banner */}
      <div style={styles.topBar}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={styles.logoBadge}>
            <MessageSquare size={22} color="#ffffff" />
          </div>
          <div>
            <h1 style={styles.title}>מרכז הודעות WhatsApp בזמן אמת</h1>
            <p style={styles.subtitle}>
              מעקב חי אחרי שיחות, השתלטות נציג אנושי ומענה ישיר ללקוחות
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span style={styles.botStatusPill(whatsappBotEnabled)}>
            <Bot size={15} />
            {whatsappBotEnabled ? 'בוט AI פעיל אוטומטית' : 'בוט AI כבוי (האזנה בלבד)'}
          </span>
          {totalUnread > 0 && (
            <span style={styles.unreadPill}>{totalUnread} הודעות שלא נקראו</span>
          )}
          <button
            type="button"
            onClick={() => {
              fetchConversations(false);
              if (selectedConv) fetchMessages(selectedConv.id, false);
            }}
            style={styles.refreshBtn}
            title="רענן עכשיו"
          >
            <RefreshCw size={15} />
            רענן
          </button>
        </div>
      </div>

      {/* Split-Pane WhatsApp Inbox */}
      <div style={styles.splitContainer}>
        {/* Right Pane: Conversation List */}
        <div style={styles.sidebar}>
          <div style={styles.searchBox}>
            <Search size={16} color="#64748b" />
            <input
              type="text"
              placeholder="חיפוש לפי טלפון, שם או תוכן..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={styles.searchInput}
            />
          </div>

          <div style={styles.filterTabs}>
            {[
              { id: 'all', label: 'הכל' },
              { id: 'unread', label: 'לא נקראו' },
              { id: 'human', label: 'השתלטות נציג' },
              { id: 'ai', label: 'בוט פעיל' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                style={styles.filterTab(filter === tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={styles.convList}>
            {loadingConvs && conversations.length === 0 ? (
              <div style={styles.emptyState}>טוען שיחות...</div>
            ) : conversations.length === 0 ? (
              <div style={styles.emptyState}>אין שיחות וואטסאפ להצגה עדיין.</div>
            ) : (
              conversations.map((conv) => {
                const isSelected = selectedConv?.id === conv.id;
                return (
                  <div
                    key={conv.id}
                    onClick={() => handleSelectConversation(conv)}
                    style={styles.convItem(isSelected)}
                  >
                    <div style={styles.convAvatar(conv.ai_paused)}>
                      {conv.ai_paused ? <UserCheck size={18} /> : <Bot size={18} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <span style={styles.convName}>
                          {conv.contact_name ? `${conv.contact_name} (${conv.phone_number})` : conv.phone_number}
                        </span>
                        <span style={styles.convTime}>{formatTime(conv.last_message_at)}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px', gap: '6px' }}>
                        <span style={styles.convPreview}>
                          {conv.last_message_sender === 'ai'
                            ? '🤖 '
                            : conv.last_message_sender === 'human'
                            ? '👤 '
                            : ''}
                          {conv.last_message_text || 'שיחה חדשה'}
                        </span>
                        {conv.unread_count > 0 && (
                          <span style={styles.unreadBadge}>{conv.unread_count}</span>
                        )}
                      </div>
                      <div style={{ marginTop: '4px' }}>
                        <span style={styles.modeTag(conv.ai_paused)}>
                          {conv.ai_paused ? 'נציג אנושי (בוט מושהה)' : 'בוט AI פעיל'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Left Pane: Active Chat Window */}
        <div style={styles.chatArea}>
          {!selectedConv ? (
            <div style={styles.noChatSelected}>
              <MessageSquare size={48} color="#94a3b8" />
              <h3 style={{ margin: '12px 0 4px', color: '#334155' }}>בחר שיחה לצפייה ומענה בזמן אמת</h3>
              <p style={{ margin: 0, color: '#64748b', fontSize: '0.9rem' }}>
                כל הודעה שנכנסת מתעדכנת אוטומטית כל 3 שניות. תוכל לענות ישירות מכאן בכל רגע.
              </p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div style={styles.chatHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={styles.convAvatar(selectedConv.ai_paused)}>
                    <User size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>
                      {selectedConv.contact_name || selectedConv.phone_number}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b', direction: 'ltr', textAlign: 'right' }}>
                      {selectedConv.phone_number}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleToggleAi}
                    style={styles.takeoverBtn(selectedConv.ai_paused)}
                    title={selectedConv.ai_paused ? 'החזר את הבוט לפעולה' : 'השהה את הבוט ועבור למענה ידני'}
                  >
                    {selectedConv.ai_paused ? <PlayCircle size={16} /> : <PauseCircle size={16} />}
                    {selectedConv.ai_paused ? 'החזר לבוט AI' : 'השהה בוט (מענה ידני)'}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetMemory}
                    style={styles.resetBtn}
                    title="אפס זיכרון קצר-טווח של הבוט"
                  >
                    <RotateCcw size={15} />
                    אפס זיכרון בוט
                  </button>
                </div>
              </div>

              {/* Messages Feed */}
              <div style={styles.messagesFeed}>
                {loadingMsgs && messages.length === 0 ? (
                  <div style={styles.emptyState}>טוען הודעות...</div>
                ) : messages.length === 0 ? (
                  <div style={styles.emptyState}>אין הודעות בשיחה זו.</div>
                ) : (
                  messages.map((m, idx) => {
                    const isOutbound = m.direction === 'outbound' || m.sender !== 'user';
                    const senderLabel =
                      m.sender === 'ai'
                        ? '🤖 בוט AI (עומר)'
                        : m.sender === 'human'
                        ? '👤 נציג אנושי'
                        : 'לקוח';
                    const mediaSrc = m.has_media ? whatsappApi.getMediaUrl(m) : '';
                    const mime = (m.media_mime_type || '').toLowerCase();
                    const isPlaceholderBody =
                      m.has_media && /^\[(image|video|audio|voice|document|sticker)\]$/i.test((m.body || '').trim());
                    const isBackingUp = Boolean(backingUpIds[m.id]);

                    return (
                      <div key={m.id || idx} style={styles.msgRow(isOutbound)}>
                        <div style={styles.msgBubble(m.sender)}>
                          <div style={styles.msgSenderTag(m.sender)}>{senderLabel}</div>
                          {m.has_media && mediaSrc && (
                            <div style={styles.mediaWrapper}>
                              {m.msg_type === 'image' || m.msg_type === 'sticker' || mime.startsWith('image/') ? (
                                <a href={mediaSrc} target="_blank" rel="noopener noreferrer">
                                  <img
                                    src={mediaSrc}
                                    alt={m.media_filename || 'תמונה'}
                                    loading="lazy"
                                    style={styles.mediaImage}
                                  />
                                </a>
                              ) : m.msg_type === 'video' || mime.startsWith('video/') ? (
                                <video
                                  controls
                                  preload="metadata"
                                  src={mediaSrc}
                                  style={styles.mediaVideo}
                                />
                              ) : m.msg_type === 'audio' || m.msg_type === 'voice' || mime.startsWith('audio/') ? (
                                <audio
                                  controls
                                  preload="none"
                                  src={mediaSrc}
                                  style={styles.mediaAudio}
                                />
                              ) : (
                                <a
                                  href={mediaSrc}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={styles.mediaDocLink}
                                >
                                  <FileText size={16} />
                                  <span>{m.media_filename || 'קובץ מצורף'}</span>
                                </a>
                              )}

                              <div style={styles.mediaActions}>
                                <a
                                  href={mediaSrc}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={styles.mediaOpenLink}
                                >
                                  <ExternalLink size={13} />
                                  <span>פתח מדיה</span>
                                </a>
                                {m.is_backed_up && m.media_r2_url ? (
                                  <a
                                    href={m.media_r2_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={styles.backedUpBadge}
                                    title="שמור בענן R2"
                                  >
                                    <CheckCircle2 size={13} />
                                    <span>מגובה בענן</span>
                                  </a>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleBackupMedia(m)}
                                    disabled={isBackingUp}
                                    style={styles.backupBtn(isBackingUp)}
                                    title="הורד מ-Telnyx ושמור לצמיתות בענן (R2)"
                                  >
                                    {isBackingUp ? <Loader2 size={13} /> : <CloudUpload size={13} />}
                                    <span>{isBackingUp ? 'מגבה...' : 'גבה לענן (R2)'}</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                          {!isPlaceholderBody && m.body && <div style={styles.msgBody}>{m.body}</div>}
                          <div style={styles.msgMeta}>
                            <Clock size={11} />
                            <span>{formatTime(m.created_at)}</span>
                            {isOutbound && <CheckCheck size={13} color="#0284c7" />}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Error Banner */}
              {errorMsg && <div style={styles.errorBanner}>{errorMsg}</div>}

              {/* Reply Input */}
              <form onSubmit={handleSendReply} style={styles.composer}>
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="כתוב הודעה ישירות ללקוח בוואטסאפ..."
                  disabled={sending}
                  style={styles.composerInput}
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  style={styles.sendBtn(sending || !replyText.trim())}
                >
                  <Send size={16} />
                  {sending ? 'שולח...' : 'שלח'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const styles = {
  page: {
    padding: '1.25rem 1.5rem',
    maxWidth: '1380px',
    margin: '0 auto',
    fontFamily: "'Segoe UI', Roboto, Arial, sans-serif",
  },
  topBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    marginBottom: '1rem',
    backgroundColor: '#ffffff',
    padding: '1rem 1.25rem',
    borderRadius: '14px',
    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.06)',
  },
  logoBadge: {
    width: '44px',
    height: '44px',
    borderRadius: '12px',
    backgroundColor: '#16a34a',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { margin: 0, fontSize: '1.35rem', fontWeight: 700, color: '#0f172a' },
  subtitle: { margin: '2px 0 0', fontSize: '0.86rem', color: '#64748b' },
  botStatusPill: (active) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    borderRadius: '999px',
    fontSize: '0.82rem',
    fontWeight: 600,
    backgroundColor: active ? '#dcfce7' : '#fee2e2',
    color: active ? '#166534' : '#991b1b',
  }),
  unreadPill: {
    padding: '6px 12px',
    borderRadius: '999px',
    fontSize: '0.82rem',
    fontWeight: 700,
    backgroundColor: '#fef3c7',
    color: '#92400e',
  },
  refreshBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '7px 14px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#f8fafc',
    color: '#334155',
    fontWeight: 600,
    cursor: 'pointer',
  },
  splitContainer: {
    display: 'grid',
    gridTemplateColumns: '360px 1fr',
    height: '72vh',
    minHeight: '540px',
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    overflow: 'hidden',
    boxShadow: '0 6px 24px rgba(15, 23, 42, 0.08)',
    border: '1px solid #e2e8f0',
  },
  sidebar: {
    borderLeft: '1px solid #e2e8f0',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#f8fafc',
    minHeight: 0,
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    margin: '12px',
    padding: '8px 12px',
    backgroundColor: '#ffffff',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
  },
  searchInput: {
    border: 'none',
    outline: 'none',
    width: '100%',
    fontSize: '0.9rem',
    backgroundColor: 'transparent',
  },
  filterTabs: {
    display: 'flex',
    gap: '6px',
    padding: '0 12px 10px',
    borderBottom: '1px solid #e2e8f0',
    flexWrap: 'wrap',
  },
  filterTab: (active) => ({
    padding: '5px 10px',
    borderRadius: '999px',
    border: 'none',
    fontSize: '0.78rem',
    fontWeight: 600,
    cursor: 'pointer',
    backgroundColor: active ? '#16a34a' : '#e2e8f0',
    color: active ? '#ffffff' : '#334155',
  }),
  convList: { flex: 1, overflowY: 'auto' },
  convItem: (selected) => ({
    display: 'flex',
    gap: '10px',
    padding: '12px 14px',
    cursor: 'pointer',
    borderBottom: '1px solid #e2e8f0',
    backgroundColor: selected ? '#ecfdf5' : '#ffffff',
    borderRight: selected ? '4px solid #16a34a' : '4px solid transparent',
  }),
  convAvatar: (paused) => ({
    width: '38px',
    height: '38px',
    borderRadius: '50%',
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: paused ? '#dbeafe' : '#dcfce7',
    color: paused ? '#1d4ed8' : '#15803d',
  }),
  convName: {
    fontWeight: 700,
    fontSize: '0.9rem',
    color: '#0f172a',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  convTime: { fontSize: '0.74rem', color: '#64748b', flexShrink: 0 },
  convPreview: {
    fontSize: '0.82rem',
    color: '#475569',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  unreadBadge: {
    backgroundColor: '#16a34a',
    color: '#ffffff',
    borderRadius: '999px',
    padding: '1px 7px',
    fontSize: '0.74rem',
    fontWeight: 700,
  },
  modeTag: (paused) => ({
    display: 'inline-block',
    fontSize: '0.7rem',
    fontWeight: 600,
    padding: '2px 7px',
    borderRadius: '6px',
    backgroundColor: paused ? '#eff6ff' : '#f0fdf4',
    color: paused ? '#1d4ed8' : '#15803d',
  }),
  chatArea: {
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#efeae2',
    minHeight: 0,
  },
  noChatSelected: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
    padding: '2rem',
    textAlign: 'center',
  },
  chatHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 18px',
    backgroundColor: '#ffffff',
    borderBottom: '1px solid #e2e8f0',
    gap: '10px',
    flexWrap: 'wrap',
  },
  takeoverBtn: (paused) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '7px 12px',
    borderRadius: '8px',
    border: 'none',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
    backgroundColor: paused ? '#16a34a' : '#2563eb',
    color: '#ffffff',
  }),
  resetBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '7px 11px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#475569',
    fontSize: '0.8rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  messagesFeed: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  msgRow: (isOutbound) => ({
    display: 'flex',
    justifyContent: isOutbound ? 'flex-start' : 'flex-end',
  }),
  msgBubble: (sender) => ({
    maxWidth: '72%',
    padding: '10px 14px',
    borderRadius: '12px',
    boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
    backgroundColor:
      sender === 'ai' ? '#dcf8c6' : sender === 'human' ? '#dbeafe' : '#ffffff',
    color: '#0f172a',
  }),
  msgSenderTag: (sender) => ({
    fontSize: '0.72rem',
    fontWeight: 700,
    marginBottom: '4px',
    color: sender === 'ai' ? '#166534' : sender === 'human' ? '#1e40af' : '#475569',
  }),
  msgBody: { fontSize: '0.93rem', lineHeight: 1.45, whiteSpace: 'pre-wrap' },
  msgMeta: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    justifyContent: 'flex-end',
    marginTop: '4px',
    fontSize: '0.7rem',
    color: '#64748b',
  },
  errorBanner: {
    padding: '8px 16px',
    backgroundColor: '#fef2f2',
    color: '#b91c1c',
    fontSize: '0.84rem',
    fontWeight: 600,
    borderTop: '1px solid #fecaca',
  },
  composer: {
    display: 'flex',
    gap: '10px',
    padding: '12px 16px',
    backgroundColor: '#f0f2f5',
    borderTop: '1px solid #e2e8f0',
  },
  composerInput: {
    flex: 1,
    padding: '10px 14px',
    borderRadius: '24px',
    border: '1px solid #cbd5e1',
    outline: 'none',
    fontSize: '0.94rem',
    backgroundColor: '#ffffff',
  },
  sendBtn: (disabled) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '10px 20px',
    borderRadius: '24px',
    border: 'none',
    backgroundColor: disabled ? '#94a3b8' : '#16a34a',
    color: '#ffffff',
    fontWeight: 700,
    cursor: disabled ? 'not-allowed' : 'pointer',
  }),
  emptyState: {
    padding: '2rem',
    textAlign: 'center',
    color: '#64748b',
    fontSize: '0.9rem',
  },
  mediaWrapper: {
    marginBottom: '6px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  mediaImage: {
    maxWidth: '260px',
    maxHeight: '260px',
    borderRadius: '8px',
    objectFit: 'cover',
    display: 'block',
  },
  mediaVideo: {
    maxWidth: '280px',
    maxHeight: '260px',
    borderRadius: '8px',
    backgroundColor: '#0f172a',
    display: 'block',
  },
  mediaAudio: {
    width: '250px',
    maxWidth: '100%',
    height: '36px',
  },
  mediaDocLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 12px',
    borderRadius: '8px',
    backgroundColor: '#f1f5f9',
    color: '#0f172a',
    textDecoration: 'none',
    fontSize: '0.85rem',
    fontWeight: 600,
  },
  mediaActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
  },
  mediaOpenLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.76rem',
    color: '#0284c7',
    textDecoration: 'none',
    fontWeight: 600,
  },
  backedUpBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 8px',
    borderRadius: '999px',
    backgroundColor: '#dcfce7',
    color: '#15803d',
    fontSize: '0.74rem',
    fontWeight: 700,
    textDecoration: 'none',
  },
  backupBtn: (disabled) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 9px',
    borderRadius: '999px',
    border: '1px solid #cbd5e1',
    backgroundColor: disabled ? '#e2e8f0' : '#f8fafc',
    color: '#334155',
    fontSize: '0.74rem',
    fontWeight: 600,
    cursor: disabled ? 'not-allowed' : 'pointer',
  }),
};

export default WhatsAppDashboard;
