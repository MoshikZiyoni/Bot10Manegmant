import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { whatsappApi } from '../components/APIcalls';

const WhatsAppContext = createContext({
  whatsappEnabled: true,
  whatsappBotEnabled: true,
  whatsappLoading: true,
  setWhatsappEnabled: () => {},
  setWhatsappBotEnabled: () => {},
  refreshWhatsAppStatus: async () => {},
});

export const WhatsAppProvider = ({ children }) => {
  const { isAuthenticated, isLoading: authLoading } = useAuth0();
  const [whatsappEnabled, setWhatsappEnabled] = useState(true);
  const [whatsappBotEnabled, setWhatsappBotEnabled] = useState(true);
  const [whatsappLoading, setWhatsappLoading] = useState(true);

  const refreshWhatsAppStatus = useCallback(async () => {
    try {
      const data = await whatsappApi.getSettings();
      setWhatsappEnabled(Boolean(data?.is_feature_enabled ?? true));
      setWhatsappBotEnabled(Boolean(data?.bot_enabled ?? true));
    } catch (error) {
      console.error('Failed to fetch WhatsApp settings:', error);
    } finally {
      setWhatsappLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated) {
      refreshWhatsAppStatus();
    } else {
      setWhatsappEnabled(false);
      setWhatsappLoading(false);
    }
  }, [authLoading, isAuthenticated, refreshWhatsAppStatus]);

  return (
    <WhatsAppContext.Provider
      value={{
        whatsappEnabled,
        whatsappBotEnabled,
        whatsappLoading,
        setWhatsappEnabled,
        setWhatsappBotEnabled,
        refreshWhatsAppStatus,
      }}
    >
      {children}
    </WhatsAppContext.Provider>
  );
};

export const useWhatsAppFeature = () => useContext(WhatsAppContext);
