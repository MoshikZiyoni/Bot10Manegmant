import React, { useEffect, useState } from 'react';
import {
  Settings,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  PhoneForwarded,
  UserCheck,
  Radio,
} from 'lucide-react';
import { callsApi } from './APIcalls';

const DEFAULT_BOT_SETTINGS = {
  agent_name: 'עומר',
  agent_gender: 'male',
  brand_name: 'boten',
  brand_spoken: 'boten',
  brand_website: 'boten.co.il',
  transfer_number: '',
  recording_caller_gain: 1.25,
  auto_review_phrase: 'נבדוק את זה',
  duplex_enabled: false,
  duplex_fillers_enabled: false,
  duplex_backchannel_enabled: false,
  duplex_fade_out_sec: 0.0,
};

const BotRuntimeSettingsManager = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_BOT_SETTINGS);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await callsApi.getBotRuntimeSettings();
        if (!active) return;
        setSettings({ ...DEFAULT_BOT_SETTINGS, ...(res?.settings || {}) });
      } catch (err) {
        if (!active) return;
        setFeedback({ type: 'error', text: 'שגיאה בטעינת הגדרות הבוט מהשרת.' });
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        ...settings,
        recording_caller_gain: Number(settings.recording_caller_gain),
        duplex_fade_out_sec: Number(settings.duplex_fade_out_sec),
      };
      const res = await callsApi.updateBotRuntimeSettings(payload);
      setSettings({ ...DEFAULT_BOT_SETTINGS, ...(res?.settings || payload) });
      setFeedback({
        type: 'success',
        text: 'הגדרות הבוט נשמרו ב-DB וייכנסו לתוקף אוטומטית מהשיחה הבאה!',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.error || 'שגיאה בשמירת הגדרות הבוט.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.loadingWrap} dir="rtl">
        <Loader2 size={24} />
        <span>טוען הגדרות בוט...</span>
      </div>
    );
  }

  return (
    <div style={styles.container} dir="rtl">
      <div style={styles.topHeader}>
        <div>
          <h2 style={styles.title}>
            <Settings size={24} color="#2563eb" />
            הגדרות זהות וריצה של הבוט (DB)
          </h2>
          <p style={styles.subtitle}>
            ניהול שם הנציג, מגדר, מותג, מספר העברה, עוצמת הקלטה, ביטוי לבדיקה ושכבת Full Duplex מהממשק.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          style={{ ...styles.primaryBtn, opacity: saving ? 0.7 : 1 }}
        >
          {saving ? <Loader2 size={16} /> : <Save size={16} />}
          {saving ? 'שומר...' : 'שמור הגדרות בוט'}
        </button>
      </div>

      {feedback && (
        <div
          style={{
            ...styles.banner,
            backgroundColor: feedback.type === 'success' ? '#ecfdf5' : '#fef2f2',
            borderColor: feedback.type === 'success' ? '#10b981' : '#ef4444',
            color: feedback.type === 'success' ? '#065f46' : '#991b1b',
          }}
        >
          {feedback.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Identity */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>
          <UserCheck size={18} style={{ marginLeft: 6, verticalAlign: 'middle' }} />
          זהות ומיתוג הבוט
        </h3>
        <div style={styles.grid3}>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>שם הנציג</label>
            <input
              type="text"
              value={settings.agent_name}
              onChange={(e) => setSettings((p) => ({ ...p, agent_name: e.target.value }))}
              style={styles.input}
              placeholder="למשל עומר / נועה"
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>מגדר הנציג (לשון דיבור עצמית)</label>
            <select
              value={settings.agent_gender}
              onChange={(e) => setSettings((p) => ({ ...p, agent_gender: e.target.value }))}
              style={styles.input}
            >
              <option value="male">זכר (מבין, שומע)</option>
              <option value="female">נקבה (מבינה, שומעת)</option>
            </select>
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>שם המותג</label>
            <input
              type="text"
              value={settings.brand_name}
              onChange={(e) => setSettings((p) => ({ ...p, brand_name: e.target.value }))}
              style={styles.input}
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>הגייה קולית של המותג (TTS)</label>
            <input
              type="text"
              value={settings.brand_spoken}
              onChange={(e) => setSettings((p) => ({ ...p, brand_spoken: e.target.value }))}
              style={styles.input}
            />
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>אתר החברה</label>
            <input
              type="text"
              value={settings.brand_website}
              onChange={(e) => setSettings((p) => ({ ...p, brand_website: e.target.value }))}
              style={styles.input}
              dir="ltr"
            />
          </div>
        </div>
      </div>

      {/* Telephony & Recording */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>
          <PhoneForwarded size={18} style={{ marginLeft: 6, verticalAlign: 'middle' }} />
          טלפוניה, הקלטה ובקרת שיחות
        </h3>
        <div style={styles.grid3}>
          <div style={styles.fieldGroup}>
            <label style={styles.label}>מספר העברה לנציג אנושי</label>
            <input
              type="text"
              value={settings.transfer_number}
              onChange={(e) => setSettings((p) => ({ ...p, transfer_number: e.target.value }))}
              style={styles.input}
              placeholder="+972501234567"
              dir="ltr"
            />
            <span style={styles.helper}>הכלי transfer_to_number יעביר למספר זה.</span>
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>
              עוצמת קול לקוח בהקלטה ({Number(settings.recording_caller_gain).toFixed(2)}x)
            </label>
            <input
              type="range"
              min="0.5"
              max="4.0"
              step="0.05"
              value={settings.recording_caller_gain}
              onChange={(e) =>
                setSettings((p) => ({ ...p, recording_caller_gain: Number(e.target.value) }))
              }
            />
            <span style={styles.helper}>מומלץ 1.0–1.5 למניעת דיסטורשן אצל מתקשרים חזקים.</span>
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label}>ביטוי לסימון אוטומטי לבדיקה</label>
            <input
              type="text"
              value={settings.auto_review_phrase}
              onChange={(e) => setSettings((p) => ({ ...p, auto_review_phrase: e.target.value }))}
              style={styles.input}
              placeholder="השאר ריק כדי לכבות"
            />
            <span style={styles.helper}>שיחות שבהן מופיע הביטוי יסומנו כ-Pending Review.</span>
          </div>
        </div>
      </div>

      {/* Full Duplex */}
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>
          <Radio size={18} style={{ marginLeft: 6, verticalAlign: 'middle' }} />
          שכבת Full Duplex (3-Stage + Gemini TTS)
        </h3>
        <div style={styles.toggleGrid}>
          <label style={styles.toggleCard}>
            <input
              type="checkbox"
              checked={Boolean(settings.duplex_enabled)}
              onChange={(e) => setSettings((p) => ({ ...p, duplex_enabled: e.target.checked }))}
            />
            <div>
              <div style={styles.toggleTitle}>הקשבה חכמה בזמן דיבור (VOICE_DUPLEX)</div>
              <div style={styles.toggleDesc}>מבדיל בין &quot;אהה/כן&quot; לבין התפרצות אמיתית.</div>
            </div>
          </label>

          <label style={styles.toggleCard}>
            <input
              type="checkbox"
              checked={Boolean(settings.duplex_fillers_enabled)}
              onChange={(e) =>
                setSettings((p) => ({ ...p, duplex_fillers_enabled: e.target.checked }))
              }
            />
            <div>
              <div style={styles.toggleTitle}>קולות חשיבה (VOICE_FILLERS)</div>
              <div style={styles.toggleDesc}>משמיע &quot;אממ...&quot; / &quot;רגע בודק&quot; בזמן עיבוד.</div>
            </div>
          </label>

          <label style={styles.toggleCard}>
            <input
              type="checkbox"
              checked={Boolean(settings.duplex_backchannel_enabled)}
              onChange={(e) =>
                setSettings((p) => ({ ...p, duplex_backchannel_enabled: e.target.checked }))
              }
            />
            <div>
              <div style={styles.toggleTitle}>אישורי הקשבה של הבוט (VOICE_BACKCHANNEL)</div>
              <div style={styles.toggleDesc}>משחיל &quot;הבנתי&quot; / &quot;אהה&quot; כשהלקוח מדבר ארוכות.</div>
            </div>
          </label>
        </div>

        <div style={{ maxWidth: 320, ...styles.fieldGroup }}>
          <label style={styles.label}>
            זמן הנמכה הדרגתית בקטיעה ({Number(settings.duplex_fade_out_sec).toFixed(1)} שניות)
          </label>
          <input
            type="range"
            min="0.0"
            max="5.0"
            step="0.1"
            value={settings.duplex_fade_out_sec}
            onChange={(e) =>
              setSettings((p) => ({ ...p, duplex_fade_out_sec: Number(e.target.value) }))
            }
          />
          <span style={styles.helper}>0 = עצירה מיידית; 1.0–1.5 = דעיכה רכה וטבעית.</span>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: 18,
    padding: '8px 0 24px',
  },
  loadingWrap: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 48,
    color: '#475569',
  },
  topHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  title: {
    margin: 0,
    fontSize: '1.35rem',
    fontWeight: 700,
    color: '#0f172a',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  subtitle: {
    margin: '4px 0 0',
    fontSize: '0.9rem',
    color: '#64748b',
  },
  banner: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '10px 14px',
    borderRadius: 10,
    border: '1px solid',
    fontSize: '0.9rem',
    fontWeight: 600,
  },
  card: {
    border: '1px solid #e2e8f0',
    borderRadius: 14,
    padding: 18,
    backgroundColor: '#ffffff',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
  },
  cardTitle: {
    margin: 0,
    fontSize: '1.05rem',
    fontWeight: 700,
    color: '#1e293b',
  },
  grid3: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: 14,
  },
  toggleGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
    gap: 10,
  },
  toggleCard: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 10,
    border: '1px solid #e2e8f0',
    borderRadius: 10,
    padding: 10,
    backgroundColor: '#f8fafc',
    cursor: 'pointer',
  },
  toggleTitle: {
    fontWeight: 700,
    fontSize: '0.88rem',
    color: '#0f172a',
  },
  toggleDesc: {
    fontSize: '0.78rem',
    color: '#64748b',
    marginTop: 2,
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  label: {
    fontSize: '0.85rem',
    fontWeight: 700,
    color: '#334155',
  },
  helper: {
    fontSize: '0.78rem',
    color: '#64748b',
  },
  input: {
    width: '100%',
    padding: '8px 10px',
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    fontSize: '0.88rem',
    outline: 'none',
    backgroundColor: '#fff',
    boxSizing: 'border-box',
  },
  primaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    padding: '10px 18px',
    borderRadius: 10,
    border: 'none',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    fontWeight: 700,
    fontSize: '0.9rem',
    cursor: 'pointer',
  },
};

export default BotRuntimeSettingsManager;
