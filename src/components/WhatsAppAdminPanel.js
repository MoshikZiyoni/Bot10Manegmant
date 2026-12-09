import React, { useState, useEffect } from 'react';
import { MessageSquare, Save, RotateCcw, Eye, EyeOff, Bot, Clock, CheckCircle2 } from 'lucide-react';
import { whatsappApi } from './APIcalls';
import { useWhatsAppFeature } from '../context/WhatsAppContext';

const WhatsAppAdminPanel = () => {
  const { setWhatsappEnabled, setWhatsappBotEnabled, refreshWhatsAppStatus } = useWhatsAppFeature();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [availablePrompts, setAvailablePrompts] = useState([]);
  const [defaultPrompt, setDefaultPrompt] = useState('');

  const [form, setForm] = useState({
    is_feature_enabled: true,
    bot_enabled: true,
    prompt_mode: 'dedicated',
    dedicated_prompt: '',
    selected_prompt_name: '',
    session_ttl_hours: 24,
    auto_pause_on_human_reply: true,
  });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await whatsappApi.getSettings();
        setDefaultPrompt(data.default_whatsapp_prompt || '');
        setAvailablePrompts(data.available_prompts || []);
        setForm({
          is_feature_enabled: Boolean(data.is_feature_enabled ?? true),
          bot_enabled: Boolean(data.bot_enabled ?? true),
          prompt_mode: data.prompt_mode || 'dedicated',
          dedicated_prompt: data.dedicated_prompt || data.default_whatsapp_prompt || '',
          selected_prompt_name: data.selected_prompt_name || '',
          session_ttl_hours: data.session_ttl_hours || 24,
          auto_pause_on_human_reply: Boolean(data.auto_pause_on_human_reply ?? true),
        });
      } catch (err) {
        console.error('Failed to load WhatsApp admin settings:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    setSavedNotice('');
    try {
      const res = await whatsappApi.updateSettings(form);
      setWhatsappEnabled(Boolean(res.is_feature_enabled));
      setWhatsappBotEnabled(Boolean(res.bot_enabled));
      await refreshWhatsAppStatus();
      setSavedNotice('ההגדרות נשמרו בהצלחה!');
      setTimeout(() => setSavedNotice(''), 3000);
    } catch (err) {
      console.error('Failed to save WhatsApp settings:', err);
      alert('שגיאה בשמירת הגדרות וואטסאפ.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>טוען הגדרות וואטסאפ...</div>;
  }

  return (
    <div dir="rtl" style={{ padding: '1.5rem', maxWidth: '920px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <MessageSquare size={26} color="#16a34a" />
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem', color: '#0f172a' }}>ניהול בוט וואטסאפ</h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.85rem', color: '#64748b' }}>
              שליטה בהצגת הוואטסאפ ללקוחות, הפעלה/כיבוי של הבוט, שמירת זיכרון ופרומפט ייעודי
            </p>
          </div>
        </div>
        {savedNotice && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#dcfce7', color: '#166534', padding: '6px 14px', borderRadius: '999px', fontWeight: 600, fontSize: '0.86rem' }}>
            <CheckCircle2 size={16} />
            {savedNotice}
          </span>
        )}
      </div>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* Toggles Card */}
        <div style={cardStyle}>
          <h3 style={sectionTitle}>שליטה והפעלה</h3>

          <label style={toggleRow}>
            <div>
              <div style={toggleLabel}>
                {form.is_feature_enabled ? <Eye size={17} color="#16a34a" /> : <EyeOff size={17} color="#dc2626" />}
                <span>הצג דאשבורד וואטסאפ ללקוחות</span>
              </div>
              <div style={toggleHint}>
                כבה אם ללקוח אין בוט וואטסאפ — מסתיר את לשונית WhatsApp מהתפריט ומהגישה.
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.is_feature_enabled}
              onChange={(e) => setForm((p) => ({ ...p, is_feature_enabled: e.target.checked }))}
              style={{ width: '20px', height: '20px', cursor: 'pointer' }}
            />
          </label>

          <label style={toggleRow}>
            <div>
              <div style={toggleLabel}>
                <Bot size={17} color={form.bot_enabled ? '#16a34a' : '#64748b'} />
                <span>בוט AI פעיל (מענה אוטומטי בוואטסאפ)</span>
              </div>
              <div style={toggleHint}>
                כשכבוי — הודעות נכנסות עדיין נשמרות ומוצגות בדאשבורד בזמן אמת, אבל הבוט לא יענה אוטומטית.
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.bot_enabled}
              onChange={(e) => setForm((p) => ({ ...p, bot_enabled: e.target.checked }))}
              style={{ width: '20px', height: '20px', cursor: 'pointer' }}
            />
          </label>

          <label style={{ ...toggleRow, borderBottom: 'none', paddingBottom: 0 }}>
            <div>
              <div style={toggleLabel}>
                <span>השהה בוט אוטומטית כשנציג אנושי עונה מהדאשבורד</span>
              </div>
              <div style={toggleHint}>
                כדי שהבוט לא יתערב באמצע שיחה שנציג לקח עליה שליטה (אפשר להחזיר את הבוט בלחיצה בשיחה).
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.auto_pause_on_human_reply}
              onChange={(e) => setForm((p) => ({ ...p, auto_pause_on_human_reply: e.target.checked }))}
              style={{ width: '20px', height: '20px', cursor: 'pointer' }}
            />
          </label>
        </div>

        {/* Memory Retention Card */}
        <div style={cardStyle}>
          <h3 style={sectionTitle}>
            <Clock size={17} style={{ verticalAlign: 'middle', marginLeft: '6px' }} />
            שמירת שיחה ומחיקה אוטומטית
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '8px' }}>
            <label style={{ fontWeight: 600, fontSize: '0.9rem', color: '#334155' }}>
              זמן זיכרון הבוט (בשעות):
            </label>
            <input
              type="number"
              min="1"
              max="720"
              value={form.session_ttl_hours}
              onChange={(e) => setForm((p) => ({ ...p, session_ttl_hours: Number(e.target.value) || 24 }))}
              style={{ width: '90px', padding: '7px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
            />
            <span style={{ fontSize: '0.84rem', color: '#64748b' }}>(ברירת מחדל: 24 שעות, עד 30 הודעות אחרונות)</span>
          </div>
          <p style={{ margin: 0, fontSize: '0.84rem', color: '#475569', backgroundColor: '#f8fafc', padding: '10px 12px', borderRadius: '8px' }}>
            <strong>איך זה עובד:</strong> הזיכרון הפעיל של הבוט (ההקשר שה-AI זוכר בשיחה) נמחק אוטומטית מ-Redis לאחר {form.session_ttl_hours} שעות ללא הודעה חדשה. היסטוריית ההודעות בדאשבורד נשמרת קבוע ב-PostgreSQL כדי שתמיד תוכל לראות ולענות.
          </p>
        </div>

        {/* Prompt Selection Card */}
        <div style={cardStyle}>
          <h3 style={sectionTitle}>בחירת פרומפט לוואטסאפ</h3>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {[
              { id: 'dedicated', label: 'פרומפט ייעודי לוואטסאפ' },
              { id: 'system_prompt', label: 'בחירה מרשימת הפרומפטים' },
              { id: 'voice_default', label: 'פרומפט הבוט הקולי (מותאם לטקסט)' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setForm((p) => ({ ...p, prompt_mode: opt.id }))}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: form.prompt_mode === opt.id ? '2px solid #16a34a' : '1px solid #cbd5e1',
                  backgroundColor: form.prompt_mode === opt.id ? '#ecfdf5' : '#ffffff',
                  color: form.prompt_mode === opt.id ? '#166534' : '#334155',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {form.prompt_mode === 'system_prompt' && (
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px', fontSize: '0.9rem' }}>
                בחר פרומפט שמור:
              </label>
              <select
                value={form.selected_prompt_name}
                onChange={(e) => setForm((p) => ({ ...p, selected_prompt_name: e.target.value }))}
                style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.95rem' }}
              >
                <option value="">-- בחר פרומפט --</option>
                {availablePrompts.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
          )}

          {form.prompt_mode === 'dedicated' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                  טקסט הפרומפט הייעודי לוואטסאפ:
                </label>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, dedicated_prompt: defaultPrompt }))}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '5px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', backgroundColor: '#f8fafc', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600 }}
                >
                  <RotateCcw size={13} />
                  טען ברירת מחדל
                </button>
              </div>
              <textarea
                rows={12}
                value={form.dedicated_prompt}
                onChange={(e) => setForm((p) => ({ ...p, dedicated_prompt: e.target.value }))}
                style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.92rem', lineHeight: 1.5, fontFamily: 'inherit', boxSizing: 'border-box' }}
              />
            </div>
          )}

          {form.prompt_mode === 'voice_default' && (
            <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569' }}>
              במצב זה בוט הוואטסאפ משתמש בפרומפט והפרוצדורות של הסוכן הקולי, עם התאמה אוטומטית לצ'אט כתוב (ללא ניקוד וללא תגיות קול).
            </p>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            disabled={saving}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '11px 24px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: saving ? '#94a3b8' : '#16a34a',
              color: '#ffffff',
              fontSize: '0.96rem',
              fontWeight: 700,
              cursor: saving ? 'not-allowed' : 'pointer',
            }}
          >
            <Save size={18} />
            {saving ? 'שומר...' : 'שמור הגדרות וואטסאפ'}
          </button>
        </div>
      </form>
    </div>
  );
};

const cardStyle = {
  backgroundColor: '#ffffff',
  borderRadius: '12px',
  padding: '1.25rem',
  border: '1px solid #e2e8f0',
  boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
};

const sectionTitle = {
  margin: '0 0 1rem',
  fontSize: '1.05rem',
  fontWeight: 700,
  color: '#0f172a',
};

const toggleRow = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  gap: '16px',
  padding: '10px 0',
  borderBottom: '1px solid #f1f5f9',
  cursor: 'pointer',
};

const toggleLabel = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  fontWeight: 600,
  fontSize: '0.95rem',
  color: '#0f172a',
};

const toggleHint = {
  fontSize: '0.82rem',
  color: '#64748b',
  marginTop: '3px',
};

export default WhatsAppAdminPanel;
