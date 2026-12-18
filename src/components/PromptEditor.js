// src/components/SystemPrompts.js
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Save, RefreshCw, FileText, Layers, CheckCircle2, Zap, Volume2 } from 'lucide-react';
import VoicePromptBundleEditor from './VoicePromptBundleEditor';
import { callsApi } from './APIcalls';

const TAG_MODE_OPTIONS = [
    { id: 'auto', label: 'אוטומטי (לפי מנוע)' },
    { id: 'google', label: 'Google TTS (<tags>)' },
    { id: 'elevenlabs', label: 'ElevenLabs ([tags])' },
    { id: 'none', label: 'ללא תגיות (Gemini Live 1)' },
];

const SystemPrompts = () => {
    const [mode, setMode] = useState('bundle'); // 'bundle' | 'legacy'
    const [prompts, setPrompts] = useState([]);
    const [selectedPrompt, setSelectedPrompt] = useState(null);
    const [editContent, setEditContent] = useState('');
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [message, setMessage] = useState(null);

    const [activePrompt, setActivePrompt] = useState('bot10');
    const [tagMode, setTagMode] = useState('auto');
    const [effectiveTagMode, setEffectiveTagMode] = useState('google');
    const [activeEngine, setActiveEngine] = useState('pipeline_3part');
    const [availablePrompts, setAvailablePrompts] = useState([
        { id: 'bot10', label: 'BOT 10 (ברירת מחדל)', builtin: true },
    ]);
    const [switchingActive, setSwitchingActive] = useState(false);
    const [switchToast, setSwitchToast] = useState(null);

    const baseURL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

    const showMessage = useCallback((text, type) => {
        setMessage({ text, type });
        setTimeout(() => setMessage(null), 3000);
    }, []);

    const fetchPrompts = useCallback(async () => {
        setLoading(true);
        try {
            const res = await axios.get(`${baseURL}/api/system-prompts/`);
            setPrompts(res.data);
        } catch (error) {
            console.error("Error fetching prompts", error);
            showMessage("Failed to load prompts", "error");
        } finally {
            setLoading(false);
        }
    }, [baseURL, showMessage]);

    const fetchActivePrompt = useCallback(async () => {
        try {
            const data = await callsApi.getActivePromptSetting();
            if (data) {
                setActivePrompt(data.active_prompt || 'bot10');
                setTagMode(data.tag_mode || 'auto');
                setEffectiveTagMode(data.effective_tag_mode || 'google');
                setActiveEngine(data.active_voice_engine || 'pipeline_3part');
                if (Array.isArray(data.available_prompts) && data.available_prompts.length > 0) {
                    setAvailablePrompts(data.available_prompts);
                }
            }
        } catch (error) {
            console.error("Error fetching active prompt setting", error);
        }
    }, []);

    useEffect(() => {
        fetchPrompts();
        fetchActivePrompt();
    }, [fetchPrompts, fetchActivePrompt]);

    const handleSwitchActivePrompt = async (nextPrompt, nextTagMode) => {
        setSwitchingActive(true);
        try {
            const payload = {};
            if (nextPrompt !== undefined) payload.active_prompt = nextPrompt;
            if (nextTagMode !== undefined) payload.tag_mode = nextTagMode;
            const res = await callsApi.updateActivePromptSetting(payload);
            const updatedPrompt = res.active_prompt || 'bot10';
            const updatedTagMode = res.tag_mode || 'auto';
            setActivePrompt(updatedPrompt);
            setTagMode(updatedTagMode);
            setEffectiveTagMode(res.effective_tag_mode || updatedTagMode);
            setSwitchToast({
                text: `הפרומפט הפעיל עודכן ל-${updatedPrompt} (מצב תגיות: ${updatedTagMode})`,
                type: 'success',
            });
            setTimeout(() => setSwitchToast(null), 3500);
        } catch (error) {
            console.error("Error switching active prompt", error);
            setSwitchToast({ text: 'שגיאה בהחלפת הפרומפט הפעיל', type: 'error' });
            setTimeout(() => setSwitchToast(null), 3500);
        } finally {
            setSwitchingActive(false);
        }
    };

    // פונקציה חדשה לסנכרון
    const handleSync = async () => {
        setSyncing(true);
        try {
            // קריאה ל-API לביצוע ה-Import
            // הערה: השתמשתי ב-POST, אם ה-View שלך מצפה ל-GET תשנה ל-axios.get
            await axios.post(`${baseURL}/api/import-prompts/`);
            
            showMessage("Prompts synced successfully!", "success");
            
            // רענון הרשימה לאחר הסנכרון כדי לראות את השינויים
            await Promise.all([fetchPrompts(), fetchActivePrompt()]);
        } catch (error) {
            console.error("Error syncing prompts", error);
            showMessage("Failed to sync prompts", "error");
        } finally {
            setSyncing(false);
        }
    };

    const handleSelectPrompt = (prompt) => {
        setSelectedPrompt(prompt);
        setEditContent(prompt.content);
        setMessage(null);
    };

    const handleSave = async () => {
        if (!selectedPrompt) return;
        setSaving(true);
        try {
            const res = await axios.patch(`${baseURL}/api/system-prompts/${selectedPrompt.id}/`, {
                content: editContent
            });
            
            // Update local list
            const updatedList = prompts.map(p => p.id === selectedPrompt.id ? res.data : p);
            setPrompts(updatedList);
            setSelectedPrompt(res.data);
            showMessage("Prompt updated successfully!", "success");
        } catch (error) {
            console.error("Error updating prompt", error);
            showMessage("Failed to update prompt", "error");
        } finally {
            setSaving(false);
        }
    };

    // --- Styles ---
    const styles = {
        container: { display: 'flex', height: '85vh', gap: '20px', padding: '20px', fontFamily: 'Segoe UI, sans-serif' },
        sidebar: { width: '300px', background: '#fff', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', overflowY: 'auto', padding: '15px' },
        // הוספתי סגנון לכותרת ה-Sidebar כדי ליישר את הכפתור
        sidebarHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' },
        editor: { flex: 1, background: '#fff', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', padding: '20px' },
        listItem: { padding: '12px', cursor: 'pointer', borderRadius: '8px', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px', transition: 'all 0.2s' },
        textArea: { flex: 1, width: '100%', padding: '15px', borderRadius: '8px', border: '1px solid #e0e0e0', fontSize: '16px', fontFamily: 'monospace', resize: 'none', lineHeight: '1.5', outline: 'none' },
        header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
        button: { padding: '10px 20px', borderRadius: '8px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '600' },
        saveBtn: { background: '#f9bb2b', color: '#07455c' },
        // סגנון לכפתור הסינכרון החדש
        syncBtn: { background: '#eaf2f8', color: '#1c7d95', border: 'none', borderRadius: '6px', padding: '6px 10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '13px', fontWeight: '600' },
        msg: { padding: '10px', borderRadius: '8px', marginBottom: '10px', textAlign: 'center', fontWeight: 'bold' }
    };

    const modeBarStyle = {
        display: 'flex',
        gap: '10px',
        padding: '12px 20px 0 20px',
        borderBottom: '1px solid #e2e8f0',
        paddingBottom: '12px',
    };
    const modeBtnStyle = (active) => ({
        padding: '9px 16px',
        borderRadius: '8px',
        border: active ? '1px solid #2563eb' : '1px solid #cbd5e1',
        background: active ? '#eff6ff' : '#ffffff',
        color: active ? '#1d4ed8' : '#475569',
        fontWeight: '700',
        fontSize: '14px',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
    });

    const quickBarStyle = {
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '14px',
        padding: '14px 20px',
        margin: '14px 20px 0 20px',
        borderRadius: '12px',
        background: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)',
        border: '1px solid #bfdbfe',
        direction: 'rtl',
    };

    const tagPillStyle = (isSelected) => ({
        padding: '7px 12px',
        borderRadius: '999px',
        border: isSelected ? '1px solid #0284c7' : '1px solid #cbd5e1',
        background: isSelected ? '#0284c7' : '#ffffff',
        color: isSelected ? '#ffffff' : '#334155',
        fontWeight: '600',
        fontSize: '12.5px',
        cursor: switchingActive ? 'wait' : 'pointer',
        transition: 'all 0.15s ease',
    });

    const visiblePrompts = prompts.filter((p) => p.name !== '_tts_saved_voices');

    return (
        <div>
            <div style={quickBarStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: '700', color: '#0f172a', fontSize: '14px' }}>
                        <Zap size={16} color="#2563eb" />
                        פרומפט פעיל לשיחות:
                    </span>
                    <select
                        value={activePrompt}
                        disabled={switchingActive}
                        onChange={(e) => handleSwitchActivePrompt(e.target.value, undefined)}
                        style={{
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: '1px solid #93c5fd',
                            background: '#ffffff',
                            color: '#0f172a',
                            fontWeight: '700',
                            fontSize: '14px',
                            minWidth: '220px',
                            cursor: 'pointer',
                        }}
                    >
                        {availablePrompts.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: '700', color: '#334155', fontSize: '13px' }}>
                        <Volume2 size={15} color="#0284c7" />
                        מצב תגיות קול:
                    </span>
                    {TAG_MODE_OPTIONS.map((opt) => (
                        <button
                            key={opt.id}
                            type="button"
                            disabled={switchingActive}
                            style={tagPillStyle(tagMode === opt.id)}
                            onClick={() => handleSwitchActivePrompt(undefined, opt.id)}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                <div style={{ fontSize: '12px', color: '#475569', fontWeight: '600' }}>
                    מנוע: <span style={{ color: '#0f172a' }}>{activeEngine}</span> · בפועל:{' '}
                    <span style={{ color: '#0284c7' }}>{effectiveTagMode}</span>
                </div>
            </div>

            {switchToast && (
                <div
                    style={{
                        margin: '10px 20px 0 20px',
                        padding: '9px 14px',
                        borderRadius: '8px',
                        direction: 'rtl',
                        fontWeight: '600',
                        fontSize: '13.5px',
                        background: switchToast.type === 'success' ? '#dcfce7' : '#fee2e2',
                        color: switchToast.type === 'success' ? '#166534' : '#991b1b',
                        border: switchToast.type === 'success' ? '1px solid #86efac' : '1px solid #fca5a5',
                    }}
                >
                    {switchToast.text}
                </div>
            )}

            <div style={modeBarStyle}>
                <button type="button" style={modeBtnStyle(mode === 'bundle')} onClick={() => setMode('bundle')}>
                    <Layers size={16} />
                    פרומפט ראשי + פרוצדורות (DB)
                </button>
                <button type="button" style={modeBtnStyle(mode === 'legacy')} onClick={() => setMode('legacy')}>
                    <FileText size={16} />
                    פרומפטים נוספים (טקסט)
                </button>
            </div>

            {mode === 'bundle' ? (
                <VoicePromptBundleEditor />
            ) : (
        <div style={styles.container}>
            {/* Sidebar List */}
            <div style={styles.sidebar}>
                <div style={styles.sidebarHeader}>
                    <h3 style={{margin: 0, color: '#07455c'}}>System Prompts</h3>
                    
                    {/* כפתור הסנכרון החדש */}
                    <button 
                        style={{...styles.syncBtn, opacity: syncing ? 0.7 : 1}} 
                        onClick={handleSync}
                        disabled={syncing}
                        title="Sync Prompts from Source"
                    >
                        <RefreshCw size={14} className={syncing ? 'spin' : ''} />
                        Sync
                    </button>
                </div>

                {loading ? <p>Loading...</p> : visiblePrompts.map(p => {
                    const isActivePrompt = activePrompt === p.name;
                    return (
                    <div 
                        key={p.id} 
                        style={{
                            ...styles.listItem, 
                            justifyContent: 'space-between',
                            background: selectedPrompt?.id === p.id ? '#eaf2f8' : 'transparent',
                            border: selectedPrompt?.id === p.id ? '1px solid #1c7d95' : '1px solid transparent'
                        }}
                        onClick={() => handleSelectPrompt(p)}
                    >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                            <FileText size={18} color="#1c7d95" />
                            <span style={{fontWeight: '500', color: '#333', overflow: 'hidden', textOverflow: 'ellipsis'}}>{p.name}</span>
                        </span>
                        {isActivePrompt && (
                            <span style={{
                                fontSize: '11px',
                                fontWeight: '700',
                                padding: '2px 7px',
                                borderRadius: '999px',
                                background: '#dcfce7',
                                color: '#166534',
                                border: '1px solid #86efac',
                                flexShrink: 0,
                            }}>
                                פעיל
                            </span>
                        )}
                    </div>
                    );
                })}
            </div>

            {/* Editor Area */}
            <div style={styles.editor}>
                {selectedPrompt ? (
                    <>
                        <div style={styles.header}>
                            <div>
                                <h2 style={{margin: 0, color: '#07455c'}}>{selectedPrompt.name}</h2>
                                <small style={{color: '#888'}}>Last updated: {new Date(selectedPrompt.updated_at).toLocaleString()}</small>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <button
                                    type="button"
                                    disabled={switchingActive || activePrompt === selectedPrompt.name}
                                    onClick={() => handleSwitchActivePrompt(selectedPrompt.name, undefined)}
                                    style={{
                                        ...styles.button,
                                        background: activePrompt === selectedPrompt.name ? '#dcfce7' : '#e0f2fe',
                                        color: activePrompt === selectedPrompt.name ? '#166534' : '#0369a1',
                                        border: activePrompt === selectedPrompt.name ? '1px solid #86efac' : '1px solid #7dd3fc',
                                        opacity: switchingActive ? 0.7 : 1,
                                    }}
                                >
                                    <CheckCircle2 size={18} />
                                    {activePrompt === selectedPrompt.name ? 'פעיל כעת ✓' : 'הפעל פרומפט זה'}
                                </button>
                                <button 
                                    style={{...styles.button, ...styles.saveBtn, opacity: saving ? 0.7 : 1}} 
                                    onClick={handleSave}
                                    disabled={saving}
                                >
                                    {saving ? <RefreshCw className="spin" size={18}/> : <Save size={18}/>}
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </div>

                        {message && (
                            <div style={{
                                ...styles.msg, 
                                background: message.type === 'success' ? '#d4edda' : '#f8d7da',
                                color: message.type === 'success' ? '#155724' : '#721c24'
                            }}>
                                {message.text}
                            </div>
                        )}

                        <textarea 
                            style={styles.textArea}
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            spellCheck="false"
                        />
                    </>
                ) : (
                    <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#999'}}>
                        Select a prompt from the list to edit
                    </div>
                )}
            </div>
            <style>{`.spin { animation: spin 1s linear infinite; } @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        </div>
            )}
        </div>
    );
};

export default SystemPrompts;