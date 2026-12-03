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

const VoiceEngineSwitcher = ({ onNavigateTab }) => {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [config, setConfig] = useState({
        engine: 'pipeline_3part',
        gemini_live_model: 'models/gemini-4-live',
        gemini_live_voice: 'Charon',
        enable_affective_dialog: false,
        thinking_level: 'off',
    });
    const [voices, setVoices] = useState(DEFAULT_VOICES);
    const [thinkingLevels, setThinkingLevels] = useState(DEFAULT_THINKING_LEVELS);
    const [pipelineSummary, setPipelineSummary] = useState({});
    const [toast, setToast] = useState(null);

    // Search & live preview state
    const [showExplorer, setShowExplorer] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchGender, setSearchGender] = useState('');
    const [searching, setSearching] = useState(false);
    const [searchResults, setSearchResults] = useState([]);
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

    const handleSearchVoices = async (overrideQuery) => {
        const qVal = typeof overrideQuery === 'string' ? overrideQuery : searchQuery;
        setSearching(true);
        try {
            const res = await callsApi.searchGeminiLiveVoices({
                q: qVal.trim(),
                gender: searchGender,
                limit: 40,
            });
            setSearchResults(Array.isArray(res?.voices) ? res.voices : []);
            setCatalogStats({ total: res?.total_catalog || 0, matched: res?.matched || 0 });
        } catch (err) {
            showToast('error', `❌ חיפוש קולות נכשל: ${err?.response?.data?.error || err.message}`);
        } finally {
            setSearching(false);
        }
    };

    const handleTestVoice = async (voiceId) => {
        const vid = String(voiceId || '').trim();
        if (!vid) return;
        if (playingVoiceId === vid) {
            stopPlayback();
            return;
        }
        stopPlayback();
        setTestingVoiceId(vid);
        try {
            const res = await callsApi.testGeminiLiveVoice({
                voice_id: vid,
                text: testText,
                thinking_level: config.thinking_level,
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
    const selectedVoiceMeta = voices.find((v) => v.id === config.gemini_live_voice);
    const hasCustomSelectedVoice = Boolean(
        config.gemini_live_voice && !voices.some((v) => v.id === config.gemini_live_voice)
    );

    const cardStyle = (active, accentColor) => ({
        flex: '1 1 340px',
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
                                gap: '0.65rem',
                                marginTop: '2px',
                            }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Voice selector + live preview */}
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

                            {/* Thinking level selector */}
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

                            {/* Affective dialog */}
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
                                <span>Affective Dialog</span>
                            </label>
                        </div>

                        {selectedVoiceMeta?.requires_tier3 && (
                            <div style={{ fontSize: '0.76rem', color: '#b45309', backgroundColor: '#fffbeb', padding: '5px 8px', borderRadius: '6px', border: '1px solid #fde68a' }}>
                                שים לב: קול משוכפל ב-Gemini 4 Live דורש Paid Quota Tier 3 בחשבון Google (ב-Tier 2 תחזור שגיאת 1008).
                            </div>
                        )}

                        {/* Collapsible 2,000+ Voice Explorer */}
                        <div onClick={(e) => e.stopPropagation()} style={{ marginTop: '4px' }}>
                            <button
                                type="button"
                                onClick={() => {
                                    const next = !showExplorer;
                                    setShowExplorer(next);
                                    if (next && searchResults.length === 0) {
                                        handleSearchVoices('');
                                    }
                                }}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    border: '1px dashed #a5b4fc',
                                    backgroundColor: '#ffffff',
                                    color: '#4338ca',
                                    borderRadius: '8px',
                                    padding: '5px 10px',
                                    fontSize: '0.78rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                }}
                            >
                                <Search size={13} />
                                <span>חיפוש מבין 2,000+ קולות (או הדבקת Voice ID)</span>
                                {showExplorer ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </button>

                            {showExplorer && (
                                <div
                                    style={{
                                        marginTop: '0.65rem',
                                        padding: '0.75rem',
                                        backgroundColor: '#ffffff',
                                        border: '1px solid #e4e4e7',
                                        borderRadius: '10px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '0.55rem',
                                    }}
                                >
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleSearchVoices();
                                                }
                                            }}
                                            placeholder="חפש שם קול, ID (למשל en-us-..., advisor, warm)..."
                                            style={{
                                                flex: '1 1 200px',
                                                border: '1px solid #d4d4d8',
                                                borderRadius: '8px',
                                                padding: '5px 9px',
                                                fontSize: '0.8rem',
                                            }}
                                        />
                                        <select
                                            value={searchGender}
                                            onChange={(e) => setSearchGender(e.target.value)}
                                            style={{
                                                border: '1px solid #d4d4d8',
                                                borderRadius: '8px',
                                                padding: '5px 8px',
                                                fontSize: '0.8rem',
                                                backgroundColor: '#fff',
                                            }}
                                        >
                                            <option value="">כל המגדרים</option>
                                            <option value="male">גבר</option>
                                            <option value="female">אישה</option>
                                        </select>
                                        <button
                                            type="button"
                                            disabled={searching}
                                            onClick={() => handleSearchVoices()}
                                            style={{
                                                border: 'none',
                                                backgroundColor: '#4f46e5',
                                                color: '#ffffff',
                                                borderRadius: '8px',
                                                padding: '5px 12px',
                                                fontSize: '0.8rem',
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
                                                        { gemini_live_voice: searchQuery.trim() },
                                                        `✅ קול "${searchQuery.trim()}" נבחר ונשמר.`
                                                    )
                                                }
                                                style={{
                                                    border: '1px solid #10b981',
                                                    backgroundColor: '#ecfdf5',
                                                    color: '#065f46',
                                                    borderRadius: '8px',
                                                    padding: '5px 10px',
                                                    fontSize: '0.78rem',
                                                    fontWeight: 600,
                                                    cursor: 'pointer',
                                                }}
                                            >
                                                השתמש ב-ID שהוקלד
                                            </button>
                                        )}
                                    </div>

                                    <input
                                        type="text"
                                        value={testText}
                                        onChange={(e) => setTestText(e.target.value)}
                                        placeholder="משפט בדיקה בעברית להאזנה בלייב..."
                                        style={{
                                            border: '1px solid #e4e4e7',
                                            borderRadius: '8px',
                                            padding: '4px 9px',
                                            fontSize: '0.78rem',
                                            color: '#3f3f46',
                                            backgroundColor: '#fafafa',
                                        }}
                                    />

                                    {catalogStats && (
                                        <div style={{ fontSize: '0.75rem', color: '#71717a' }}>
                                            נמצאו {catalogStats.matched} קולות מתוך {catalogStats.total} בקטלוג (מוצגים עד 40)
                                        </div>
                                    )}

                                    <div
                                        style={{
                                            maxHeight: '230px',
                                            overflowY: 'auto',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '6px',
                                        }}
                                    >
                                        {searching ? (
                                            <div style={{ padding: '1rem', textAlign: 'center', color: '#71717a', fontSize: '0.8rem' }}>
                                                טוען קולות מקטלוג Google...
                                            </div>
                                        ) : searchResults.length === 0 ? (
                                            <div style={{ padding: '0.75rem', textAlign: 'center', color: '#71717a', fontSize: '0.8rem' }}>
                                                לא נמצאו קולות תואמים. נסה מילה באנגלית (למשל warm, advisor, energetic) או הדבק Voice ID ישירות.
                                            </div>
                                        ) : (
                                            searchResults.map((v) => {
                                                const isActive = config.gemini_live_voice === v.id;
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
                                                            padding: '7px 9px',
                                                            borderRadius: '8px',
                                                            border: isActive ? '1px solid #4f46e5' : '1px solid #f4f4f5',
                                                            backgroundColor: isActive ? '#eef2ff' : '#fafafa',
                                                        }}
                                                    >
                                                        <div style={{ minWidth: 0, flex: 1 }}>
                                                            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#111827' }}>
                                                                {v.display_name}{' '}
                                                                <code style={{ fontSize: '0.73rem', color: '#6b7280', fontWeight: 400 }}>
                                                                    ({v.id})
                                                                </code>
                                                            </div>
                                                            <div style={{ fontSize: '0.74rem', color: '#52525b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                {[v.gender, v.pitch, v.accent, v.persona, v.description].filter(Boolean).join(' · ')}
                                                            </div>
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
                                                                    padding: '3px 8px',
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
                                                                        { gemini_live_voice: v.id },
                                                                        `✅ הקול "${v.display_name}" (${v.id}) נבחר ונשמר.`
                                                                    )
                                                                }
                                                                style={{
                                                                    border: 'none',
                                                                    backgroundColor: isActive ? '#10b981' : '#4f46e5',
                                                                    color: '#ffffff',
                                                                    borderRadius: '6px',
                                                                    padding: '3px 9px',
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
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default VoiceEngineSwitcher;
