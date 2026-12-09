import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Bell,
  Mail,
  Plus,
  X,
  Check,
  Loader2,
  AlertCircle,
  Trash2,
} from 'lucide-react';

const DEFAULT_EMAIL = 'bot10.info@gmail.com';

const KeywordAlertsModal = ({ isOpen, onClose, onSaved }) => {
  const baseURL = process.env.REACT_APP_API_URL || 'http://localhost:8000';
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isEnabled, setIsEnabled] = useState(true);
  const [recipientEmail, setRecipientEmail] = useState(DEFAULT_EMAIL);
  const [speakerScope, setSpeakerScope] = useState('both');
  const [keywords, setKeywords] = useState([]);
  const [newKeyword, setNewKeyword] = useState('');
  const [feedback, setFeedback] = useState(null);

  const getHeaders = () => {
    const apiKey = process.env.REACT_APP_BACKEND_API_KEY;
    return apiKey ? { 'X-API-Key': apiKey } : {};
  };

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const fetchSettings = async () => {
      setLoading(true);
      setFeedback(null);
      try {
        const res = await axios.get(`${baseURL}/api/keyword-alerts/settings/`, {
          headers: getHeaders(),
        });
        if (!active) return;
        const data = res.data || {};
        setIsEnabled(data.is_enabled !== undefined ? Boolean(data.is_enabled) : true);
        setRecipientEmail(data.recipient_email || DEFAULT_EMAIL);
        setSpeakerScope(data.speaker_scope || 'both');
        setKeywords(Array.isArray(data.keywords) ? data.keywords : []);
      } catch (err) {
        if (!active) return;
        setFeedback({
          type: 'error',
          text: 'שגיאה בטעינת הגדרות ההתראות מהשרת.',
        });
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchSettings();
    return () => {
      active = false;
    };
  }, [isOpen, baseURL]);

  if (!isOpen) return null;

  const handleAddKeywords = () => {
    const parts = newKeyword
      .split(/[,\n;]+/)
      .map((item) => item.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    setKeywords((prev) => {
      const existingLower = new Set(prev.map((k) => k.toLowerCase()));
      const next = [...prev];
      parts.forEach((word) => {
        if (!existingLower.has(word.toLowerCase())) {
          existingLower.add(word.toLowerCase());
          next.push(word);
        }
      });
      return next;
    });
    setNewKeyword('');
    setFeedback(null);
  };

  const handleRemoveKeyword = (wordToRemove) => {
    setKeywords((prev) => prev.filter((k) => k !== wordToRemove));
    setFeedback(null);
  };

  const handleClearAll = () => {
    setKeywords([]);
    setFeedback(null);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddKeywords();
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      let mergedKeywords = [...keywords];
      const pendingParts = newKeyword
        .split(/[,\n;]+/)
        .map((item) => item.trim())
        .filter(Boolean);
      if (pendingParts.length > 0) {
        const existingLower = new Set(mergedKeywords.map((k) => k.toLowerCase()));
        pendingParts.forEach((word) => {
          if (!existingLower.has(word.toLowerCase())) {
            existingLower.add(word.toLowerCase());
            mergedKeywords.push(word);
          }
        });
        setKeywords(mergedKeywords);
        setNewKeyword('');
      }

      const payload = {
        is_enabled: isEnabled,
        recipient_email: (recipientEmail || '').trim() || DEFAULT_EMAIL,
        speaker_scope: speakerScope,
        keywords: mergedKeywords,
      };
      const res = await axios.post(
        `${baseURL}/api/keyword-alerts/settings/update/`,
        payload,
        { headers: getHeaders() }
      );
      const saved = res.data || payload;
      setIsEnabled(Boolean(saved.is_enabled));
      setRecipientEmail(saved.recipient_email || DEFAULT_EMAIL);
      setSpeakerScope(saved.speaker_scope || 'both');
      setKeywords(Array.isArray(saved.keywords) ? saved.keywords : mergedKeywords);
      setFeedback({
        type: 'success',
        text: 'ההגדרות נשמרו בהצלחה! התראות יישלחו מיד בזמן שיחה.',
      });
      if (onSaved) onSaved(saved);
    } catch (err) {
      const msg =
        err?.response?.data?.error || 'אירעה שגיאה בשמירת הגדרות ההתראות.';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setSaving(false);
    }
  };

  const s = {
    overlay: {
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.58)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '1rem',
      direction: 'rtl',
    },
    modal: {
      backgroundColor: '#ffffff',
      width: '100%',
      maxWidth: '640px',
      maxHeight: '90vh',
      borderRadius: '24px',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.28)',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    },
    header: {
      padding: '20px 24px',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
      color: '#ffffff',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '12px',
    },
    headerTitleWrap: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
    },
    iconBox: {
      width: '42px',
      height: '42px',
      borderRadius: '12px',
      backgroundColor: 'rgba(59, 130, 246, 0.22)',
      color: '#60a5fa',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    closeBtn: {
      background: 'rgba(255,255,255,0.1)',
      border: 'none',
      color: '#e2e8f0',
      width: '36px',
      height: '36px',
      borderRadius: '10px',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    body: {
      padding: '24px',
      overflowY: 'auto',
      display: 'flex',
      flexDirection: 'column',
      gap: '18px',
    },
    card: {
      backgroundColor: '#f8fafc',
      border: '1px solid #e2e8f0',
      borderRadius: '16px',
      padding: '14px 16px',
    },
    label: {
      display: 'block',
      fontSize: '0.88rem',
      fontWeight: '700',
      color: '#334155',
      marginBottom: '8px',
    },
    input: {
      width: '100%',
      padding: '10px 14px',
      borderRadius: '12px',
      border: '1px solid #cbd5e1',
      fontSize: '0.95rem',
      color: '#0f172a',
      backgroundColor: '#ffffff',
      boxSizing: 'border-box',
      outline: 'none',
    },
    addRow: {
      display: 'flex',
      gap: '10px',
      alignItems: 'center',
    },
    addBtn: {
      backgroundColor: '#2563eb',
      color: '#ffffff',
      border: 'none',
      borderRadius: '12px',
      padding: '10px 16px',
      fontSize: '0.92rem',
      fontWeight: '700',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      whiteSpace: 'nowrap',
    },
    chipsWrap: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '8px',
      marginTop: '12px',
    },
    chip: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      backgroundColor: '#eff6ff',
      color: '#1d4ed8',
      border: '1px solid #bfdbfe',
      padding: '6px 12px',
      borderRadius: '999px',
      fontSize: '0.88rem',
      fontWeight: '600',
    },
    chipRemove: {
      background: 'transparent',
      border: 'none',
      color: '#1d4ed8',
      cursor: 'pointer',
      padding: 0,
      display: 'flex',
      alignItems: 'center',
    },
    footer: {
      padding: '16px 24px',
      borderTop: '1px solid #e2e8f0',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '12px',
      backgroundColor: '#f8fafc',
    },
    saveBtn: {
      backgroundColor: '#10b981',
      color: '#ffffff',
      border: 'none',
      borderRadius: '12px',
      padding: '10px 22px',
      fontSize: '0.95rem',
      fontWeight: '700',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
    },
    cancelBtn: {
      backgroundColor: '#ffffff',
      color: '#475569',
      border: '1px solid #cbd5e1',
      borderRadius: '12px',
      padding: '10px 18px',
      fontSize: '0.92rem',
      fontWeight: '600',
      cursor: 'pointer',
    },
  };

  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={s.modal} onClick={(e) => e.stopPropagation()}>
        <div style={s.header}>
          <div style={s.headerTitleWrap}>
            <div style={s.iconBox}>
              <Bell size={22} />
            </div>
            <div>
              <div style={{ fontSize: '1.15rem', fontWeight: '800' }}>
                התראות מילים בזמן אמת במייל
              </div>
              <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '2px' }}>
                כל מילה שתוגדר כאן תשלח התראה מיידית למייל ברגע שתיאמר בשיחה
              </div>
            </div>
          </div>
          <button style={s.closeBtn} onClick={onClose} aria-label="סגור">
            <X size={18} />
          </button>
        </div>

        <div style={s.body}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 0', color: '#64748b' }}>
              <Loader2 size={32} style={{ animation: 'spin 1s linear infinite' }} />
              <div style={{ marginTop: '10px', fontWeight: '600' }}>טוען הגדרות...</div>
            </div>
          ) : (
            <>
              <div
                style={{
                  ...s.card,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: '700', color: '#0f172a', fontSize: '0.95rem' }}>
                    סטטוס התראות
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                    {isEnabled
                      ? 'פעיל — נשלח מייל מיידי בזיהוי מילה בשיחה'
                      : 'מושבת — לא יישלחו התראות מייל'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEnabled((v) => !v)}
                  style={{
                    backgroundColor: isEnabled ? '#10b981' : '#cbd5e1',
                    color: isEnabled ? '#ffffff' : '#334155',
                    border: 'none',
                    borderRadius: '999px',
                    padding: '8px 16px',
                    fontWeight: '700',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  {isEnabled ? 'פעיל' : 'כבוי'}
                </button>
              </div>

              <div style={s.card}>
                <label style={s.label}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Mail size={15} color="#2563eb" />
                    כתובת מייל לקבלת ההתראות
                  </span>
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder={DEFAULT_EMAIL}
                  style={s.input}
                />
              </div>

              <div style={s.card}>
                <label style={s.label}>מתי לשלוח התראה?</label>
                <select
                  value={speakerScope}
                  onChange={(e) => setSpeakerScope(e.target.value)}
                  style={s.input}
                >
                  <option value="both">כשנאמר ע״י הלקוח או הבוט (מומלץ)</option>
                  <option value="user">כשנאמר ע״י הלקוח בלבד</option>
                  <option value="ai">כשנאמר ע״י הבוט בלבד</option>
                </select>
              </div>

              <div style={s.card}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '8px',
                  }}
                >
                  <label style={{ ...s.label, marginBottom: 0 }}>
                    מילים או ביטויים למעקב ({keywords.length})
                  </label>
                  {keywords.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#dc2626',
                        fontSize: '0.82rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Trash2 size={14} />
                      נקה הכל
                    </button>
                  )}
                </div>

                <div style={s.addRow}>
                  <input
                    type="text"
                    value={newKeyword}
                    onChange={(e) => setNewKeyword(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="הקלד מילה או ביטוי (אפשר להפריד בפסיק)..."
                    style={s.input}
                  />
                  <button type="button" onClick={handleAddKeywords} style={s.addBtn}>
                    <Plus size={16} />
                    הוסף
                  </button>
                </div>

                {keywords.length === 0 ? (
                  <div
                    style={{
                      marginTop: '12px',
                      fontSize: '0.85rem',
                      color: '#64748b',
                      textAlign: 'center',
                      padding: '10px',
                    }}
                  >
                    עדיין לא הוגדרו מילים. הוסף מילים למעלה ולחץ על שמירה.
                  </div>
                ) : (
                  <div style={s.chipsWrap}>
                    {keywords.map((word) => (
                      <span key={word} style={s.chip}>
                        <span>{word}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveKeyword(word)}
                          style={s.chipRemove}
                          aria-label={`הסר ${word}`}
                        >
                          <X size={14} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {feedback && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: '12px',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    backgroundColor:
                      feedback.type === 'success' ? '#dcfce7' : '#fee2e2',
                    color: feedback.type === 'success' ? '#166534' : '#991b1b',
                    border:
                      feedback.type === 'success'
                        ? '1px solid #86efac'
                        : '1px solid #fecaca',
                  }}
                >
                  {feedback.type === 'success' ? (
                    <Check size={18} />
                  ) : (
                    <AlertCircle size={18} />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}
            </>
          )}
        </div>

        <div style={s.footer}>
          <button type="button" onClick={onClose} style={s.cancelBtn}>
            סגור
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading || saving}
            style={{
              ...s.saveBtn,
              opacity: loading || saving ? 0.7 : 1,
            }}
          >
            {saving ? (
              <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <Check size={16} />
            )}
            {saving ? 'שומר...' : 'שמור הגדרות'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default KeywordAlertsModal;
