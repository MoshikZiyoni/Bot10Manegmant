import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  Flame,
  Info,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

const BADGE_COLORS = {
  green: { bg: '#ecfdf5', text: '#047857', border: '#a7f3d0' },
  red: { bg: '#fef2f2', text: '#b91c1c', border: '#fecaca' },
  amber: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  orange: { bg: '#fff7ed', text: '#c2410c', border: '#fed7aa' },
  blue: { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
  purple: { bg: '#faf5ff', text: '#7e22ce', border: '#e9d5ff' },
  gray: { bg: '#f1f5f9', text: '#475569', border: '#cbd5e1' },
};

const EMOTION_COLORS = {
  satisfied: '#10b981',
  calm: '#3b82f6',
  anxious: '#f59e0b',
  frustrated: '#f97316',
  angry: '#ef4444',
};

const ALERT_STYLES = {
  high: { bg: '#fef2f2', border: '#fca5a5', text: '#991b1b', icon: ShieldAlert },
  medium: { bg: '#fffbeb', border: '#fcd34d', text: '#92400e', icon: AlertTriangle },
  info: { bg: '#eff6ff', border: '#93c5fd', text: '#1e40af', icon: Info },
};

const INPUT_MODE_LABELS = {
  audio_url: 'אודיו ישיר (URL)',
  audio_inline: 'אודיו מקומי',
  transcript: 'תמלול טקסט',
  transcript_fallback: 'תמלול (גיבוי)',
};

const CallIntelligenceCard = ({ data, compact = false, showTechnicalMeta = false }) => {
  if (!data || typeof data !== 'object' || data.health_score === undefined) {
    return null;
  }

  const health = Number(data.health_score ?? 0);
  const healthColor = health >= 75 ? '#10b981' : health >= 50 ? '#f59e0b' : '#ef4444';
  const healthLabel = health >= 75 ? 'מצוין' : health >= 50 ? 'סביר' : 'דורש תשומת לב';

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.max(0, Math.min(100, health)) / 100) * circumference;

  const alerts = Array.isArray(data.alerts) ? data.alerts : [];
  const badges = Array.isArray(data.badges) ? data.badges : [];
  const emotions = Array.isArray(data.emotion_breakdown) ? data.emotion_breakdown : [];
  const qa = data.qa_scores || {};
  const business = data.business || {};
  const meta = data.meta || {};
  const sentiment = data.sentiment || {};

  const scorecards = [
    {
      label: 'אמפתיה ונציג',
      value: `${qa.agent_empathy ?? 0} / 10`,
      pct: Math.min(100, (Number(qa.agent_empathy ?? 0) / 10) * 100),
      color: '#3b82f6',
    },
    {
      label: 'פתרון פנייה',
      value: `${qa.issue_resolved_pct ?? 0}%`,
      pct: Number(qa.issue_resolved_pct ?? 0),
      color: '#10b981',
    },
    {
      label: 'סיכון נטישה',
      value: `${qa.churn_risk_pct ?? 0}%`,
      pct: Number(qa.churn_risk_pct ?? 0),
      color: Number(qa.churn_risk_pct ?? 0) >= 60 ? '#ef4444' : '#f59e0b',
    },
    {
      label: 'מתח בקול',
      value: `${qa.vocal_tension_pct ?? 0}%`,
      pct: Number(qa.vocal_tension_pct ?? 0),
      color: Number(qa.vocal_tension_pct ?? 0) >= 60 ? '#ef4444' : '#8b5cf6',
    },
  ];

  return (
    <div
      dir="rtl"
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '16px',
        padding: compact ? '1rem' : '1.35rem',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
      }}
    >
      {/* Alerts Banner */}
      {alerts.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {alerts.map((al, idx) => {
            const st = ALERT_STYLES[al.severity] || ALERT_STYLES.info;
            const Icon = st.icon;
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  backgroundColor: st.bg,
                  border: `1px solid ${st.border}`,
                  color: st.text,
                  fontWeight: 600,
                  fontSize: '0.9rem',
                }}
              >
                <Icon size={18} />
                <span>{al.text}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Header Row: Gauge + Badges */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', width: '82px', height: '82px', flexShrink: 0 }}>
          <svg width="82" height="82" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="41" cy="41" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="8" />
            <circle
              cx="41"
              cy="41"
              r={radius}
              fill="none"
              stroke={healthColor}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              style={{ transition: 'stroke-dashoffset 0.5s ease' }}
            />
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>
              {health}
            </span>
            <span style={{ fontSize: '0.65rem', color: '#64748b', fontWeight: 600 }}>ציון שיחה</span>
          </div>
        </div>

        <div style={{ flex: 1, minWidth: '220px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Sparkles size={16} color="#6366f1" />
              אינטליגנציית שיחה
            </span>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: healthColor }}>
              • {healthLabel}
            </span>
            {sentiment.low_confidence && (
              <span
                style={{
                  fontSize: '0.75rem',
                  color: '#64748b',
                  background: '#f1f5f9',
                  padding: '2px 8px',
                  borderRadius: '999px',
                }}
              >
                ודאות בינונית ({sentiment.confidence}%)
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {badges.map((b, i) => {
              const c = BADGE_COLORS[b.color] || BADGE_COLORS.gray;
              return (
                <span
                  key={i}
                  style={{
                    backgroundColor: c.bg,
                    color: c.text,
                    border: `1px solid ${c.border}`,
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  {b.label}
                  {b.confidence !== undefined && (
                    <span style={{ opacity: 0.75, fontSize: '0.74rem' }}>({b.confidence}%)</span>
                  )}
                </span>
              );
            })}
            {Number(business.buying_intent_pct ?? 0) >= 50 && (
              <span
                style={{
                  backgroundColor: '#faf5ff',
                  color: '#7e22ce',
                  border: '1px solid #e9d5ff',
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Flame size={13} />
                כוונת רכישה {business.buying_intent_pct}%
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Emotion Spectrum Bar */}
      {emotions.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#475569' }}>
            ספקטרום רגשות הלקוח
          </div>
          <div
            style={{
              display: 'flex',
              height: '10px',
              borderRadius: '999px',
              overflow: 'hidden',
              background: '#f1f5f9',
            }}
          >
            {emotions.map((em) => (
              <div
                key={em.key}
                title={`${em.label}: ${em.percent}%`}
                style={{
                  width: `${em.percent}%`,
                  backgroundColor: EMOTION_COLORS[em.key] || '#94a3b8',
                  transition: 'width 0.4s ease',
                }}
              />
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.78rem', color: '#475569' }}>
            {emotions.filter((e) => e.percent >= 1).map((em) => (
              <span key={em.key} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: EMOTION_COLORS[em.key] || '#94a3b8',
                  }}
                />
                <strong>{em.label}</strong> {em.percent}%
              </span>
            ))}
          </div>
        </div>
      )}

      {/* QA & Risk Scorecards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '10px',
        }}
      >
        {scorecards.map((card) => (
          <div
            key={card.label}
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '10px',
              padding: '10px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>{card.label}</span>
              <span style={{ color: '#0f172a', fontWeight: 700 }}>{card.value}</span>
            </div>
            <div style={{ height: '6px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.max(0, Math.min(100, card.pct))}%`,
                  height: '100%',
                  backgroundColor: card.color,
                  borderRadius: '999px',
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Meta Footer (Admin/Technical view only) */}
      {showTechnicalMeta && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
            paddingTop: '8px',
            borderTop: '1px solid #f1f5f9',
            fontSize: '0.76rem',
            color: '#64748b',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Cpu size={13} /> {meta.model || 'gemini-decision-1'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <TrendingUp size={13} /> {INPUT_MODE_LABELS[meta.input_mode] || meta.input_mode || 'אוטומטי'}
            </span>
            {meta.latency_sec !== undefined && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Clock size={13} /> {meta.latency_sec}s
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {meta.input_tokens !== undefined && (
              <span>
                {meta.input_tokens.toLocaleString()} טוקנים
                {meta.audio_tokens > 0 ? ` (${meta.audio_tokens.toLocaleString()} אודיו)` : ''}
              </span>
            )}
            {meta.cost_usd !== undefined && (
              <span style={{ fontWeight: 600, color: '#047857' }}>
                עלות: ${Number(meta.cost_usd).toFixed(5)}
              </span>
            )}
            {alerts.length === 0 && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#10b981', fontWeight: 600 }}>
                <CheckCircle2 size={13} /> תקין
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CallIntelligenceCard;
