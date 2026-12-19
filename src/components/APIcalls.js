import axios from 'axios';

// Create axios instance
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': process.env.REACT_APP_BACKEND_API_KEY,
  },
});





export const callsApi = {
  // Get paginated calls with optional filters
  getCalls: async (page = 1, filters = {}) => {
    const params = new URLSearchParams({ page });

    // Add filters to query params
    if (filters.direction) params.append('direction', filters.direction);
    if (filters.status) params.append('status', filters.status);
    if (filters.search) params.append('search', filters.search);
    if (filters.has_offer) params.append('has_offer', filters.has_offer);
    if (filters.is_favorite) params.append('is_favorite', filters.is_favorite);
    if (filters.min_score !== undefined && filters.min_score !== '') params.append('min_score', filters.min_score);
    if (filters.max_score !== undefined && filters.max_score !== '') params.append('max_score', filters.max_score);


    const response = await api.get(`/api/calls/?${params.toString()}`);
    return response.data;
  },

  // Get single call details
  // getCallDetails: async (callId) => {
  //   const response = await api.get(`/api/calls/${callId}/`);
  //   return response.data;
  // },

  // Toggle or set favorite status on a call
  toggleFavorite: async (callId, isFavorite) => {
    const body = typeof isFavorite === 'boolean' ? { is_favorite: isFavorite } : {};
    const response = await api.post(`/api/calls/${callId}/favorite/`, body);
    return response.data;
  },

  // Get call statistics
  getCallStats: async () => {
    const response = await api.get('/api/calls/stats/');
    return response.data;
  },

  // Initiate an outbound call
  initiateCall: async (phoneNumber, callerId) => {
    const response = await api.post('/api/calls/outbound/', {
      phone_number: phoneNumber,
      caller_id: callerId
    });
    return response.data;
  },

  // --- ADMIN TOOLS (MOCK) ---
  getActiveCalls: async () => {
    const response = await api.get('/api/admin/active-calls/');
    return response.data;
  },

  terminateCall: async (callId) => {
    console.log(`Terminating call ${callId}...`);
    // Using POST for action
    const response = await api.post(`/api/admin/calls/${callId}/terminate/`);
    return response.data;
  },

  terminateMultipleCalls: async (callIds) => {
    console.log(`Terminating ${callIds.length} calls:`, callIds);
    // Execute all termination requests concurrently
    const promises = callIds.map(id => api.post(`/api/admin/calls/${id}/terminate/`));
    const results = await Promise.allSettled(promises);
    return results;
  },

  getAllUsers: async () => {
    try {
      const response = await api.get('/api/admin/users/');
      return response.data;
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  },

  updateUserQuota: async (userId, payload) => {
    const body = typeof payload === 'object' && payload !== null
      ? payload
      : { quota_minutes: payload };
    const response = await api.post(`/api/admin/users/${userId}/quota/`, body);
    return response.data;
  },

  getSystemStatus: async () => {
    const response = await api.get('/api/admin/system/status/');
    return response.data;
  },

  toggleSystemStatus: async (newStatus) => {
    const response = await api.post('/api/admin/system/toggle/', {
      status: newStatus
    });
    return response.data;
  },

  toggleFollowUpFeature: async (isFeatureEnabled) => {
    const response = await api.post('/api/admin/followups/toggle-feature/', {
      is_feature_enabled: isFeatureEnabled
    });
    return response.data;
  },

  getVoiceSetting: async () => {
    const response = await api.get('/api/admin/voice-setting/');
    return response.data;
  },

  updateVoiceSetting: async (voiceId) => {
    const response = await api.post('/api/admin/voice-setting/update/', {
      voice_id: voiceId
    });
    return response.data;
  },

  getVoiceEngineSetting: async () => {
    const response = await api.get('/api/admin/voice-engine/');
    return response.data;
  },

  updateVoiceEngineSetting: async (payload) => {
    const response = await api.post('/api/admin/voice-engine/update/', payload);
    return response.data;
  },

  searchGeminiLiveVoices: async (params = {}) => {
    const qs = new URLSearchParams();
    if (params.q) qs.append('q', params.q);
    if (params.gender) qs.append('gender', params.gender);
    if (params.type) qs.append('type', params.type);
    if (params.language) qs.append('language', params.language);
    if (params.persona) qs.append('persona', params.persona);
    if (params.context) qs.append('context', params.context);
    if (typeof params.offset === 'number') qs.append('offset', String(params.offset));
    if (params.limit) qs.append('limit', String(params.limit));
    const response = await api.get(`/api/admin/voice-engine/search-voices/?${qs.toString()}`);
    return response.data;
  },

  testGeminiLiveVoice: async (payload) => {
    const response = await api.post('/api/admin/voice-engine/test-voice/', payload, {
      timeout: 30000,
    });
    return response.data;
  },

  getLLMSetting: async () => {
    const response = await api.get('/api/admin/llm-setting/');
    return response.data;
  },

  updateLLMSetting: async (payload) => {
    const response = await api.post('/api/admin/llm-setting/update/', payload);
    return response.data;
  },

  testLLMSetting: async (payload) => {
    const response = await api.post('/api/admin/llm-setting/test/', payload);
    return response.data;
  },

  getOpenRouterEndpoints: async (model) => {
    const params = new URLSearchParams({ model: model || '' });
    const response = await api.get(`/api/admin/llm-setting/openrouter-endpoints/?${params.toString()}`);
    return response.data;
  },

  getTTSSetting: async () => {
    const response = await api.get('/api/admin/tts-setting/');
    return response.data;
  },

  updateTTSSetting: async (payload) => {
    const response = await api.post('/api/admin/tts-setting/update/', payload);
    return response.data;
  },

  testTTSSetting: async (payload) => {
    const response = await api.post('/api/admin/tts-setting/test/', payload);
    return response.data;
  },

  manageTTSVoices: async (payload) => {
    const response = await api.post('/api/admin/tts-setting/voices/', payload);
    return response.data;
  },

  cloneGeminiVoice: async (formData) => {
    const response = await api.post('/api/admin/tts-setting/gemini-clone/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    });
    return response.data;
  },

  getPromptBundle: async () => {
    const response = await api.get('/api/admin/prompt-bundle/');
    return response.data;
  },

  updatePromptBundle: async (payload) => {
    const response = await api.post('/api/admin/prompt-bundle/update/', payload);
    return response.data;
  },

  getActivePromptSetting: async () => {
    const response = await api.get('/api/admin/active-prompt/');
    return response.data;
  },

  updateActivePromptSetting: async (payload) => {
    const response = await api.post('/api/admin/active-prompt/update/', payload);
    return response.data;
  },

  getPipelineSetting: async (profile = 'global') => {
    const params = new URLSearchParams({ profile: profile || 'global' });
    const response = await api.get(`/api/admin/pipeline-setting/?${params.toString()}`);
    return response.data;
  },

  updatePipelineSetting: async (payload) => {
    const response = await api.post('/api/admin/pipeline-setting/update/', payload);
    return response.data;
  },

  testSTTSetting: async (payload) => {
    const response = await api.post('/api/admin/pipeline-setting/test-stt/', payload);
    return response.data;
  },

  getAnalysisSetting: async () => {
    const response = await api.get('/api/admin/analysis-setting/');
    return response.data;
  },

  updateAnalysisSetting: async (payload) => {
    const response = await api.post('/api/admin/analysis-setting/update/', payload);
    return response.data;
  },

  testAnalysisSetting: async (payload) => {
    const response = await api.post('/api/admin/analysis-setting/test/', payload, {
      timeout: 130000,
    });
    return response.data;
  },

  analyzeCall: async (callId, mode = 'both') => {
    const response = await api.post(`/api/calls/${callId}/analyze/`, { mode }, {
      timeout: 130000,
    });
    return response.data;
  },

  runProviderBenchmark: async (arg1, arg2 = 3) => {
    const opts = typeof arg1 === 'object' && arg1 !== null
      ? arg1
      : { provider: 'openrouter', model: arg1 || '', providers: [], runs: arg2 };
    const params = new URLSearchParams({
      runs: String(opts.runs || 3),
      format: 'text',
      provider: opts.provider || 'openrouter',
    });
    if (opts.model) params.append('model', opts.model);
    if (opts.provider === 'openrouter' && Array.isArray(opts.providers) && opts.providers.length > 0) {
      params.append('providers', opts.providers.join(','));
    }
    const response = await api.get(`/api/benchmark-providers/?${params.toString()}`, {
      timeout: 90000,
    });
    return response.data;
  },

  getOpenRouterAutoSelectStatus: async () => {
    const response = await api.get('/api/admin/openrouter-auto-select/status/');
    return response.data;
  },

  toggleOpenRouterAutoSelect: async (enabled) => {
    const response = await api.post('/api/admin/openrouter-auto-select/toggle/', { enabled });
    return response.data;
  },

  runOpenRouterAutoSelect: async ({ dryRun = false, force = false } = {}) => {
    const params = new URLSearchParams();
    if (dryRun) params.append('dry_run', '1');
    if (force) params.append('force', '1');
    const qs = params.toString();
    const response = await api.post(
      `/api/admin/openrouter-auto-select/run/${qs ? `?${qs}` : ''}`,
      {},
      { timeout: 90000 }
    );
    return response.data;
  },

  getEmailNotificationSettings: async () => {
    const response = await api.get('/api/admin/email-settings/');
    return response.data;
  },

  updateEmailNotificationSettings: async (payload) => {
    const response = await api.post('/api/admin/email-settings/update/', payload);
    return response.data;
  },

  testEmailNotificationSettings: async (payload) => {
    const response = await api.post('/api/admin/email-settings/test/', payload);
    return response.data;
  },

  getBotRuntimeSettings: async () => {
    const response = await api.get('/api/admin/bot-settings/');
    return response.data;
  },

  updateBotRuntimeSettings: async (payload) => {
    const response = await api.post('/api/admin/bot-settings/update/', payload);
    return response.data;
  }
};

export const followUpApi = {
  getSettings: async () => {
    const response = await api.get('/api/followups/settings/');
    return response.data;
  },

  updateSettings: async (settings) => {
    const response = await api.patch('/api/followups/settings/', settings);
    return response.data;
  },

  getFollowUps: async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.status) params.append('status', filters.status);
    if (typeof filters.is_active !== 'undefined') params.append('is_active', filters.is_active);

    const response = await api.get(`/api/followups/?${params.toString()}`);
    return response.data;
  },

  stopFollowUp: async (id) => {
    const response = await api.patch(`/api/followups/${encodeURIComponent(id)}/`, { is_active: false });
    return response.data;
  },

  deleteFollowUp: async (id) => {
    const response = await api.delete(`/api/followups/${encodeURIComponent(id)}/`);
    return response.data;
  },

  updateLead: async (id, data) => {
    const response = await api.patch(`/api/followups/${encodeURIComponent(id)}/`, data);
    return response.data;
  },

  addFollowUp: async (data) => {
    const response = await api.post('/api/followups/', data);
    return response.data;
  },

  checkLeadStatus: async (phoneNumber) => {
    const response = await api.get(`/api/followups/check-lead/?phone_number=${encodeURIComponent(phoneNumber)}`);
    return response.data;
  }
};

export const whatsappApi = {
  getSettings: async () => {
    const response = await api.get('/api/whatsapp/settings/');
    return response.data;
  },
  updateSettings: async (payload) => {
    const response = await api.post('/api/whatsapp/settings/update/', payload);
    return response.data;
  },
  getConversations: async (search = '', filter = '') => {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (filter) params.append('filter', filter);
    const response = await api.get(`/api/whatsapp/conversations/?${params.toString()}`);
    return response.data;
  },
  getMessages: async (convId) => {
    const response = await api.get(`/api/whatsapp/conversations/${convId}/messages/`);
    return response.data;
  },
  reply: async (convId, text) => {
    const response = await api.post(`/api/whatsapp/conversations/${convId}/reply/`, { text });
    return response.data;
  },
  toggleAi: async (convId, aiPaused) => {
    const response = await api.post(`/api/whatsapp/conversations/${convId}/toggle-ai/`, { ai_paused: aiPaused });
    return response.data;
  },
  resetConversation: async (convId) => {
    const response = await api.post(`/api/whatsapp/conversations/${convId}/reset/`);
    return response.data;
  },
  getMediaUrl: (msg) => {
    if (msg?.media_r2_url) return msg.media_r2_url;
    if (msg?.media_proxy_url) {
      const base = (process.env.REACT_APP_API_URL || '').replace(/\/$/, '');
      return `${base}${msg.media_proxy_url}`;
    }
    return '';
  },
  backupMedia: async (msgId) => {
    const response = await api.post(`/api/whatsapp/messages/${msgId}/backup-media/`);
    return response.data;
  },
};

export default api;