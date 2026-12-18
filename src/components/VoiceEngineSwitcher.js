import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    Zap,
    Layers,
    CheckCircle2,
    Loader2,
    Volume2,
    Sparkles,
    AlertCircle,
    Search,
    Play,
    Square,
    Brain,
    ChevronDown,
    ChevronUp,
    Sliders,
    Save,
    RotateCcw,
    Radio,
} from 'lucide-react';
import { callsApi } from './APIcalls';

const DEFAULT_VOICES = [
    { id: 'Achird', label: 'Achird (גברי - חם וידידותי)', requires_tier3: false },
    { id: 'Charon', label: 'Charon (גברי - ברור ויציב)', requires_tier3: false },
    { id: 'Algieba', label: 'Algieba (גברי - רגוע ואמין)', requires_tier3: false },
    { id: 'Alnilam', label: 'Alnilam (גברי - סמכותי)', requires_tier3: false },
    { id: 'Orus', label: 'Orus (גברי - ישיר)', requires_tier3: false },
    { id: 'Puck', label: 'Puck (גברי - אנרגטי)', requires_tier3: false },
    { id: 'Fenrir', label: 'Fenrir (גברי - עמוק)', requires_tier3: false },
    { id: 'Autonoe', label: 'Autonoe (נשי - נלהב למכירות)', requires_tier3: false },
    { id: 'Aoede', label: 'Aoede (נשי - טבעי וזורם)', requires_tier3: false },
    { id: 'Kore', label: 'Kore (נשי - ברור ומקצועי)', requires_tier3: false },
    { id: 'Callirrhoe', label: 'Callirrhoe (נשי - נינוח)', requires_tier3: false },
    { id: 'Despina', label: 'Despina (נשי - חלק ונעים)', requires_tier3: false },
    { id: 'Zephyr', label: 'Zephyr (נשי - בהיר)', requires_tier3: false },
    {
        id: 'voice_nbfenrj5tdbs',
        label: 'Eran (שכפול קול - דורש Tier 3)',
        requires_tier3: true,
    },
];

const DEFAULT_THINKING_LEVELS = [
    { id: 'off', label: 'ללא חשיבה (הכי מהיר - 0.39s)' },
    { id: 'minimal', label: 'Minimal (מהיר מאוד + חשיבה קלה)' },
    { id: 'low', label: 'Low (מומלץ לשיחות מכירה ופרוצדורות)' },
    { id: 'medium', label: 'Medium (מאוזן)' },
    { id: 'high', label: 'High (חשיבה עמוקה)' },
];

const DEFAULT_DUPLEX_THINKING_LEVELS = [
    { id: 'low', label: 'Low (הכי מהיר לשיחות טלפון)' },
    { id: 'medium', label: 'Medium (מאוזן)' },
    { id: 'high', label: 'High (חשיבה עמוקה)' },
];

const DEFAULT_TUNING = {
    start_of_speech_sensitivity: 'START_SENSITIVITY_HIGH',
    end_of_speech_sensitivity: 'END_SENSITIVITY_HIGH',
    silence_duration_ms: 450,
    prefix_padding_ms: 100,
    allow_barge_in: false,
    first_turn_block_sec: 1.5,
    vad_threshold_frames: 50,
    input_audio_gain: 1.35,
    silence_repeat_timeout_sec: 10,
};

const VoiceEngineSwitcher = ({ onNavigateTab }) => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [config, setConfig] = useState({
        engine: 'pipeline_3part',
        gemini_live_model: 'models/gemini-live-1',
        gemini_live_voice: 'Charon',
        thinking_level: 'off',
        gemini_duplex_model: 'gemini-live-duplex-1',
        gemini_duplex_voice: 'Charon',
        gemini_duplex_thinking_level: 'low',
        gemini_duplex_input_gain: 1.2,
        gemini_duplex_system_prompt: '',
        ...DEFAULT_TUNING,
    });
    const [showTuning, setShowTuning] = useState(false);
    const [showDuplexPrompt, setShowDuplexPrompt] = useState(false);
    const [voices, setVoices] = useState(DEFAULT_VOICES);
    const [thinkingLevels, setThinkingLevels] = useState(DEFAULT_THINKING_LEVELS);
    const [duplexThinkingLevels, setDuplexThinkingLevels] = useState(DEFAULT_DUPLEX_THINKING_LEVELS);
    const [pipelineSummary, setPipelineSummary] = useState({});
    const [toast, setToast] = useState(null);

    // Full-width 2,000+ voice explorer state
    const [showExplorer, setShowExplorer] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchGender, setSearchGender] = useState('');
    const [searchLanguage, setSearchLanguage] = useState('');
    const [searchPersona, setSearchPersona] = useState('');
    const [facets, setFacets] = useState({ languages: [], personas: [], contexts: [] });
    const [searching, setSearching] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [searchResults, setSearchResults] = useState([]);
    const [hasMore, setHasMore] = useState(false);
    const [catalogStats, setCatalogStats] = useState(null);
    const [testText, setTestText] = useState('היי, שלום! מדבר עומר מבוט טן, שומעים אותי טוב?');
    const [testingVoiceId, setTestingVoiceId] = useState(null);
    const [playingVoiceId, setPlayingVoiceId] = useState(null);
    const audioRef = useRef(null);

    const showToast = useCallback((type, text) => {
        setToast({ type, text });
        setTimeout(() => setToast(null), 4500);
    }, []);

    const stopPlayback = useCallback(() => {
        if (audioRef.current) {
            try {
                audioRef.current.pause();
                audioRef.current.currentTime = 0;
            } catch (_) {
                // ignore
            }
            audioRef.current = null;
        }
        setPlayingVoiceId(null);
    }, []);

    useEffect(() => () => stopPlayback(), [stopPlayback]);

    const fetchSetting = useCallback(async () => {
        try {
            const res = await callsApi.getVoiceEngineSetting();
            if (res?.config) {
                setConfig((prev) => ({ ...prev, ...res.config }));
            }
            if (Array.isArray(res?.gemini_live_voices) && res.gemini_live_voices.length > 0) {
                setVoices(res.gemini_live_voices);
            }
            if (Array.isArray(res?.thinking_levels) && res.thinking_levels.length > 0) {
                setThinkingLevels(res.thinking_levels);
            }
            if (Array.isArray(res?.duplex_thinking_levels) && res.duplex_thinking_levels.length > 0) {
                setDuplexThinkingLevels(res.duplex_thinking_levels);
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

    const runVoiceSearch = async ({ append = false, qOverride, genderOverride, langOverride, personaOverride } = {}) => {
        const nextOffset = append ? searchResults.length : 0;
        if (append) setLoadingMore(true);
        else setSearching(true);
        try {
            const res = await callsApi.searchGeminiLiveVoices({
                q: (typeof qOverride === 'string' ? qOverride : searchQuery).trim(),
                gender: typeof genderOverride === 'string' ? genderOverride : searchGender,
                language: typeof langOverride === 'string' ? langOverride : searchLanguage,
                persona: typeof personaOverride === 'string' ? personaOverride : searchPersona,
                offset: nextOffset,
                limit: 60,
            });
            const incoming = Array.isArray(res?.voices) ? res.voices : [];
            setSearchResults((prev) => (append ? [...prev, ...incoming] : incoming));
            setHasMore(Boolean(res?.has_more));
            setCatalogStats({ total: res?.total_catalog || 0, matched: res?.matched || 0 });
            if (res?.facets) {
                setFacets({
                    languages: res.facets.languages || [],
                    personas: res.facets.personas || [],
                    contexts: res.facets.contexts || [],
                });
            }
        } catch (err) {
            showToast('error', `❌ חיפוש קולות נכשל: ${err?.response?.data?.error || err.message}`);
        } finally {
            setSearching(false);
            setLoadingMore(false);
        }
    };

    const handleTestVoice = async (voiceId, engineOverride) => {
        const vid = String(voiceId || '').trim();
        if (!vid) return;
        if (playingVoiceId === vid) {
            stopPlayback();
            return;
        }
        stopPlayback();
        setTestingVoiceId(vid);
        const targetEngine = engineOverride || (config.engine === 'gemini_live_duplex' ? 'gemini_live_duplex' : 'gemini_4_live');
        try {
            const res = await callsApi.testGeminiLiveVoice({
                voice_id: vid,
                text: testText,
                engine: targetEngine,
                thinking_level: targetEngine === 'gemini_live_duplex' ? config.gemini_duplex_thinking_level : config.thinking_level,
            });
            if (res?.audio_b64) {
                const audio = new Audio(`data:${res.mime_type || 'audio/wav'};base64,${res.audio_b64}`);
                audioRef.current = audio;
                setPlayingVoiceId(vid);
                audio.onended = () => setPlayingVoiceId(null);
                audio.onerror = () => setPlayingVoiceId(null);
                await audio.play();
                showToast('success', `🔊 מנגן תצוגה מקדימה של "${vid}" (זמן תגובה: ${res.latency_ms}ms)`);
            }
        } catch (err) {
            showToast('error', `❌ בדיקת הקול נכשלה: ${err?.response?.data?.error || err.message}`);
        } finally {
            setTestingVoiceId(null);
        }
    };

    const isPipeline = config.engine === 'pipeline_3part';
    const isGeminiLive = config.engine === 'gemini_4_live';
    const isGeminiDuplex = config.engine === 'gemini_live_duplex';
    const selectedVoiceMeta = voices.find((v) => v.id === config.gemini_live_voice);
    const hasCustomSelectedVoice = Boolean(
        config.gemini_live_voice && !voices.some((v) => v.id === config.gemini_live_voice)
    );
    const hasCustomDuplexVoice = Boolean(
        config.gemini_duplex_voice && !voices.some((v) => v.id === config.gemini_duplex_voice)
    );

    const cardStyle = (active, accentColor) => {
        let activeBg = '#ecfdf5';
        if (accentColor === '#4f46e5') activeBg = '#f5f3ff';
        else if (accentColor === '#0284c7') activeBg = '#f0f9ff';
        return {
            flex: '1 1 300px',
            border: active ? `2px solid ${accentColor}` : '1px solid #e4e4e7',
            backgroundColor: active ? activeBg : '#ffffff',
            borderRadius: '12px',
            padding: '1rem 1.15rem',
            cursor: saving ? 'wait' : 'pointer',
            transition: 'all 0.15s ease',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.65rem',
            position: 'relative',
            boxSizing: 'border-box',
        };
    };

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
                boxSizing: 'border-box',
                width: '100%',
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
                            בחר בזמן אמת בין המודל המשולש (Deepgram + DeepSeek + Google), Gemini Live 1 או Gemini Live Full Duplex — נכנס לתוקף מיידית מהשיחה הבאה.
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
                            backgroundColor: isGeminiDuplex ? '#e0f2fe' : isGeminiLive ? '#ede9fe' : '#d1fae5',
                            color: isGeminiDuplex ? '#0369a1' : isGeminiLive ? '#4338ca' : '#065f46',
                        }}
                    >
                        {isGeminiDuplex
                            ? 'פעיל כעת: Gemini Live Full Duplex'
                            : isGeminiLive
                            ? 'פעיל כעת: Gemini Live 1'
                            : 'פעיל כעת: מודל משולש (3-Part)'}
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
                <>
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

                        {/* Option 2: Gemini Live 1 */}
                        <div
                            style={cardStyle(isGeminiLive, '#4f46e5')}
                            onClick={() => {
                                if (!saving && !isGeminiLive) {
                                    savePatch(
                                        { engine: 'gemini_4_live' },
                                        '✅ עברת ל-Gemini Live 1 (Speech-to-Speech) — פעיל מהשיחה הבאה.'
                                    );
                                }
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#312e81' }}>
                                    <Sparkles size={18} color="#4f46e5" />
                                    Gemini Live 1 (Speech-to-Speech)
                                </div>
                                {isGeminiLive && <CheckCircle2 size={18} color="#4f46e5" />}
                            </div>

                            <div style={{ fontSize: '0.82rem', color: '#374151', lineHeight: 1.45 }}>
                                מודל אודיו-לאודיו ישיר בזמן אמת (<code style={{ fontSize: '0.78rem' }}>{config.gemini_live_model}</code>) עם שיהוי נמוך במיוחד והבנת טון טבעית.
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    marginTop: '2px',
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
                                                `✅ קול Gemini Live 1 עודכן ל-${e.target.value}.`
                                            )
                                        }
                                        style={{
                                            border: '1px solid #d4d4d8',
                                            borderRadius: '8px',
                                            padding: '4px 8px',
                                            fontSize: '0.8rem',
                                            backgroundColor: '#ffffff',
                                            color: '#111827',
                                            maxWidth: '215px',
                                        }}
                                    >
                                        {hasCustomSelectedVoice && (
                                            <option value={config.gemini_live_voice}>
                                                {config.gemini_live_voice} (קול מותאם מהקטלוג)
                                            </option>
                                        )}
                                        {voices.map((v) => (
                                            <option key={v.id} value={v.id}>
                                                {v.label}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <button
                                    type="button"
                                    disabled={testingVoiceId === config.gemini_live_voice}
                                    onClick={() => handleTestVoice(config.gemini_live_voice)}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px',
                                        border: '1px solid #c7d2fe',
                                        backgroundColor: playingVoiceId === config.gemini_live_voice ? '#4f46e5' : '#eef2ff',
                                        color: playingVoiceId === config.gemini_live_voice ? '#ffffff' : '#3730a3',
                                        borderRadius: '8px',
                                        padding: '4px 10px',
                                        fontSize: '0.78rem',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                    }}
                                >
                                    {testingVoiceId === config.gemini_live_voice ? (
                                        <Loader2 size={13} className="animate-spin" />
                                    ) : playingVoiceId === config.gemini_live_voice ? (
                                        <Square size={12} />
                                    ) : (
                                        <Play size={12} />
                                    )}
                                    <span>{playingVoiceId === config.gemini_live_voice ? 'עצור' : 'בדוק קול בלייב'}</span>
                                </button>

                                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#1f2937' }}>
                                    <Brain size={14} color="#4f46e5" />
                                    <span>דרגת חשיבה:</span>
                                    <select
                                        value={config.thinking_level || 'off'}
                                        disabled={saving}
                                        onChange={(e) =>
                                            savePatch(
                                                { thinking_level: e.target.value },
                                                `✅ דרגת החשיבה עודכנה ל-${e.target.value}.`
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
                                        {thinkingLevels.map((lvl) => (
                                            <option key={lvl.id} value={lvl.id}>
                                                {lvl.label}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <button
                                    type="button"
                                    onClick={() => {
                                        const next = !showExplorer;
                                        setShowExplorer(next);
                                        if (next && searchResults.length === 0) {
                                            runVoiceSearch({ append: false });
                                        }
                                    }}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px',
                                        border: '1px dashed #a5b4fc',
                                        backgroundColor: '#ffffff',
                                        color: '#4338ca',
                                        borderRadius: '8px',
                                        padding: '4px 10px',
                                        fontSize: '0.78rem',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                    }}
                                >
                                    <Search size={13} />
                                    <span>קטלוג 2,000+ קולות</span>
                                    {showExplorer ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowTuning((v) => !v)}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px',
                                        border: '1px solid #d4d4d8',
                                        backgroundColor: showTuning ? '#eef2ff' : '#ffffff',
                                        color: showTuning ? '#3730a3' : '#27272a',
                                        borderRadius: '8px',
                                        padding: '4px 10px',
                                        fontSize: '0.78rem',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                    }}
                                >
                                    <Sliders size={13} />
                                    <span>כוונון VAD והתפרצויות</span>
                                    {showTuning ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                </button>
                            </div>

                            {selectedVoiceMeta?.requires_tier3 && (
                                <div style={{ fontSize: '0.76rem', color: '#b45309', backgroundColor: '#fffbeb', padding: '5px 8px', borderRadius: '6px', border: '1px solid #fde68a' }}>
                                    שים לב: קול משוכפל ב-Gemini Live 1 דורש Paid Quota Tier 3 בחשבון Google (ב-Tier 2 תחזור שגיאת 1008).
                                </div>
                            )}
                        </div>

                        {/* Option 3: Gemini Live Full Duplex (Duplex 1) */}
                        <div
                            style={cardStyle(isGeminiDuplex, '#0284c7')}
                            onClick={() => {
                                if (!saving && !isGeminiDuplex) {
                                    savePatch(
                                        { engine: 'gemini_live_duplex' },
                                        '✅ עברת ל-Gemini Live Full Duplex (Duplex 1) — פעיל מהשיחה הבאה.'
                                    );
                                }
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, color: '#0c4a6e' }}>
                                    <Radio size={18} color="#0284c7" />
                                    <span>Gemini Live Full Duplex (Duplex 1)</span>
                                    <span
                                        style={{
                                            fontSize: '0.7rem',
                                            fontWeight: 700,
                                            padding: '2px 7px',
                                            borderRadius: '999px',
                                            backgroundColor: '#e0f2fe',
                                            color: '#0369a1',
                                        }}
                                    >
                                        $0.09/דקה
                                    </span>
                                </div>
                                {isGeminiDuplex && <CheckCircle2 size={18} color="#0284c7" />}
                            </div>

                            <div style={{ fontSize: '0.82rem', color: '#374151', lineHeight: 1.45 }}>
                                מודל Full Duplex אמיתי (<code style={{ fontSize: '0.78rem' }}>{config.gemini_duplex_model || 'gemini-live-duplex-1'}</code>) — מקשיב ומדבר במקביל ללא גבולות תור וללא חסימת לקוח, עם התפרצויות טבעיות וחשיבה ברקע.
                            </div>

                            <div
                                style={{
                                    fontSize: '0.75rem',
                                    color: '#0369a1',
                                    backgroundColor: '#f0f9ff',
                                    padding: '5px 8px',
                                    borderRadius: '6px',
                                    border: '1px solid #bae6fd',
                                }}
                            >
                                הערה: המודל מותאם בעיקר לאנגלית (עברית נתמכת דרך הנחיות המערכת); לעברית מלאה במחיר נמוך יותר מומלץ Gemini Live 1.
                            </div>

                            <div
                                style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    gap: '0.6rem',
                                    marginTop: '2px',
                                }}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#1f2937' }}>
                                    <Volume2 size={14} color="#0284c7" />
                                    <span>קול:</span>
                                    <select
                                        value={config.gemini_duplex_voice || 'Charon'}
                                        disabled={saving}
                                        onChange={(e) =>
                                            savePatch(
                                                { gemini_duplex_voice: e.target.value },
                                                `✅ קול Full Duplex עודכן ל-${e.target.value}.`
                                            )
                                        }
                                        style={{
                                            border: '1px solid #d4d4d8',
                                            borderRadius: '8px',
                                            padding: '4px 8px',
                                            fontSize: '0.8rem',
                                            backgroundColor: '#ffffff',
                                            color: '#111827',
                                            maxWidth: '215px',
                                        }}
                                    >
                                        {hasCustomDuplexVoice && (
                                            <option value={config.gemini_duplex_voice}>
                                                {config.gemini_duplex_voice} (קול מותאם מהקטלוג)
                                            </option>
                                        )}
                                        {voices
                                            .filter((v) => !v.requires_tier3)
                                            .map((v) => (
                                                <option key={v.id} value={v.id}>
                                                    {v.label}
                                                </option>
                                            ))}
                                    </select>
                                </label>

                                <button
                                    type="button"
                                    disabled={testingVoiceId === (config.gemini_duplex_voice || 'Charon')}
                                    onClick={() => handleTestVoice(config.gemini_duplex_voice || 'Charon', 'gemini_live_duplex')}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px',
                                        border: '1px solid #bae6fd',
                                        backgroundColor: playingVoiceId === (config.gemini_duplex_voice || 'Charon') ? '#0284c7' : '#e0f2fe',
                                        color: playingVoiceId === (config.gemini_duplex_voice || 'Charon') ? '#ffffff' : '#0369a1',
                                        borderRadius: '8px',
                                        padding: '4px 10px',
                                        fontSize: '0.78rem',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                    }}
                                >
                                    {testingVoiceId === (config.gemini_duplex_voice || 'Charon') ? (
                                        <Loader2 size={13} className="animate-spin" />
                                    ) : playingVoiceId === (config.gemini_duplex_voice || 'Charon') ? (
                                        <Square size={12} />
                                    ) : (
                                        <Play size={12} />
                                    )}
                                    <span>{playingVoiceId === (config.gemini_duplex_voice || 'Charon') ? 'עצור' : 'בדוק קול ב-Duplex'}</span>
                                </button>

                                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#1f2937' }}>
                                    <Brain size={14} color="#0284c7" />
                                    <span>דרגת חשיבה:</span>
                                    <select
                                        value={config.gemini_duplex_thinking_level || 'low'}
                                        disabled={saving}
                                        onChange={(e) =>
                                            savePatch(
                                                { gemini_duplex_thinking_level: e.target.value },
                                                `✅ דרגת החשיבה ב-Full Duplex עודכנה ל-${e.target.value}.`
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
                                        {duplexThinkingLevels.map((lvl) => (
                                            <option key={lvl.id} value={lvl.id}>
                                                {lvl.label}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#1f2937' }}>
                                    <span>הגברת שמע:</span>
                                    <input
                                        type="number"
                                        min={0.5}
                                        max={3.0}
                                        step={0.1}
                                        value={config.gemini_duplex_input_gain ?? 1.2}
                                        onChange={(e) => setConfig((prev) => ({ ...prev, gemini_duplex_input_gain: e.target.value }))}
                                        onBlur={(e) =>
                                            savePatch(
                                                { gemini_duplex_input_gain: Number(e.target.value) || 1.2 },
                                                '✅ הגברת השמע ב-Full Duplex עודכנה.'
                                            )
                                        }
                                        style={{
                                            width: '62px',
                                            border: '1px solid #d4d4d8',
                                            borderRadius: '8px',
                                            padding: '4px 6px',
                                            fontSize: '0.8rem',
                                            backgroundColor: '#ffffff',
                                            color: '#111827',
                                        }}
                                    />
                                </label>

                                <button
                                    type="button"
                                    onClick={() => {
                                        const next = !showExplorer;
                                        setShowExplorer(next);
                                        if (next && searchResults.length === 0) {
                                            runVoiceSearch({ append: false });
                                        }
                                    }}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px',
                                        border: '1px dashed #7dd3fc',
                                        backgroundColor: '#ffffff',
                                        color: '#0369a1',
                                        borderRadius: '8px',
                                        padding: '4px 10px',
                                        fontSize: '0.78rem',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                    }}
                                >
                                    <Search size={13} />
                                    <span>קטלוג 2,000+ קולות</span>
                                    {showExplorer ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowDuplexPrompt((v) => !v)}
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px',
                                        border: '1px solid #bae6fd',
                                        backgroundColor: showDuplexPrompt ? '#0284c7' : '#ffffff',
                                        color: showDuplexPrompt ? '#ffffff' : '#0369a1',
                                        borderRadius: '8px',
                                        padding: '4px 10px',
                                        fontSize: '0.78rem',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                    }}
                                >
                                    <Sliders size={13} />
                                    <span>פרומפט ייעודי ל-Duplex</span>
                                    {showDuplexPrompt ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                </button>
                            </div>

                            {showDuplexPrompt && (
                                <div
                                    style={{
                                        marginTop: '6px',
                                        padding: '10px',
                                        borderRadius: '8px',
                                        backgroundColor: '#ffffff',
                                        border: '1px solid #bae6fd',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '8px',
                                    }}
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#0c4a6e' }}>
                                        פרומפט מערכת נפרד ל-Full Duplex (לא משפיע על Gemini Live 1 או המודל המשולש)
                                    </div>
                                    <textarea
                                        rows={7}
                                        value={config.gemini_duplex_system_prompt || ''}
                                        onChange={(e) =>
                                            setConfig((prev) => ({
                                                ...prev,
                                                gemini_duplex_system_prompt: e.target.value,
                                            }))
                                        }
                                        placeholder="הזן פרומפט קצר וברור המותאם לשיחת Full Duplex..."
                                        style={{
                                            width: '100%',
                                            boxSizing: 'border-box',
                                            border: '1px solid #d4d4d8',
                                            borderRadius: '8px',
                                            padding: '8px',
                                            fontSize: '0.8rem',
                                            lineHeight: 1.5,
                                            fontFamily: 'inherit',
                                            resize: 'vertical',
                                        }}
                                    />
                                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                                        <button
                                            type="button"
                                            disabled={saving}
                                            onClick={() =>
                                                savePatch(
                                                    { gemini_duplex_system_prompt: '' },
                                                    '✅ פרומפט ה-Duplex אופס לברירת המחדל.'
                                                )
                                            }
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '5px',
                                                border: '1px solid #d4d4d8',
                                                backgroundColor: '#ffffff',
                                                color: '#3f3f46',
                                                borderRadius: '8px',
                                                padding: '5px 11px',
                                                fontSize: '0.78rem',
                                                fontWeight: 600,
                                                cursor: 'pointer',
                                            }}
                                        >
                                            <RotateCcw size={13} />
                                            <span>אפס לברירת מחדל</span>
                                        </button>
                                        <button
                                            type="button"
                                            disabled={saving}
                                            onClick={() =>
                                                savePatch(
                                                    { gemini_duplex_system_prompt: config.gemini_duplex_system_prompt || '' },
                                                    '✅ פרומפט ה-Full Duplex נשמר!'
                                                )
                                            }
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '5px',
                                                border: 'none',
                                                backgroundColor: '#0284c7',
                                                color: '#ffffff',
                                                borderRadius: '8px',
                                                padding: '5px 13px',
                                                fontSize: '0.78rem',
                                                fontWeight: 600,
                                                cursor: 'pointer',
                                            }}
                                        >
                                            <Save size={13} />
                                            <span>שמור פרומפט Duplex</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Full-width Gemini Live 1 VAD / Barge-In / Gain Tuning Panel */}
                    {showTuning && (
                        <div
                            style={{
                                marginTop: '1rem',
                                padding: '1rem 1.15rem',
                                backgroundColor: '#fafafa',
                                border: '1px solid #e4e4e7',
                                borderRadius: '12px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.9rem',
                                width: '100%',
                                boxSizing: 'border-box',
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                                <div>
                                    <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#111827' }}>
                                        כוונון מתקדם ל-Gemini Live 1 (VAD, התפרצויות ושמע נכנס)
                                    </div>
                                    <div style={{ fontSize: '0.78rem', color: '#6b7280' }}>
                                        התאמת רגישות זיהוי דיבור, המתנת שתיקה, חסימות והגברת קו הלקוח.
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() =>
                                            savePatch(
                                                { ...DEFAULT_TUNING },
                                                '✅ כוונון Gemini Live 1 אופס לברירת המחדל.'
                                            )
                                        }
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '5px',
                                            border: '1px solid #d4d4d8',
                                            backgroundColor: '#ffffff',
                                            color: '#3f3f46',
                                            borderRadius: '8px',
                                            padding: '5px 11px',
                                            fontSize: '0.78rem',
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                        }}
                                    >
                                        <RotateCcw size={13} />
                                        <span>אפס לברירת מחדל</span>
                                    </button>
                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() =>
                                            savePatch(
                                                {
                                                    start_of_speech_sensitivity: config.start_of_speech_sensitivity,
                                                    end_of_speech_sensitivity: config.end_of_speech_sensitivity,
                                                    silence_duration_ms: Number(config.silence_duration_ms),
                                                    prefix_padding_ms: Number(config.prefix_padding_ms),
                                                    allow_barge_in: Boolean(config.allow_barge_in),
                                                    first_turn_block_sec: Number(config.first_turn_block_sec),
                                                    vad_threshold_frames: Number(config.vad_threshold_frames),
                                                    input_audio_gain: Number(config.input_audio_gain),
                                                    silence_repeat_timeout_sec: Number(config.silence_repeat_timeout_sec ?? 10),
                                                },
                                                '✅ הגדרות ה-VAD וההתפרצויות של Gemini Live 1 נשמרו!'
                                            )
                                        }
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '5px',
                                            border: 'none',
                                            backgroundColor: '#4f46e5',
                                            color: '#ffffff',
                                            borderRadius: '8px',
                                            padding: '5px 13px',
                                            fontSize: '0.78rem',
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                        }}
                                    >
                                        <Save size={13} />
                                        <span>שמור כוונון</span>
                                    </button>
                                </div>
                            </div>

                            <div
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                                    gap: '0.75rem',
                                }}
                            >
                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
                                    <span style={{ fontSize: '0.79rem', fontWeight: 600, color: '#18181b' }}>רגישות תחילת דיבור (start_of_speech_sensitivity)</span>
                                    <select
                                        value={config.start_of_speech_sensitivity || 'START_SENSITIVITY_HIGH'}
                                        onChange={(e) => setConfig((prev) => ({ ...prev, start_of_speech_sensitivity: e.target.value }))}
                                        style={{ border: '1px solid #d4d4d8', borderRadius: '6px', padding: '5px 8px', fontSize: '0.8rem', background: '#fff' }}
                                    >
                                        <option value="START_SENSITIVITY_HIGH">גבוהה (מזהה דיבור מיד)</option>
                                        <option value="START_SENSITIVITY_LOW">נמוכה (מסנן רעשי רקע)</option>
                                    </select>
                                    <span style={{ fontSize: '0.72rem', color: '#71717a' }}>כדאי להוריד לנמוכה אם יש רעשי רקע בקו.</span>
                                </label>

                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
                                    <span style={{ fontSize: '0.79rem', fontWeight: 600, color: '#18181b' }}>רגישות סיום דיבור (end_of_speech_sensitivity)</span>
                                    <select
                                        value={config.end_of_speech_sensitivity || 'END_SENSITIVITY_HIGH'}
                                        onChange={(e) => setConfig((prev) => ({ ...prev, end_of_speech_sensitivity: e.target.value }))}
                                        style={{ border: '1px solid #d4d4d8', borderRadius: '6px', padding: '5px 8px', fontSize: '0.8rem', background: '#fff' }}
                                    >
                                        <option value="END_SENSITIVITY_HIGH">גבוהה (סוגר תור מהר)</option>
                                        <option value="END_SENSITIVITY_LOW">נמוכה (סבלני להפסקות)</option>
                                    </select>
                                    <span style={{ fontSize: '0.72rem', color: '#71717a' }}>קובע כמה מהר גוגל מחליט שהלקוח סיים משפט.</span>
                                </label>

                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
                                    <span style={{ fontSize: '0.79rem', fontWeight: 600, color: '#18181b' }}>המתנת שתיקה (silence_duration_ms)</span>
                                    <input
                                        type="number"
                                        min={200}
                                        max={2000}
                                        step={50}
                                        value={config.silence_duration_ms ?? 450}
                                        onChange={(e) => setConfig((prev) => ({ ...prev, silence_duration_ms: e.target.value }))}
                                        style={{ border: '1px solid #d4d4d8', borderRadius: '6px', padding: '5px 8px', fontSize: '0.8rem' }}
                                    />
                                    <span style={{ fontSize: '0.72rem', color: '#71717a' }}>200–2000ms. מומלץ 500–650ms לשיחה מאוזנת.</span>
                                </label>

                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
                                    <span style={{ fontSize: '0.79rem', fontWeight: 600, color: '#18181b' }}>ריפוד תחילת מילה (prefix_padding_ms)</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={500}
                                        step={25}
                                        value={config.prefix_padding_ms ?? 100}
                                        onChange={(e) => setConfig((prev) => ({ ...prev, prefix_padding_ms: e.target.value }))}
                                        style={{ border: '1px solid #d4d4d8', borderRadius: '6px', padding: '5px 8px', fontSize: '0.8rem' }}
                                    />
                                    <span style={{ fontSize: '0.72rem', color: '#71717a' }}>0–500ms. מונע חיתוך של האות הראשונה בדיבור.</span>
                                </label>

                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
                                    <span style={{ fontSize: '0.79rem', fontWeight: 600, color: '#18181b' }}>חסימת פתיחת שיחה (שניות)</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={8}
                                        step={0.5}
                                        value={config.first_turn_block_sec ?? 1.5}
                                        onChange={(e) => setConfig((prev) => ({ ...prev, first_turn_block_sec: e.target.value }))}
                                        style={{ border: '1px solid #d4d4d8', borderRadius: '6px', padding: '5px 8px', fontSize: '0.8rem' }}
                                    />
                                    <span style={{ fontSize: '0.72rem', color: '#71717a' }}>זמן חסימת קלט בתחילת השיחה בזמן ה-"היי".</span>
                                </label>

                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
                                    <span style={{ fontSize: '0.79rem', fontWeight: 600, color: '#18181b' }}>סף פריימים לקטיעה ({((Number(config.vad_threshold_frames) || 50) * 0.02).toFixed(2)}s)</span>
                                    <input
                                        type="number"
                                        min={5}
                                        max={150}
                                        step={5}
                                        value={config.vad_threshold_frames ?? 50}
                                        onChange={(e) => setConfig((prev) => ({ ...prev, vad_threshold_frames: e.target.value }))}
                                        style={{ border: '1px solid #d4d4d8', borderRadius: '6px', padding: '5px 8px', fontSize: '0.8rem' }}
                                    />
                                    <span style={{ fontSize: '0.72rem', color: '#71717a' }}>5–150 פריימים (כל פריים = 20ms). פעיל כשהתפרצות מופעלת.</span>
                                </label>

                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
                                    <span style={{ fontSize: '0.79rem', fontWeight: 600, color: '#18181b' }}>הגברת שמע לקוח (Input Gain)</span>
                                    <input
                                        type="number"
                                        min={0.5}
                                        max={3.0}
                                        step={0.1}
                                        value={config.input_audio_gain ?? 1.35}
                                        onChange={(e) => setConfig((prev) => ({ ...prev, input_audio_gain: e.target.value }))}
                                        style={{ border: '1px solid #d4d4d8', borderRadius: '6px', padding: '5px 8px', fontSize: '0.8rem' }}
                                    />
                                    <span style={{ fontSize: '0.72rem', color: '#71717a' }}>1.0 = עוצמה מקורית. מומלץ 1.2–1.5 (גבוה מדי מעוות).</span>
                                </label>

                                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #e4e4e7' }}>
                                    <span style={{ fontSize: '0.79rem', fontWeight: 600, color: '#18181b' }}>חזרה על המשפט בשתיקה (שניות)</span>
                                    <input
                                        type="number"
                                        min={0}
                                        max={120}
                                        step={1}
                                        value={config.silence_repeat_timeout_sec ?? 10}
                                        onChange={(e) => setConfig((prev) => ({ ...prev, silence_repeat_timeout_sec: e.target.value }))}
                                        style={{ border: '1px solid #d4d4d8', borderRadius: '6px', padding: '5px 8px', fontSize: '0.8rem' }}
                                    />
                                    <span style={{ fontSize: '0.72rem', color: '#71717a' }}>0 = כבוי. לאחר X שניות של שתיקה הבוט יגיד "אמרתי" ויחזור על המשפט האחרון פעם אחת לפני ניתוק.</span>
                                </label>

                                <label style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '6px', background: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #e4e4e7', cursor: 'pointer' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <input
                                            type="checkbox"
                                            checked={Boolean(config.allow_barge_in)}
                                            onChange={(e) => setConfig((prev) => ({ ...prev, allow_barge_in: e.target.checked }))}
                                        />
                                        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#18181b' }}>אפשר התפרצות לקוח (Barge-In)</span>
                                    </div>
                                    <span style={{ fontSize: '0.72rem', color: '#71717a' }}>כשהוא כבוי הבוט מסיים משפט בלי להיקטע; כשהוא דלוק הלקוח יכול לעצור את הבוט באמצע.</span>
                                </label>
                            </div>
                        </div>
                    )}

                    {/* Full-width 2,000+ Voice Explorer Panel */}
                    {showExplorer && (
                        <div
                            style={{
                                marginTop: '1rem',
                                padding: '1rem',
                                backgroundColor: '#fafafa',
                                border: '1px solid #e4e4e7',
                                borderRadius: '12px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.75rem',
                                width: '100%',
                                boxSizing: 'border-box',
                            }}
                        >
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            runVoiceSearch({ append: false });
                                        }
                                    }}
                                    placeholder="חפש שם קול, ID (למשל en-us-..., advisor, warm, cheerful)..."
                                    style={{
                                        flex: '2 1 240px',
                                        border: '1px solid #d4d4d8',
                                        borderRadius: '8px',
                                        padding: '6px 10px',
                                        fontSize: '0.82rem',
                                        backgroundColor: '#ffffff',
                                    }}
                                />

                                <select
                                    value={searchLanguage}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setSearchLanguage(val);
                                        runVoiceSearch({ append: false, langOverride: val });
                                    }}
                                    style={{
                                        flex: '1 1 130px',
                                        border: '1px solid #d4d4d8',
                                        borderRadius: '8px',
                                        padding: '6px 8px',
                                        fontSize: '0.82rem',
                                        backgroundColor: '#ffffff',
                                    }}
                                >
                                    <option value="">כל השפות</option>
                                    {facets.languages.map((lang) => (
                                        <option key={lang} value={lang}>
                                            {lang}
                                        </option>
                                    ))}
                                </select>

                                <select
                                    value={searchPersona}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setSearchPersona(val);
                                        runVoiceSearch({ append: false, personaOverride: val });
                                    }}
                                    style={{
                                        flex: '1 1 160px',
                                        border: '1px solid #d4d4d8',
                                        borderRadius: '8px',
                                        padding: '6px 8px',
                                        fontSize: '0.82rem',
                                        backgroundColor: '#ffffff',
                                    }}
                                >
                                    <option value="">כל הקטגוריות / הסגנונות</option>
                                    {facets.personas.map((p) => (
                                        <option key={p} value={p}>
                                            {p}
                                        </option>
                                    ))}
                                </select>

                                <select
                                    value={searchGender}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setSearchGender(val);
                                        runVoiceSearch({ append: false, genderOverride: val });
                                    }}
                                    style={{
                                        flex: '0 1 110px',
                                        border: '1px solid #d4d4d8',
                                        borderRadius: '8px',
                                        padding: '6px 8px',
                                        fontSize: '0.82rem',
                                        backgroundColor: '#ffffff',
                                    }}
                                >
                                    <option value="">כל המגדרים</option>
                                    <option value="male">גבר</option>
                                    <option value="female">אישה</option>
                                </select>

                                <button
                                    type="button"
                                    disabled={searching}
                                    onClick={() => runVoiceSearch({ append: false })}
                                    style={{
                                        border: 'none',
                                        backgroundColor: '#4f46e5',
                                        color: '#ffffff',
                                        borderRadius: '8px',
                                        padding: '6px 14px',
                                        fontSize: '0.82rem',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                    }}
                                >
                                    {searching ? 'מחפש...' : 'חפש'}
                                </button>

                                {searchQuery.trim() && (
                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() =>
                                            savePatch(
                                                isGeminiDuplex
                                                    ? { gemini_duplex_voice: searchQuery.trim() }
                                                    : { gemini_live_voice: searchQuery.trim() },
                                                `✅ קול "${searchQuery.trim()}" נבחר ונשמר.`
                                            )
                                        }
                                        style={{
                                            border: '1px solid #10b981',
                                            backgroundColor: '#ecfdf5',
                                            color: '#065f46',
                                            borderRadius: '8px',
                                            padding: '6px 10px',
                                            fontSize: '0.8rem',
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                        }}
                                    >
                                        השתמש ב-ID שהוקלד
                                    </button>
                                )}
                            </div>

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                                <input
                                    type="text"
                                    value={testText}
                                    onChange={(e) => setTestText(e.target.value)}
                                    placeholder="משפט בדיקה בעברית להאזנה בלייב..."
                                    style={{
                                        flex: '1 1 320px',
                                        border: '1px solid #e4e4e7',
                                        borderRadius: '8px',
                                        padding: '5px 10px',
                                        fontSize: '0.8rem',
                                        color: '#3f3f46',
                                        backgroundColor: '#ffffff',
                                    }}
                                />
                                {catalogStats && (
                                    <div style={{ fontSize: '0.78rem', color: '#52525b', fontWeight: 500 }}>
                                        מציג {searchResults.length} מתוך {catalogStats.matched} קולות תואמים (סה"כ {catalogStats.total} בקטלוג)
                                    </div>
                                )}
                            </div>

                            <div
                                style={{
                                    maxHeight: '360px',
                                    overflowY: 'auto',
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
                                    gap: '8px',
                                    padding: '2px',
                                }}
                            >
                                {searching ? (
                                    <div style={{ gridColumn: '1 / -1', padding: '1.5rem', textAlign: 'center', color: '#71717a', fontSize: '0.85rem' }}>
                                        טוען קולות מקטלוג Google...
                                    </div>
                                ) : searchResults.length === 0 ? (
                                    <div style={{ gridColumn: '1 / -1', padding: '1rem', textAlign: 'center', color: '#71717a', fontSize: '0.85rem' }}>
                                        לא נמצאו קולות תואמים. נסה לנקות מסננים או להדביק Voice ID ישירות.
                                    </div>
                                ) : (
                                    searchResults.map((v) => {
                                        const isActive = isGeminiDuplex
                                            ? config.gemini_duplex_voice === v.id
                                            : config.gemini_live_voice === v.id;
                                        const isTesting = testingVoiceId === v.id;
                                        const isPlaying = playingVoiceId === v.id;
                                        return (
                                            <div
                                                key={v.id}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    gap: '8px',
                                                    padding: '8px 10px',
                                                    borderRadius: '10px',
                                                    border: isActive ? '1.5px solid #4f46e5' : '1px solid #e4e4e7',
                                                    backgroundColor: isActive ? '#eef2ff' : '#ffffff',
                                                }}
                                            >
                                                <div style={{ minWidth: 0, flex: 1 }}>
                                                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                        {v.display_name}{' '}
                                                        <code style={{ fontSize: '0.72rem', color: '#6b7280', fontWeight: 400 }}>
                                                            ({v.id})
                                                        </code>
                                                    </div>
                                                    <div style={{ fontSize: '0.74rem', color: '#52525b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                        {[v.language_code, v.gender, v.pitch, v.persona].filter(Boolean).join(' · ')}
                                                    </div>
                                                    {v.description && (
                                                        <div style={{ fontSize: '0.72rem', color: '#71717a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={v.description}>
                                                            {v.description}
                                                        </div>
                                                    )}
                                                </div>

                                                <div style={{ display: 'flex', gap: '5px', flexShrink: 0 }}>
                                                    <button
                                                        type="button"
                                                        disabled={isTesting}
                                                        onClick={() => handleTestVoice(v.id)}
                                                        style={{
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '4px',
                                                            border: '1px solid #c7d2fe',
                                                            backgroundColor: isPlaying ? '#4f46e5' : '#ffffff',
                                                            color: isPlaying ? '#ffffff' : '#3730a3',
                                                            borderRadius: '6px',
                                                            padding: '4px 8px',
                                                            fontSize: '0.75rem',
                                                            fontWeight: 600,
                                                            cursor: 'pointer',
                                                        }}
                                                    >
                                                        {isTesting ? (
                                                            <Loader2 size={12} className="animate-spin" />
                                                        ) : isPlaying ? (
                                                            <Square size={11} />
                                                        ) : (
                                                            <Play size={11} />
                                                        )}
                                                        <span>{isPlaying ? 'עצור' : 'האזן'}</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={saving || isActive}
                                                        onClick={() =>
                                                            savePatch(
                                                                isGeminiDuplex
                                                                    ? { gemini_duplex_voice: v.id }
                                                                    : { gemini_live_voice: v.id },
                                                                `✅ הקול "${v.display_name}" (${v.id}) נבחר ונשמר.`
                                                            )
                                                        }
                                                        style={{
                                                            border: 'none',
                                                            backgroundColor: isActive ? '#10b981' : '#4f46e5',
                                                            color: '#ffffff',
                                                            borderRadius: '6px',
                                                            padding: '4px 9px',
                                                            fontSize: '0.75rem',
                                                            fontWeight: 600,
                                                            cursor: isActive ? 'default' : 'pointer',
                                                        }}
                                                    >
                                                        {isActive ? 'נבחר ✓' : 'בחר'}
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            {hasMore && (
                                <div style={{ textAlign: 'center', paddingTop: '4px' }}>
                                    <button
                                        type="button"
                                        disabled={loadingMore}
                                        onClick={() => runVoiceSearch({ append: true })}
                                        style={{
                                            border: '1px solid #c7d2fe',
                                            backgroundColor: '#ffffff',
                                            color: '#4338ca',
                                            borderRadius: '8px',
                                            padding: '6px 18px',
                                            fontSize: '0.82rem',
                                            fontWeight: 600,
                                            cursor: 'pointer',
                                        }}
                                    >
                                        {loadingMore ? 'טוען עוד...' : `טען עוד קולות (${catalogStats ? catalogStats.matched - searchResults.length : ''} נותרו)`}
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default VoiceEngineSwitcher;
