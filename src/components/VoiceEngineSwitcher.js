import React, { useState, useEffect, useCallback } from 'react';
import {
    Zap,
    Layers,
    CheckCircle2,
    Loader2,
    Volume2,
    Sparkles,
    AlertCircle,
} from 'lucide-react';
import { callsApi } from './APIcalls';

const DEFAULT_VOICES = [
    { id: 'Charon', label: 'Charon (ברירת מחדל)', requires_tier3: false },
    { id: 'Puck', label: 'Puck', requires_tier3: false },
    { id: 'Aoede', label: 'Aoede', requires_tier3: false },
    { id: 'Fenrir', label: 'Fenrir', requires_tier3: false },
    { id: 'Kore', label: 'Kore', requires_tier3: false },
    { id: 'Zephyr', label: 'Zephyr', requires_tier3: false },
    { id: 'Orus', label: 'Orus', requires_tier3: false },
    {
        id: 'voice_nbfenrj5tdbs',
        label: 'Eran (שכפול קול - דורש Tier 3)',
        requires_tier3: true,
    },
];

const VoiceEngineSwitcher = ({ onNavigateTab }) => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [config, setConfig] = useState({
        engine: 'pipeline_3part',
        gemini_live_model: 'models/gemini-4-live',
        gemini_live_voice: 'Charon',
        enable_affective_dialog: false,
    });
    const [voices, setVoices] = useState(DEFAULT_VOICES);
    const [pipelineSummary, setPipelineSummary] = useState({});
    const [toast, setToast] = useState(null);

    const showToast = useCallback((type, text) => {
        setToast({ type, text });
        setTimeout(() => setToast(null), 4000);
    }, []);

    const fetchSetting = useCallback(async () => {
        try {
            const res = await callsApi.getVoiceEngineSetting();
            if (res?.config) {
                setConfig((prev) => ({ ...prev, ...res.config }));
            }
            if (Array.isArray(res?.gemini_live_voices) && res.gemini_live_voices.length > 0) {
                setVoices(res.gemini_live_voices);
            }
            if (res?.pipeline_summary) {
                setPipelineSummary(res.pipeline_summary);
            }
        } catch (err) {
            showToast('error', `לא ניתן לטעון הגדרת מנוע קול: ${err?.response?.data?.error || err.message}`);
        } finally {
            setLoading(false);
        }
    }, [showToast]);

    useEffect(() => {
        fetchSetting();
    }, [fetchSetting]);

    const savePatch = async (patch, successMessage) => {
        setSaving(true);
        const nextConfig = { ...config, ...patch };
        setConfig(nextConfig);
        try {
            const res = await callsApi.updateVoiceEngineSetting(nextConfig);
            if (res?.config) {
                setConfig((prev) => ({ ...prev, ...res.config }));
            }
            showToast('success', successMessage || '✅ הגדרת המנוע נשמרה ותחול מהשיחה הבאה.');
        } catch (err) {
            showToast('error', `❌ שמירה נכשלה: ${err?.response?.data?.error || err.message}`);
            fetchSetting();
        } finally {
            setSaving(false);
        }
    };

    const isPipeline = config.engine === 'pipeline_3part';
    const isGeminiLive = config.engine === 'gemini_4_live';
    const selectedVoiceMeta = voices.find((v) => v.id === config.gemini_live_voice);

    const cardStyle = (active, accentColor) => ({
        flex: '1 1 320px',
        border: active ? `2px solid ${accentColor}` : '1px solid #e4e4e7',
        backgroundColor: active ? (accentColor === '#4f46e5' ? '#f5f3ff' : '#ecfdf5') : '#ffffff',
        borderRadius: '12px',
        padding: '1rem 1.15rem',
        cursor: saving ? 'wait' : 'pointer',
        transition: 'all 0.15s ease',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.65rem',
        position: 'relative',
    });

    const linkBtnStyle = {
        border: '1px solid #d4d4d8',
        background: '#ffffff',
        color: '#27272a',
        borderRadius: '8px',
        padding: '4px 10px',
        fontSize: '0.78rem',
        fontWeight: 500,
        cursor: 'pointer',
    };

    return (
        <div
            style={{
                direction: 'rtl',
                backgroundColor: '#ffffff',
                border: '1px solid #e4e4e7',
                borderRadius: '14px',
                padding: '1.15rem 1.35rem',
                marginBottom: '1.5rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            }}
        >
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.75rem',
                    marginBottom: '0.9rem',
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <Zap size={20} color="#4f46e5" />
                    <div>
                        <div style={{ fontWeight: 700, fontSize: '1rem', color: '#111827' }}>
                            מנוע שיחה פעיל (Voice Engine Switcher)
                        </div>
                        <div style={{ fontSize: '0.82rem', color: '#6b7280' }}>
                            בחר בזמן אמת בין המודל המשולש (Deepgram + DeepSeek + Google) לבין Gemini 4 Live — נכנס לתוקף מיידית מהשיחה הבאה.
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {saving && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#4f46e5' }}>
                            <Loader2 size={15} className="animate-spin" />
                            שומר...
                        </span>
                    )}
                    <span
                        style={{
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            padding: '4px 10px',
                            borderRadius: '999px',
                            backgroundColor: isGeminiLive ? '#ede9fe' : '#d1fae5',
                            color: isGeminiLive ? '#4338ca' : '#065f46',
                        }}
                    >
                        {isGeminiLive ? 'פעיל כעת: Gemini 4 Live' : 'פעיל כעת: מודל משולש (3-Part)'}
                    </span>
                </div>
            </div>

            {toast && (
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        marginBottom: '0.85rem',
                        fontSize: '0.84rem',
                        backgroundColor: toast.type === 'error' ? '#fef2f2' : '#f0fdf4',
                        color: toast.type === 'error' ? '#991b1b' : '#166534',
                        border: `1px solid ${toast.type === 'error' ? '#fecaca' : '#bbf7d0'}`,
                    }}
                >
                    {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
                    <span>{toast.text}</span>
                </div>
            )}

            {loading ? (
                <div style={{ padding: '1rem', textAlign: 'center', color: '#71717a', fontSize: '0.88rem' }}>
                    <Loader2 size={18} className="animate-spin" style={{ display: 'inline', marginLeft: '8px' }} />
                    טוען מצב מנוע...
                </div>
            ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                    {/* Option 1: 3-Part Pipeline */}
                    <div
                        style={cardStyle(isPipeline, '#059669')}
                        onClick={() => {
                            if (!saving && !isPipeline) {
                                savePatch(
                                    { engine: 'pipeline_3part' },
                                    '✅ עברת למודל המשולש (Deepgram + DeepSeek + Google) — פעיל מהשיחה הבאה.'
                                );
                            }
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#064e3b' }}>
                                <Layers size={18} color="#059669" />
                                מודל משולש (Deepgram + DeepSeek + Google)
                            </div>
                            {isPipeline && <CheckCircle2 size={18} color="#059669" />}
                        </div>

                        <div style={{ fontSize: '0.82rem', color: '#374151', lineHeight: 1.45 }}>
                            תמלול STT ({pipelineSummary.stt || 'deepgram'}) → LLM ({pipelineSummary.llm_model || 'DeepSeek'}) → TTS ({pipelineSummary.tts_provider || 'google'} / {pipelineSummary.tts_voice || 'ברירת מחדל'})
                        </div>

                        {onNavigateTab && (
                            <div
                                style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: 'auto', paddingTop: '4px' }}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button type="button" style={linkBtnStyle} onClick={() => onNavigateTab('pipeline')}>
                                    הגדרות STT & Pipeline
                                </button>
                                <button type="button" style={linkBtnStyle} onClick={() => onNavigateTab('llm')}>
                                    מודלי AI
                                </button>
                                <button type="button" style={linkBtnStyle} onClick={() => onNavigateTab('tts')}>
                                    מנוע TTS
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Option 2: Gemini 4 Live */}
                    <div
                        style={cardStyle(isGeminiLive, '#4f46e5')}
                        onClick={() => {
                            if (!saving && !isGeminiLive) {
                                savePatch(
                                    { engine: 'gemini_4_live' },
                                    '✅ עברת ל-Gemini 4 Live (Speech-to-Speech) — פעיל מהשיחה הבאה.'
                                );
                            }
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#312e81' }}>
                                <Sparkles size={18} color="#4f46e5" />
                                Gemini 4 Live (Speech-to-Speech)
                            </div>
                            {isGeminiLive && <CheckCircle2 size={18} color="#4f46e5" />}
                        </div>

                        <div style={{ fontSize: '0.82rem', color: '#374151', lineHeight: 1.45 }}>
                            מודל אודיו-לאודיו ישיר בזמן אמת (<code style={{ fontSize: '0.78rem' }}>{config.gemini_live_model}</code>) עם שיהוי נמוך במיוחד.
                        </div>

                        <div
                            style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                gap: '0.75rem',
                                marginTop: 'auto',
                                paddingTop: '6px',
                            }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#1f2937' }}>
                                <Volume2 size={14} color="#4f46e5" />
                                <span>קול:</span>
                                <select
                                    value={config.gemini_live_voice}
                                    disabled={saving}
                                    onChange={(e) =>
                                        savePatch(
                                            { gemini_live_voice: e.target.value },
                                            `✅ קול Gemini 4 Live עודכן ל-${e.target.value}.`
                                        )
                                    }
                                    style={{
                                        border: '1px solid #d4d4d8',
                                        borderRadius: '8px',
                                        padding: '4px 8px',
                                        fontSize: '0.8rem',
                                        backgroundColor: '#ffffff',
                                        color: '#111827',
                                    }}
                                >
                                    {voices.map((v) => (
                                        <option key={v.id} value={v.id}>
                                            {v.label}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    fontSize: '0.8rem',
                                    color: '#1f2937',
                                    cursor: 'pointer',
                                }}
                            >
                                <input
                                    type="checkbox"
                                    checked={!!config.enable_affective_dialog}
                                    disabled={saving}
                                    onChange={(e) =>
                                        savePatch(
                                            { enable_affective_dialog: e.target.checked },
                                            e.target.checked
                                                ? '✅ Affective Dialog הופעל עבור Gemini 4 Live.'
                                                : 'Affective Dialog כובה.'
                                        )
                                    }
                                />
                                <span>Affective Dialog (התאמת טון ורגש)</span>
                            </label>
                        </div>

                        {selectedVoiceMeta?.requires_tier3 && (
                            <div style={{ fontSize: '0.76rem', color: '#b45309', backgroundColor: '#fffbeb', padding: '5px 8px', borderRadius: '6px', border: '1px solid #fde68a' }}>
                                שים לב: קול משוכפל ב-Gemini 4 Live דורש Paid Quota Tier 3 בחשבון Google (ב-Tier 2 תחזור שגיאת 1008).
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default VoiceEngineSwitcher;
