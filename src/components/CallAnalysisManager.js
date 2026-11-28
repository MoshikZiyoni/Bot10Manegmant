import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  FlaskConical,
  Loader2,
  MessageSquareText,
  Power,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import { callsApi } from './APIcalls';
import CallIntelligenceCard from './CallIntelligenceCard';

const ToggleSwitch = ({ checked, onChange, activeLabel = 'פעיל', inactiveLabel = 'כבוי' }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '10px',
      padding: '6px 12px',
      borderRadius: '999px',
      border: `1px solid ${checked ? '#86efac' : '#cbd5e1'}`,
      backgroundColor: checked ? '#ecfdf5' : '#f1f5f9',
      color: checked ? '#047857' : '#64748b',
      fontWeight: 700,
      fontSize: '0.85rem',
      cursor: 'pointer',
      transition: 'all 0.2s ease',
    }}
  >
    <Power size={15} />
    <span>{checked ? activeLabel : inactiveLabel}</span>
    <span
      style={{
        width: '36px',
        height: '20px',
        borderRadius: '999px',
        backgroundColor: checked ? '#10b981' : '#94a3b8',
        position: 'relative',
        transition: 'background-color 0.2s ease',
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: '2px',
          right: checked ? '2px' : '18px',
          width: '16px',
          height: '16px',
          borderRadius: '50%',
          backgroundColor: '#fff',
          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
          transition: 'right 0.2s ease',
        }}
      />
    </span>
  </button>
);

const CallAnalysisManager = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingMode, setTestingMode] = useState(null);
  const [toast, setToast] = useState(null);

  const [source, setSource] = useState('default');
  const [config, setConfig] = useState(null);
  const [providers, setProviders] = useState([]);
  const [modelPresets, setModelPresets] = useState([]);
  const [promptPresets, setPromptPresets] = useState({});
  const [recentCalls, setRecentCalls] = useState([]);

  // Test lab inputs & outputs
  const [selectedCallId, setSelectedCallId] = useState('');
  const [customAudioUrl, setCustomAudioUrl] = useState('');
  const [testResult, setTestResult] = useState(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await callsApi.getAnalysisSetting();
      setConfig(data.config);
      setSource(data.source || 'default');
      setProviders(data.providers || []);
      setModelPresets(data.summary_model_presets || []);
      setPromptPresets(data.summary_prompt_presets || {});
      setRecentCalls(data.recent_calls || []);
      if (data.recent_calls?.length > 0 && !selectedCallId) {
        setSelectedCallId(String(data.recent_calls[0].id));
      }
    } catch (err) {
      console.error('Failed to load analysis settings:', err);
      setToast({ type: 'error', text: 'שגיאה בטעינת הגדרות הניתוח והסיכום.' });
    } finally {
      setLoading(false);
    }
  }, [selectedCallId]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const updateSummary = (patch) => {
    setConfig((prev) => ({
      ...prev,
      summary: { ...prev.summary, ...patch },
    }));
  };

  const updateDecision = (patch) => {
    setConfig((prev) => ({
      ...prev,
      decision: { ...prev.decision, ...patch },
    }));
  };

  const updateThreshold = (key, val) => {
    setConfig((prev) => ({
      ...prev,
      decision: {
        ...prev.decision,
        alert_thresholds: {
          ...prev.decision.alert_thresholds,
          [key]: Number(val),
        },
      },
    }));
  };

  const toggleQuestion = (qKey) => {
    setConfig((prev) => ({
      ...prev,
      decision: {
        ...prev.decision,
        questions: {
          ...prev.decision.questions,
          [qKey]: {
            ...prev.decision.questions[qKey],
            enabled: !prev.decision.questions[qKey].enabled,
          },
        },
      },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setToast(null);
    try {
      const res = await callsApi.updateAnalysisSetting({ config });
      setConfig(res.config);
      setSource(res.source || 'db+redis');
      setToast({ type: 'success', text: 'ההגדרות נשמרו ונכנסו לתוקף מיידית!' });
    } catch (err) {
      setToast({ type: 'error', text: err?.response?.data?.error || 'שגיאה בשמירת ההגדרות.' });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm('לאפס את הגדרות הסיכום ו-Google Decision לברירת המחדל?')) return;
    setSaving(true);
    setToast(null);
    try {
      const res = await callsApi.updateAnalysisSetting({ reset: true });
      setConfig(res.config);
      setSource('default');
      setToast({ type: 'success', text: 'ההגדרות אופסו לברירת המחדל.' });
    } catch (err) {
      setToast({ type: 'error', text: 'שגיאה באיפוס ההגדרות.' });
    } finally {
      setSaving(false);
    }
  };

  const handleRunTest = async (mode) => {
    setTestingMode(mode);
    setToast(null);
    try {
      const res = await callsApi.testAnalysisSetting({
        mode,
        call_id: selectedCallId ? Number(selectedCallId) : null,
        audio_url: customAudioUrl.trim() || null,
        config,
      });
      setTestResult(res);
    } catch (err) {
      setToast({ type: 'error', text: err?.response?.data?.error || 'שגיאה בהרצת הבדיקה.' });
    } finally {
      setTestingMode(null);
    }
  };

  if (loading || !config) {
    return (
      <div dir="rtl" style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
        <Loader2 size={28} style={{ animation: 'spin 1s linear infinite', margin: '0 auto 10px' }} />
        <div>טוען מרכז ניהול סיכום וניתוח שיחות...</div>
      </div>
    );
  }

  const sCfg = config.summary;
  const dCfg = config.decision;
  const enabledQuestionsCount = Object.values(dCfg.questions || {}).filter((q) => q.enabled).length;
  const hasGeminiKey = providers.find((p) => p.id === 'gemini')?.has_key;

  const cardStyle = (enabled) => ({
    background: '#ffffff',
    border: `1px solid ${enabled ? '#e2e8f0' : '#f1f5f9'}`,
    borderRadius: '16px',
    padding: '1.5rem',
    boxShadow: '0 4px 14px rgba(15, 23, 42, 0.04)',
    opacity: enabled ? 1 : 0.72,
    transition: 'opacity 0.2s ease',
  });

  return (
    <div dir="rtl" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Top Overview & Save Bar */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
          color: '#fff',
          borderRadius: '16px',
          padding: '1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <Sparkles size={24} color="#38bdf8" />
            <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 700 }}>
              מרכז ניהול סיכום וניתוח שיחות (AI Call Intelligence)
            </h2>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', fontSize: '0.82rem', color: '#cbd5e1' }}>
            <span>מקור הגדרות: <strong>{source}</strong></span>
            <span>•</span>
            <span>
              סיכום שיחה: <strong style={{ color: sCfg.enabled ? '#4ade80' : '#f87171' }}>{sCfg.enabled ? `${sCfg.provider}/${sCfg.model}` : 'כבוי'}</strong>
            </span>
            <span>•</span>
            <span>
              Google Decision: <strong style={{ color: dCfg.enabled ? '#4ade80' : '#f87171' }}>{dCfg.enabled ? `${dCfg.input_mode} (${enabledQuestionsCount} שאלות)` : 'כבוי'}</strong>
            </span>
            <span>•</span>
            <span style={{ color: '#93c5fd' }}>עלות Decision: $0.10 / 1M טוקנים</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 16px',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(255,255,255,0.08)',
              color: '#e2e8f0',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={16} /> איפוס
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              borderRadius: '10px',
              border: 'none',
              background: '#2563eb',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.35)',
            }}
          >
            {saving ? <Loader2 size={16} /> : <Save size={16} />}
            {saving ? 'שומר...' : 'שמור הגדרות'}
          </button>
        </div>
      </div>

      {toast && (
        <div
          style={{
            padding: '12px 16px',
            borderRadius: '10px',
            backgroundColor: toast.type === 'success' ? '#ecfdf5' : '#fef2f2',
            border: `1px solid ${toast.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
            color: toast.type === 'success' ? '#047857' : '#b91c1c',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <ShieldAlert size={18} />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* SECTION 1: Summary LLM Engine */}
      <div style={cardStyle(sCfg.enabled)}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            paddingBottom: '1rem',
            marginBottom: '1.25rem',
            borderBottom: '1px solid #f1f5f9',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '10px', borderRadius: '12px', background: '#eff6ff', color: '#2563eb' }}>
              <MessageSquareText size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
                1. מודל סיכום שיחה (סיכום טקסטואלי)
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: '#64748b' }}>
                מפיק סיכום מילולי בסיום כל שיחה לפי הפרומפט והמודל שתבחר
              </p>
            </div>
          </div>
          <ToggleSwitch checked={sCfg.enabled} onChange={(val) => updateSummary({ enabled: val })} />
        </div>

        {/* Provider & Model Presets */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#334155', marginBottom: '8px' }}>
              בחירה מהירה של מודל מומלץ:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {modelPresets.map((p) => {
                const isSelected = sCfg.provider === p.provider && sCfg.model === p.model;
                return (
                  <button
                    key={`${p.provider}/${p.model}`}
                    type="button"
                    onClick={() => updateSummary({ provider: p.provider, model: p.model })}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '10px',
                      border: `1px solid ${isSelected ? '#2563eb' : '#cbd5e1'}`,
                      background: isSelected ? '#eff6ff' : '#f8fafc',
                      color: isSelected ? '#1d4ed8' : '#334155',
                      fontWeight: isSelected ? 700 : 500,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                    }}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                ספק (Provider)
              </label>
              <select
                value={sCfg.provider}
                onChange={(e) => updateSummary({ provider: e.target.value })}
                style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff' }}
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} {p.has_key ? '✓ (מפתח פעיל)' : '✗ (חסר מפתח ב-.env)'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                מזהה מודל (Model ID)
              </label>
              <input
                type="text"
                dir="ltr"
                value={sCfg.model}
                onChange={(e) => updateSummary({ model: e.target.value })}
                style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                יצירתיות (Temperature: {sCfg.temperature})
              </label>
              <input
                type="range"
                min="0"
                max="1.2"
                step="0.1"
                value={sCfg.temperature}
                onChange={(e) => updateSummary({ temperature: Number(e.target.value) })}
                style={{ width: '100%', marginTop: '8px' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                אורך מקסימלי (Max Tokens)
              </label>
              <input
                type="number"
                min="40"
                max="1500"
                value={sCfg.max_tokens}
                onChange={(e) => updateSummary({ max_tokens: Number(e.target.value) })}
                style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          {/* Prompt Templates + Editor */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
              <label style={{ fontSize: '0.84rem', fontWeight: 700, color: '#334155' }}>
                פרומפט למודל הסיכום:
              </label>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {Object.entries(promptPresets).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => updateSummary({ prompt: item.prompt })}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      background: sCfg.prompt.trim() === item.prompt.trim() ? '#eff6ff' : '#fff',
                      color: '#1e293b',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    תבנית: {item.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={5}
              value={sCfg.prompt}
              onChange={(e) => updateSummary({ prompt: e.target.value })}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                fontFamily: 'inherit',
                fontSize: '0.9rem',
                lineHeight: 1.5,
                boxSizing: 'border-box',
              }}
            />
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginTop: '8px', fontSize: '0.84rem', color: '#475569', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={!!sCfg.append_offer_tag}
                onChange={(e) => updateSummary({ append_offer_tag: e.target.checked })}
              />
              הוסף אוטומטית תגית &quot;הצעה&quot; אם נאמר בשיחה &quot;בדיקה&quot; או &quot;ריענון&quot;
            </label>
          </div>
        </div>
      </div>

      {/* SECTION 2: Google Decision Engine */}
      <div style={cardStyle(dCfg.enabled)}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            paddingBottom: '1rem',
            marginBottom: '1.25rem',
            borderBottom: '1px solid #f1f5f9',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '10px', borderRadius: '12px', background: '#faf5ff', color: '#7e22ce' }}>
              <Cpu size={22} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
                  2. מנוע Google Decision (gemini-decision-1)
                </h3>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '999px',
                    background: hasGeminiKey ? '#ecfdf5' : '#fef2f2',
                    color: hasGeminiKey ? '#047857' : '#b91c1c',
                  }}
                >
                  {hasGeminiKey ? 'מפתח Google פעיל ✓' : 'חסר GOOGLE_API_KEY'}
                </span>
              </div>
              <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: '#64748b' }}>
                ניתוח סמנטי, רגשי וקולי (טון דיבור, כעס, סיכון נטישה, ציון איכות שיחה) ישירות מהקלטת ה-URL או מהתמלול
              </p>
            </div>
          </div>
          <ToggleSwitch checked={dCfg.enabled} onChange={(val) => updateDecision({ enabled: val })} />
        </div>

        {/* Input Mode Selector */}
        <div style={{ marginBottom: '1.25rem' }}>
          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#334155', marginBottom: '8px' }}>
            שיטת הזנת הנתונים (מהירות מול ניתוח קולי):
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
            {[
              {
                id: 'auto',
                title: 'אוטומטי — URL הקלטה (מומלץ)',
                desc: 'שולח לגוגל את ה-URL של ההקלטה ב-R2 (בלי להעלות Base64), ואם אין URL עובר לתמלול.',
                icon: Zap,
              },
              {
                id: 'audio_url',
                title: 'URL הקלטה בלבד (אודיו מלא)',
                desc: 'מנתח מילים + טון דיבור, כעס בקול ואינטונציה ישירות מההקלטה.',
                icon: Activity,
              },
              {
                id: 'transcript',
                title: 'תמלול טקסט (אולטרה מהיר ~1-2s)',
                desc: 'שולח רק את התמלול של השיחה — הכי מהיר וזול פי 5, ללא ניתוח טון קולי.',
                icon: MessageSquareText,
              },
            ].map((m) => {
              const Icon = m.icon;
              const selected = dCfg.input_mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateDecision({ input_mode: m.id })}
                  style={{
                    textAlign: 'right',
                    padding: '12px',
                    borderRadius: '12px',
                    border: `2px solid ${selected ? '#7e22ce' : '#e2e8f0'}`,
                    background: selected ? '#faf5ff' : '#f8fafc',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: selected ? '#6b21a8' : '#0f172a', fontSize: '0.88rem' }}>
                    <Icon size={16} />
                    <span>{m.title}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: 1.4 }}>{m.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Questions Grid */}
        <div style={{ marginBottom: '1.25rem' }}>
          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#334155', marginBottom: '8px' }}>
            מדדים ושאלות פעילות ({enabledQuestionsCount} מתוך {Object.keys(dCfg.questions || {}).length}):
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '8px' }}>
            {Object.entries(dCfg.questions || {}).map(([qKey, qVal]) => (
              <label
                key={qKey}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: `1px solid ${qVal.enabled ? '#d8b4fe' : '#e2e8f0'}`,
                  background: qVal.enabled ? '#faf5ff' : '#f8fafc',
                  cursor: 'pointer',
                  fontSize: '0.83rem',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: '#1e293b' }}>
                  <input
                    type="checkbox"
                    checked={!!qVal.enabled}
                    onChange={() => toggleQuestion(qKey)}
                  />
                  {qVal.label}
                </span>
                <span style={{ fontSize: '0.7rem', padding: '2px 6px', borderRadius: '6px', background: '#e2e8f0', color: '#475569' }}>
                  {qVal.type}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Alert Thresholds */}
        <div style={{ background: '#f8fafc', borderRadius: '12px', padding: '12px 14px', border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#334155', marginBottom: '10px' }}>
            ספי התראה חכמה (Alert Thresholds):
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
            {[
              { key: 'angry_pct', label: 'לקוח עצבני' },
              { key: 'escalation_pct', label: 'בקשת מנהל / תלונה' },
              { key: 'churn_risk_pct', label: 'סיכון נטישה' },
              { key: 'follow_up_pct', label: 'דורש חזרה' },
            ].map((item) => (
              <div key={item.key}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>
                  <span>{item.label}</span>
                  <span>{dCfg.alert_thresholds?.[item.key] ?? 65}%</span>
                </div>
                <input
                  type="range"
                  min="30"
                  max="95"
                  step="5"
                  value={dCfg.alert_thresholds?.[item.key] ?? 65}
                  onChange={(e) => updateThreshold(item.key, e.target.value)}
                  style={{ width: '100%' }}
                />
              </div>
            ))}
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginTop: '10px', fontSize: '0.83rem', color: '#334155', cursor: 'pointer', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={!!dCfg.auto_flag_review_on_alert}
              onChange={(e) => updateDecision({ auto_flag_review_on_alert: e.target.checked })}
            />
            סמן שיחה אוטומטית כ-&quot;ממתין לבדיקה&quot; (Pending Review) כשמופעלת התראה חמורה
          </label>
        </div>
      </div>

      {/* SECTION 3: Live Test Lab */}
      <div style={cardStyle(true)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1rem' }}>
          <div style={{ padding: '10px', borderRadius: '12px', background: '#ecfdf5', color: '#059669' }}>
            <FlaskConical size={22} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0f172a' }}>
              3. מעבדת בדיקה חיה (בדיקה לפני שמירה)
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.84rem', color: '#64748b' }}>
              בחר שיחה אחרונה מהמערכת או הדבק URL של הקלטה ובדוק בזמן אמת את הסיכום ואת Google Decision
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px', marginBottom: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              בחר שיחה לבדיקה:
            </label>
            <select
              value={selectedCallId}
              onChange={(e) => setSelectedCallId(e.target.value)}
              style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff' }}
            >
              <option value="">שיחה אחרונה זמינה</option>
              {recentCalls.map((c) => (
                <option key={c.id} value={c.id}>
                  #{c.id} • {c.phone_number} ({c.formatted_created_at}) {c.has_transcript ? '📝' : ''} {c.recording_url ? '🔊' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
              או הדבק URL ישיר של הקלטה (אופציונלי):
            </label>
            <input
              type="text"
              dir="ltr"
              placeholder="https://.../recording.mp3"
              value={customAudioUrl}
              onChange={(e) => setCustomAudioUrl(e.target.value)}
              style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <button
            type="button"
            disabled={!!testingMode}
            onClick={() => handleRunTest('summary')}
            style={{
              padding: '9px 16px',
              borderRadius: '10px',
              border: '1px solid #2563eb',
              background: '#eff6ff',
              color: '#1d4ed8',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {testingMode === 'summary' ? <Loader2 size={15} /> : <MessageSquareText size={15} />}
            בדוק סיכום בלבד
          </button>

          <button
            type="button"
            disabled={!!testingMode}
            onClick={() => handleRunTest('decision')}
            style={{
              padding: '9px 16px',
              borderRadius: '10px',
              border: '1px solid #7e22ce',
              background: '#faf5ff',
              color: '#6b21a8',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {testingMode === 'decision' ? <Loader2 size={15} /> : <Cpu size={15} />}
            בדוק Google Decision בלבד
          </button>

          <button
            type="button"
            disabled={!!testingMode}
            onClick={() => handleRunTest('both')}
            style={{
              padding: '9px 18px',
              borderRadius: '10px',
              border: 'none',
              background: '#059669',
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {testingMode === 'both' ? <Loader2 size={15} /> : <Sparkles size={15} />}
            בדוק את שניהם
          </button>
        </div>

        {/* Live Test Results */}
        {testResult && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
            {testResult.summary && (
              <div style={{ padding: '14px', borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0f172a', marginBottom: '6px' }}>
                  תוצאת סיכום ({testResult.summary.provider}/{testResult.summary.model} • {testResult.summary.latency_sec}s):
                </div>
                {testResult.summary.ok ? (
                  <div style={{ whiteSpace: 'pre-wrap', color: '#1e293b', lineHeight: 1.6 }}>
                    {testResult.summary.text}
                  </div>
                ) : (
                  <div style={{ color: '#b91c1c', fontWeight: 600 }}>{testResult.summary.error}</div>
                )}
              </div>
            )}

            {testResult.decision && (
              testResult.decision.ok ? (
                <CallIntelligenceCard data={testResult.decision.analysis} showTechnicalMeta />
              ) : (
                <div style={{ padding: '12px', borderRadius: '10px', background: '#fef2f2', color: '#b91c1c', fontWeight: 600 }}>
                  שגיאה ב-Google Decision: {testResult.decision.error}
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CallAnalysisManager;
