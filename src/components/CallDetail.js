import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  PhoneIncoming,
  PhoneOutgoing,
  Clock,
  Calendar,
  ArrowLeft,
  User,
  BotMessageSquare,
  XCircle,
  CheckCircle,
  Volume2,
  Play,
  ArrowDown,
  Sparkles,
  Type,
  Download,
  Star,
  Copy,
  Check
} from 'lucide-react';
import axios from 'axios';
import CallIntelligenceCard from './CallIntelligenceCard';
import '../CallDetail.css';

const formatSecToMMSS = (sec) => {
  const safe = Math.max(0, Number(sec) || 0);
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

function CallDetail() {
  const { id } = useParams();
  const [call, setCall] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const baseURL = process.env.REACT_APP_API_URL || '';

  // Audio Playback, Auto-Scroll & Word-by-Word Sync States
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [wordSyncEnabled, setWordSyncEnabled] = useState(true);
  const [activeTurnIndex, setActiveTurnIndex] = useState(-1);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [togglingFavorite, setTogglingFavorite] = useState(false);
  const [copiedSid, setCopiedSid] = useState(false);

  const audioRef = useRef(null);
  const timelineRef = useRef(null);
  const turnRefs = useRef({});

  useEffect(() => {
    const fetchCallDetails = async () => {
      try {
        const response = await axios.get(`${baseURL}/api/calls/${id}/`);
        setCall(response.data);
        setLoading(false);
      } catch (err) {
        console.error('Error fetching call details:', err);
        setError('Failed to load call details. Please try again later.');
        setLoading(false);
      }
    };

    fetchCallDetails();
  }, [baseURL, id]);

  useEffect(() => {
    if (id) {
      try {
        const stored = localStorage.getItem('callList_viewedIds');
        const viewedIds = stored ? JSON.parse(stored) : [];
        const strId = String(id);
        if (!viewedIds.map(String).includes(strId)) {
          viewedIds.push(strId);
          localStorage.setItem('callList_viewedIds', JSON.stringify(viewedIds));
        }
      } catch (e) {
        console.error('Error saving viewed call ID:', e);
      }
    }
  }, [id]);

  // Smooth 60fps time tracking while audio is playing for word-by-word highlighting
  useEffect(() => {
    if (!isPlaying) return;
    let rafId;
    const tick = () => {
      if (audioRef.current) {
        setCurrentTime(audioRef.current.currentTime || 0);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Memoized & normalized conversation turns with per-word timing calculation
  const turns = useMemo(() => {
    if (!call?.conversation || !Array.isArray(call.conversation)) return [];
    let firstBaseSec = null;

    const validTurns = call.conversation.filter(
      t => t && typeof t.text === 'string' && t.text.trim().length > 0
    );

    const normalized = validTurns.map((turn) => {
      let offset = null;
      if (typeof turn.offset_sec === 'number') {
        offset = turn.offset_sec;
      } else if (turn.offset_sec !== undefined && turn.offset_sec !== null && turn.offset_sec !== '') {
        const parsed = parseFloat(turn.offset_sec);
        if (!isNaN(parsed)) offset = parsed;
      }

      const strTs = String(turn.timestamp_sec || '').trim();
      if (offset === null) {
        if (strTs && !isNaN(strTs)) {
          offset = parseFloat(strTs);
        } else if (strTs.includes(':')) {
          const parts = strTs.split(':').map(Number);
          if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
            offset = parts[0] * 60 + parts[1];
          } else if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
            const tot = parts[0] * 3600 + parts[1] * 60 + parts[2];
            if (firstBaseSec === null) firstBaseSec = tot;
            let diff = tot - firstBaseSec;
            if (diff < 0) diff += 86400;
            offset = diff;
          }
        }
      }
      if (offset === null || isNaN(offset)) offset = 0;

      return {
        ...turn,
        offset_sec: offset,
        display_offset: turn.display_offset || formatSecToMMSS(offset),
      };
    });

    // Compute per-word timestamps for every turn
    const fallbackTotalDuration = audioDuration || Number(call?.total_duration) || 0;
    return normalized.map((turn, idx) => {
      const startSec = turn.offset_sec;
      const nextTurn = normalized[idx + 1];
      const estimatedSpeechSec = Math.max(1.2, turn.text.trim().length / 13.5);

      let endSec;
      const explicitEnd = Number(turn.end_sec);
      if (!isNaN(explicitEnd) && explicitEnd > startSec) {
        endSec = explicitEnd;
      } else if (nextTurn) {
        const gap = Math.max(0.4, nextTurn.offset_sec - startSec);
        endSec = startSec + Math.min(gap, estimatedSpeechSec);
      } else if (fallbackTotalDuration > startSec) {
        endSec = Math.min(fallbackTotalDuration, startSec + estimatedSpeechSec);
      } else {
        endSec = startSec + estimatedSpeechSec;
      }

      let wordTimings;
      if (Array.isArray(turn.words) && turn.words.length > 0) {
        wordTimings = turn.words.map((w) => ({
          text: String(w.word ?? w.text ?? ''),
          start: Number(w.start ?? startSec),
          end: Number(w.end ?? endSec),
        }));
      } else {
        const rawWords = turn.text.trim().split(/\s+/).filter(Boolean);
        const weights = rawWords.map((w) => {
          const cleanLen = w.replace(/[.,!?;:"'()\-]/g, '').length;
          const punctPause = /[.,!?]$/.test(w) ? 2.5 : 0;
          return Math.max(1, cleanLen) + punctPause;
        });
        const totalWeight = weights.reduce((acc, val) => acc + val, 0) || 1;
        const span = Math.max(0.4, endSec - startSec);

        let cursor = startSec;
        wordTimings = rawWords.map((wordText, wIdx) => {
          const slice = (weights[wIdx] / totalWeight) * span;
          const wStart = cursor;
          const wEnd = cursor + slice;
          cursor = wEnd;
          return { text: wordText, start: wStart, end: wEnd };
        });
      }

      return {
        ...turn,
        end_sec: endSec,
        wordTimings,
      };
    });
  }, [call?.conversation, call?.total_duration, audioDuration]);

  // Auto-scroll to active turn when it changes and autoScroll is enabled
  useEffect(() => {
    if (!autoScroll || activeTurnIndex < 0) return;
    const el = turnRefs.current[activeTurnIndex];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeTurnIndex, autoScroll]);

  // Jump to specific timestamp (turn or exact word) and start playback
  const handleSeekToTurn = useCallback((offset, index) => {
    if (!audioRef.current) return;
    const safeOffset = Math.max(0, Number(offset) || 0);
    audioRef.current.currentTime = safeOffset;
    setCurrentTime(safeOffset);
    audioRef.current.play().catch(e => console.warn('Audio play error:', e));
    setActiveTurnIndex(index);
    if (autoScroll && turnRefs.current[index]) {
      turnRefs.current[index].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [autoScroll]);

  const syncActiveTurnFromTime = useCallback((time) => {
    setCurrentTime(time);
    let curIdx = -1;
    for (let i = 0; i < turns.length; i++) {
      if (time >= turns[i].offset_sec) {
        curIdx = i;
      } else {
        break;
      }
    }
    if (curIdx !== activeTurnIndex) {
      setActiveTurnIndex(curIdx);
    }
  }, [turns, activeTurnIndex]);

  const handleTimeUpdate = (e) => {
    syncActiveTurnFromTime(e.target.currentTime);
  };

  const handleToggleFavorite = async () => {
    if (!call || togglingFavorite) return;
    const nextValue = !call.is_favorite;
    setTogglingFavorite(true);
    setCall(prev => prev ? { ...prev, is_favorite: nextValue } : prev);
    try {
      await axios.post(`${baseURL}/api/calls/${call.id}/favorite/`, { is_favorite: nextValue });
    } catch (err) {
      console.error('Error toggling favorite:', err);
      setCall(prev => prev ? { ...prev, is_favorite: !nextValue } : prev);
    } finally {
      setTogglingFavorite(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading call details...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  if (!call) {
    return <div className="not-found">Call not found</div>;
  }

  const renderSummaryIcon = (summaryText) => {
    if (typeof summaryText !== 'string' || summaryText.trim() === '') {
      return null;
    }

    const lowerCaseSummary = summaryText.toLowerCase();
    const hasNo = lowerCaseSummary.includes('לא');
    const hasYes = lowerCaseSummary.includes('כן');

    return (
      <div className="summary-icons">
        {hasNo && (
          <XCircle size={20} color="#dc3545" style={{ marginLeft: '8px' }} />
        )}
        {hasYes && (
          <CheckCircle size={20} color="#28a745" style={{ marginLeft: '8px' }} />
        )}
      </div>
    );
  };

  // Render turn words with live karaoke highlight + click-to-seek per word
  const renderTurnWords = (turn, turnIndex) => {
    const isTurnActive = activeTurnIndex === turnIndex;
    const words = turn.wordTimings || [];
    if (words.length === 0) return turn.text;

    return words.map((w, wIdx) => {
      const clean = w.text.replace(/[.,!?;:"'()\-]/g, '');
      const isAlertWord = clean === 'נבדוק' || clean === 'את' || clean === 'זה';
      const showAlert = isAlertWord && turn.text.includes('נבדוק את זה');

      let wordStateClass = '';
      if (wordSyncEnabled && isTurnActive) {
        if (currentTime >= w.start && currentTime < w.end) {
          wordStateClass = 'is-current-word';
        } else if (currentTime >= w.end) {
          wordStateClass = 'is-spoken-word';
        } else {
          wordStateClass = 'is-upcoming-word';
        }
      }

      return (
        <span key={wIdx}>
          <span
            className={`transcript-word ${wordStateClass} ${showAlert ? 'is-alert-word' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              handleSeekToTurn(w.start, turnIndex);
            }}
            title={`שנייה ${formatSecToMMSS(w.start)} (${w.start.toFixed(1)}s) — לחץ להשמעה`}
          >
            {w.text}
          </span>
          {wIdx < words.length - 1 ? ' ' : ''}
        </span>
      );
    });
  };

  // Always route audio through backend proxy so R2 storage URL is never exposed
  const proxiedAudioUrl = (call.has_recording || call.recording_url)
    ? `${baseURL}/api/calls/${call.id}/audio/`
    : null;

  return (
    <div className="call-detail-container">
      <div className="page-header">
        <Link to="/calls" className="back-link">
          <ArrowLeft size={16} />
          Back to Calls
        </Link>
        <h2>Call Details</h2>
      </div>

      <div className="call-info-card">
        <div className="call-header">
          <div className="call-direction">
            {call.direction === 'in' ? (
              <>
                <PhoneIncoming size={24} className="icon-incoming" />
                <span>Incoming Call</span>
              </>
            ) : (
              <>
                <PhoneOutgoing size={24} className="icon-outgoing" />
                <span>Outgoing Call</span>
              </>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={handleToggleFavorite}
              disabled={togglingFavorite}
              title={call.is_favorite ? 'הסר ממועדפים' : 'הוסף למועדפים'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '999px',
                border: call.is_favorite ? '1px solid #f59e0b' : '1px solid #cbd5e1',
                backgroundColor: call.is_favorite ? '#fffbeb' : '#ffffff',
                color: call.is_favorite ? '#b45309' : '#475569',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: togglingFavorite ? 'wait' : 'pointer',
              }}
            >
              <Star
                size={16}
                fill={call.is_favorite ? '#f59e0b' : 'none'}
                color={call.is_favorite ? '#f59e0b' : '#64748b'}
              />
              <span>{call.is_favorite ? 'במועדפים' : 'סמן כמועדף'}</span>
            </button>
            <div className={`call-status status-${call.status}`}>
              {call.status.replace(/_/g, ' ')}
            </div>
          </div>
        </div>

        <div className="call-meta">
          <div className="meta-item">
            <span className="meta-label">Phone Number:</span>
            <span className="meta-value">{call.phone_number}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Caller ID:</span>
            <span className="meta-value">{call.caller_id || 'Unknown'}</span>
          </div>
          <div className="meta-item">
            <Calendar size={16} />
            <span className="meta-label">Date:</span>
            <span className="meta-value">{call.formatted_created_at}</span>
          </div>
          <div className="meta-item">
            <Clock size={16} />
            <span className="meta-label">Duration:</span>
            <span className="meta-value">{call.billable_minutes} min</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">Call SID:</span>
            <span className="meta-value" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span>{call.call_sid || 'N/A'}</span>
              {call.call_sid && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(call.call_sid).catch(() => {});
                    setCopiedSid(true);
                    setTimeout(() => setCopiedSid(false), 1800);
                  }}
                  title="העתק Call SID"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '2px 8px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: copiedSid ? '#ecfdf5' : '#f8fafc',
                    color: copiedSid ? '#047857' : '#334155',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {copiedSid ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedSid ? 'הועתק' : 'העתק'}</span>
                </button>
              )}
            </span>
          </div>
          {(call.hangup_cause || call.hangup_source || call.sip_hangup_cause) && (
            <>
              <div className="meta-item">
                <span className="meta-label">Hangup Cause:</span>
                <span className="meta-value">{call.hangup_cause ? call.hangup_cause.replace(/_/g, ' ') : 'N/A'}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Hangup Source:</span>
                <span className="meta-value">{call.hangup_source || 'N/A'}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">SIP Code:</span>
                <span className="meta-value">{call.sip_hangup_cause || 'N/A'}</span>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="call-summary-container" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '0.5rem' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
            <Volume2 size={20} color="#1c7d95" />
            Record
          </h3>
          {proxiedAudioUrl && (
            <button
              type="button"
              onClick={async () => {
                try {
                  const apiKey = process.env.REACT_APP_BACKEND_API_KEY;
                  const resp = await axios.get(proxiedAudioUrl, {
                    responseType: 'blob',
                    headers: apiKey ? { 'X-API-Key': apiKey } : {},
                  });
                  const blobUrl = URL.createObjectURL(resp.data);
                  const a = document.createElement('a');
                  a.href = blobUrl;
                  a.download = `call_${call.id}.mp3`;
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
                } catch (err) {
                  console.error('Download recording failed:', err);
                }
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid #1c7d95',
                backgroundColor: '#f0fdfa',
                color: '#0f766e',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <Download size={15} />
              <span>הורד הקלטה (MP3)</span>
            </button>
          )}
        </div>
        <div className="call-summary-content">
          {proxiedAudioUrl ? (
            <audio
              ref={audioRef}
              controls
              src={proxiedAudioUrl}
              onLoadedMetadata={(e) => setAudioDuration(e.target.duration || 0)}
              onTimeUpdate={handleTimeUpdate}
              onSeeked={(e) => syncActiveTurnFromTime(e.target.currentTime)}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => {
                setIsPlaying(false);
                setActiveTurnIndex(-1);
                setCurrentTime(0);
              }}
              style={{ width: '100%', height: '44px', borderRadius: '8px' }}
            />
          ) : (
            <p className="no-summary">No recording available for this call.</p>
          )}
          {(call.hangup_cause || call.hangup_source || call.sip_hangup_cause) && (
            <>
              <div className="meta-item">
                <span className="meta-label">Hangup Cause:</span>
                <span className="meta-value">{call.hangup_cause ? call.hangup_cause.replace(/_/g, ' ') : 'N/A'}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Hangup Source:</span>
                <span className="meta-value">{call.hangup_source || 'N/A'}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">SIP Code:</span>
                <span className="meta-value">{call.sip_hangup_cause || 'N/A'}</span>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="call-summary-container">
        <h3>Summary</h3>
        <div className="call-summary-content">
          {call.summary && (Array.isArray(call.summary) ? call.summary.length > 0 : String(call.summary).trim() !== '') ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
              <p dir="rtl" style={{ margin: 0, flexGrow: 1, textAlign: 'right', whiteSpace: 'pre-wrap' }}>
                {Array.isArray(call.summary) ? call.summary.join('\n') : call.summary}
              </p>
              {renderSummaryIcon(Array.isArray(call.summary) ? call.summary.join(' ') : call.summary)}
            </div>
          ) : (
            <p className="no-summary">No summary available for this call.</p>
          )}
          {(call.hangup_cause || call.hangup_source || call.sip_hangup_cause) && (
            <>
              <div className="meta-item">
                <span className="meta-label">Hangup Cause:</span>
                <span className="meta-value">{call.hangup_cause ? call.hangup_cause.replace(/_/g, ' ') : 'N/A'}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Hangup Source:</span>
                <span className="meta-value">{call.hangup_source || 'N/A'}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">SIP Code:</span>
                <span className="meta-value">{call.sip_hangup_cause || 'N/A'}</span>
              </div>
            </>
          )}
        </div>
      </div>

      {call.decision_analysis && (
        <div className="call-summary-container" style={{ marginTop: '1.5rem', marginBottom: '1.5rem' }}>
          <h3 style={{ margin: '0 0 0.75rem 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={19} color="#7e22ce" />
            ניתוח שיחה חכם
          </h3>
          <CallIntelligenceCard data={call.decision_analysis} />
        </div>
      )}

      <div className="conversation-container">
        <div className="conversation-header-row">
          <div className="conversation-title-wrap">
            <h3 style={{ margin: 0 }}>Conversation</h3>
            <span className="conversation-count-badge">
              {turns.length} {turns.length === 1 ? 'message' : 'messages'}
            </span>
          </div>

          <div className="conversation-controls" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`auto-scroll-btn ${wordSyncEnabled ? 'active' : ''}`}
              onClick={() => setWordSyncEnabled(prev => !prev)}
              title="סמן כל מילה שנאמרת בזמן אמת בהקלטה"
            >
              <Type size={15} />
              <span>מעקב מילה במילה: <strong>{wordSyncEnabled ? 'פעיל' : 'מבוטל'}</strong></span>
              <span className={`toggle-pill ${wordSyncEnabled ? 'on' : 'off'}`}>
                <span className="toggle-dot" />
              </span>
            </button>

            <button
              type="button"
              className={`auto-scroll-btn ${autoScroll ? 'active' : ''}`}
              onClick={() => setAutoScroll(prev => !prev)}
              title={autoScroll ? 'הגלילה האוטומטית מופעלת - לחץ לביטול' : 'הגלילה האוטומטית מבוטלת - לחץ להפעלה'}
            >
              <ArrowDown size={15} className={`scroll-icon ${autoScroll ? 'animate-bounce-subtle' : ''}`} />
              <span>גלילה אוטומטית: <strong>{autoScroll ? 'פעיל' : 'מבוטל'}</strong></span>
              <span className={`toggle-pill ${autoScroll ? 'on' : 'off'}`}>
                <span className="toggle-dot" />
              </span>
            </button>
          </div>
        </div>

        {turns && turns.length > 0 ? (
          <div className="conversation-timeline" ref={timelineRef}>
            {turns.map((turn, index) => (
              <div
                key={index}
                ref={el => turnRefs.current[index] = el}
                className={`conversation-turn ${turn.is_ai ? 'ai-turn' : 'user-turn'} clickable ${activeTurnIndex === index ? 'is-active' : ''}`}
                onClick={() => handleSeekToTurn(turn.offset_sec, index)}
                title={`לחץ לקפיצה בהקלטה ל-${turn.display_offset}`}
              >
                <div className="turn-avatar">
                  {turn.is_ai ? (
                    <BotMessageSquare size={24} color="#007bff" />
                  ) : (
                    <User size={24} color="#6c757d" />
                  )}
                  <strong>{turn.is_ai ? 'AI' : 'User'}</strong>
                </div>
                <div className="turn-content-bubble">
                  <p dir="rtl">{renderTurnWords(turn, index)}</p>
                  <div className="turn-footer">
                    <button
                      type="button"
                      className="turn-play-badge"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSeekToTurn(turn.offset_sec, index);
                      }}
                      title="השמע נקודה זו בהקלטה"
                    >
                      {activeTurnIndex === index && isPlaying ? (
                        <span className="playing-bars">
                          <span className="bar bar1"></span>
                          <span className="bar bar2"></span>
                          <span className="bar bar3"></span>
                        </span>
                      ) : (
                        <Play size={11} fill="currentColor" />
                      )}
                      <span>{turn.display_offset}</span>
                    </button>
                    {turn.timestamp_sec && turn.timestamp_sec !== turn.display_offset && (
                      <span className="turn-wall-clock" title="שעת שיחה">
                        ({turn.timestamp_sec})
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="no-conversation">No conversation data available for this call.</p>
        )}
      </div>
    </div>
  );
}

export default CallDetail;
