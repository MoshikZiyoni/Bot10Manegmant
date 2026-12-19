import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Activity, Users, ShieldAlert, LayoutDashboard, Mic, Cpu, Volume2, Sliders, Sparkles, MessageSquare, Bell, Mail, Settings } from 'lucide-react';
import LiveCallMonitor from './LiveCallMonitor';
import UserCreditManager from './AdminUserList'; // Pending creation
import SystemControlPanel from './AdminSystemPanel'; // Pending creation
import UsageReport from './UsageReport';
import SystemPrompts from './PromptEditor';
import VoiceSelector from './VoiceSelector';
import LLMModelManager from './LLMModelManager';
import TTSModelManager from './TTSModelManager';
import PipelineManager from './PipelineManager';
import CallAnalysisManager from './CallAnalysisManager';
import VoiceEngineSwitcher from './VoiceEngineSwitcher';
import WhatsAppAdminPanel from './WhatsAppAdminPanel';
import KeywordAlertsModal from './KeywordAlertsModal';
import EmailSettingsManager from './EmailSettingsManager';
import BotRuntimeSettingsManager from './BotRuntimeSettingsManager';

const AdminDashboard = () => {
    const [activeTab, setActiveTab] = useState('live');
    const [showKeywordModal, setShowKeywordModal] = useState(false);
    const [keywordAlertCount, setKeywordAlertCount] = useState(0);
    const [keywordAlertsEnabled, setKeywordAlertsEnabled] = useState(true);
    const baseURL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

    useEffect(() => {
        const apiKey = process.env.REACT_APP_BACKEND_API_KEY;
        const headers = apiKey ? { 'X-API-Key': apiKey } : {};
        axios
            .get(`${baseURL}/api/keyword-alerts/settings/`, { headers })
            .then((res) => {
                const data = res.data || {};
                setKeywordAlertCount(Array.isArray(data.keywords) ? data.keywords.length : 0);
                setKeywordAlertsEnabled(Boolean(data.is_enabled));
            })
            .catch(() => null);
    }, [baseURL]);

    const styles = {
        container: {
            padding: '2rem',
            maxWidth: '1200px',
            margin: '0 auto',
            fontFamily: "'Inter', sans-serif",
        },
        header: {
            marginBottom: '2rem',
            borderBottom: '1px solid #e5e7eb',
            paddingBottom: '1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
        },
        keywordAlertBtn: {
            backgroundColor: '#2563eb',
            color: '#ffffff',
            border: 'none',
            borderRadius: '12px',
            padding: '10px 18px',
            fontWeight: '700',
            fontSize: '0.92rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            direction: 'rtl',
            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.22)',
        },
        title: {
            fontSize: '1.875rem',
            fontWeight: 'bold',
            color: '#111827',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
        },
        tabs: {
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.5rem 1rem',
            marginBottom: '2rem',
            borderBottom: '1px solid #e5e7eb',
        },
        tab: (isActive) => ({
            padding: '12px 24px',
            cursor: 'pointer',
            borderBottom: isActive ? '2px solid #2563eb' : '2px solid transparent',
            color: isActive ? '#2563eb' : '#6b7280',
            fontWeight: isActive ? '600' : '500',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.2s',
            marginBottom: '-1px',
        }),
        content: {
            backgroundColor: '#fff',
            borderRadius: '12px',
            minHeight: '400px',
            // boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', // Optional
        }
    };

    const renderContent = () => {
        switch (activeTab) {
            case 'live':
                return <LiveCallMonitor />;
            case 'users':
                return <UserCreditManager />;
            case 'system':
                return <SystemControlPanel />;
            case 'usage':
                return <UsageReport />;
            case 'system_prompt':
                return <SystemPrompts />;
            case 'voice':
                return <VoiceSelector />;
            case 'llm':
                return <LLMModelManager />;
            case 'tts':
                return <TTSModelManager />;
            case 'pipeline':
                return <PipelineManager onNavigateTab={setActiveTab} />;
            case 'analysis':
                return <CallAnalysisManager />;
            case 'whatsapp':
                return <WhatsAppAdminPanel />;
            case 'email_settings':
                return <EmailSettingsManager />;
            case 'bot_settings':
                return <BotRuntimeSettingsManager />;
            default:
                return <LiveCallMonitor />;
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <div>
                    <h1 style={styles.title}>
                        <LayoutDashboard size={32} color="#4f46e5" />
                        Admin Control Center
                    </h1>
                    <p style={{ color: '#6b7280', marginTop: '8px', marginBottom: 0 }}>
                        Monitor active calls, manage user credits, and control system status.
                    </p>
                </div>
                <button
                    type="button"
                    style={styles.keywordAlertBtn}
                    onClick={() => setShowKeywordModal(true)}
                >
                    <Bell size={18} />
                    <span>התראות מילים במייל</span>
                    {keywordAlertCount > 0 && (
                        <span
                            style={{
                                backgroundColor: keywordAlertsEnabled ? '#10b981' : '#64748b',
                                color: '#ffffff',
                                borderRadius: '999px',
                                padding: '2px 8px',
                                fontSize: '0.75rem',
                                fontWeight: '800',
                            }}
                        >
                            {keywordAlertCount}
                        </span>
                    )}
                </button>
            </div>

            <VoiceEngineSwitcher onNavigateTab={setActiveTab} />

            <div style={styles.tabs}>
                <button
                    style={styles.tab(activeTab === 'live')}
                    onClick={() => setActiveTab('live')}
                >
                    <Activity size={18} />
                    Live Monitor
                </button>
                <button
                    style={styles.tab(activeTab === 'users')}
                    onClick={() => setActiveTab('users')}
                >
                    <Users size={18} />
                    User Manager
                </button>
                <button
                    style={styles.tab(activeTab === 'system')}
                    onClick={() => setActiveTab('system')}
                >
                    <ShieldAlert size={18} />
                    System Health
                </button>
                <button
                    style={styles.tab(activeTab === 'usage')}
                    onClick={() => setActiveTab('usage')}
                >
                    Usage Report
                </button>
                <button
                    style={styles.tab(activeTab === 'system_prompt')}
                    onClick={() => setActiveTab('system_prompt')}
                >
                    System Prompt
                </button>
                <button
                    style={styles.tab(activeTab === 'voice')}
                    onClick={() => setActiveTab('voice')}
                >
                    <Mic size={18} />
                    Voice
                </button>
                <button
                    style={styles.tab(activeTab === 'llm')}
                    onClick={() => setActiveTab('llm')}
                >
                    <Cpu size={18} />
                    AI Models
                </button>
                <button
                    style={styles.tab(activeTab === 'tts')}
                    onClick={() => setActiveTab('tts')}
                >
                    <Volume2 size={18} />
                    TTS Engine
                </button>
                <button
                    style={styles.tab(activeTab === 'pipeline')}
                    onClick={() => setActiveTab('pipeline')}
                >
                    <Sliders size={18} />
                    Pipeline & STT
                </button>
                <button
                    style={styles.tab(activeTab === 'analysis')}
                    onClick={() => setActiveTab('analysis')}
                >
                    <Sparkles size={18} />
                    Call Intelligence
                </button>
                <button
                    style={styles.tab(activeTab === 'whatsapp')}
                    onClick={() => setActiveTab('whatsapp')}
                >
                    <MessageSquare size={18} />
                    WhatsApp Bot
                </button>
                <button
                    style={styles.tab(activeTab === 'email_settings')}
                    onClick={() => setActiveTab('email_settings')}
                >
                    <Mail size={18} />
                    מיילים וניתוב
                </button>
                <button
                    style={styles.tab(activeTab === 'bot_settings')}
                    onClick={() => setActiveTab('bot_settings')}
                >
                    <Settings size={18} />
                    הגדרות בוט
                </button>
            </div>

            <div style={styles.content}>
                {renderContent()}
            </div>

            <KeywordAlertsModal
                isOpen={showKeywordModal}
                onClose={() => setShowKeywordModal(false)}
                onSaved={(data) => {
                    setKeywordAlertCount(Array.isArray(data?.keywords) ? data.keywords.length : 0);
                    setKeywordAlertsEnabled(Boolean(data?.is_enabled));
                }}
            />
        </div>
    );
};

export default AdminDashboard;
