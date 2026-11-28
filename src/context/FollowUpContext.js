import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { followUpApi } from '../components/APIcalls';

const FollowUpContext = createContext({
  followUpEnabled: false,
  followUpLoading: true,
  setFollowUpEnabled: () => {},
  refreshFollowUpStatus: async () => {},
});

export const FollowUpProvider = ({ children }) => {
  const { isAuthenticated, isLoading: authLoading } = useAuth0();
  const [followUpEnabled, setFollowUpEnabled] = useState(false);
  const [followUpLoading, setFollowUpLoading] = useState(true);

  const refreshFollowUpStatus = useCallback(async () => {
    try {
      const data = await followUpApi.getSettings();
      setFollowUpEnabled(Boolean(data?.is_feature_enabled));
    } catch (error) {
      console.error('Failed to fetch Follow-Up feature status:', error);
      setFollowUpEnabled(false);
    } finally {
      setFollowUpLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated) {
      refreshFollowUpStatus();
    } else {
      setFollowUpEnabled(false);
      setFollowUpLoading(false);
    }
  }, [authLoading, isAuthenticated, refreshFollowUpStatus]);

  return (
    <FollowUpContext.Provider
      value={{
        followUpEnabled,
        followUpLoading,
        setFollowUpEnabled,
        refreshFollowUpStatus,
      }}
    >
      {children}
    </FollowUpContext.Provider>
  );
};

export const useFollowUpFeature = () => useContext(FollowUpContext);
