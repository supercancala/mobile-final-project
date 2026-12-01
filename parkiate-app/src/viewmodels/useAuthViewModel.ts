import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthUser, ScreenState } from '../models';
import { AuthRepository } from '../repositories/AuthRepository';
import { ParkingRepository } from '../repositories/ParkingRepository';
import { SyncService } from '../services/SyncService';

export interface AuthSessionData {
  isAuthenticated: boolean;
  user: AuthUser | null;
}

export function useAuthViewModel() {
  const [authState, setAuthState] = useState<ScreenState<AuthSessionData>>({
    status: 'LOADING',
    data: { isAuthenticated: false, user: null },
    pendingSyncCount: 0,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isMountedRef = useRef(true);
  const activeAbortRef = useRef<AbortController | null>(null);

  const bootstrapSession = useCallback(async () => {
    activeAbortRef.current?.abort();
    const controller = new AbortController();
    activeAbortRef.current = controller;

    try {
      const [hasSession, user, online, pendingSyncCount] = await Promise.all([
        AuthRepository.hasValidOfflineSession(),
        AuthRepository.getCurrentUser(),
        SyncService.isOnline(),
        ParkingRepository.getPendingSyncCount(),
      ]);

      if (!isMountedRef.current || controller.signal.aborted) return;

      setAuthState({
        status: online ? 'SUCCESS' : 'OFFLINE',
        data: {
          isAuthenticated: hasSession,
          user: hasSession ? user : null,
        },
        pendingSyncCount,
      });
    } catch {
      if (!isMountedRef.current || controller.signal.aborted) return;
      setAuthState({
        status: 'ERROR',
        data: { isAuthenticated: false, user: null },
        error: 'Unable to verify local session.',
        pendingSyncCount: 0,
      });
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void bootstrapSession();

    const unsubAuth = AuthRepository.subscribeAuthSession((authenticated) => {
      if (!isMountedRef.current) return;
      if (!authenticated) {
        setAuthState((prev) => ({
          ...prev,
          status: 'SUCCESS',
          data: { isAuthenticated: false, user: null },
          error: undefined,
          pendingSyncCount: 0,
        }));
      } else {
        void bootstrapSession();
      }
    });

    const unsubConn = SyncService.subscribeConnectivity(({ isOnline }) => {
      if (!isMountedRef.current) return;
      setAuthState((prev) => {
        if (prev.status === 'LOADING') return prev;
        return {
          ...prev,
          status: isOnline ? 'SUCCESS' : 'OFFLINE',
        };
      });
    });

    const unsubData = ParkingRepository.subscribeDataChanged(() => {
      void ParkingRepository.getPendingSyncCount().then((pendingSyncCount) => {
        if (!isMountedRef.current) return;
        setAuthState((prev) => ({ ...prev, pendingSyncCount }));
      });
    });

    return () => {
      isMountedRef.current = false;
      activeAbortRef.current?.abort();
      unsubAuth();
      unsubConn();
      unsubData();
    };
  }, [bootstrapSession]);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    activeAbortRef.current?.abort();
    const controller = new AbortController();
    activeAbortRef.current = controller;
    setIsSubmitting(true);

    try {
      const result = await AuthRepository.login(
        { email, password },
        controller.signal
      );

      if (!isMountedRef.current || controller.signal.aborted) return false;

      if (!result.ok) {
        setAuthState((prev) => ({
          ...prev,
          status: result.isOffline ? 'OFFLINE' : 'ERROR',
          error: result.error,
        }));
        return false;
      }

      const pendingSyncCount = await ParkingRepository.getPendingSyncCount();
      if (!isMountedRef.current) return true;

      setAuthState({
        status: 'SUCCESS',
        data: { isAuthenticated: true, user: result.user },
        error: undefined,
        pendingSyncCount,
      });
      return true;
    } finally {
      if (isMountedRef.current) {
        setIsSubmitting(false);
      }
    }
  }, []);

  const signup = useCallback(
    async (
      name: string,
      email: string,
      password: string,
      termsAccepted: boolean
    ): Promise<boolean> => {
      activeAbortRef.current?.abort();
      const controller = new AbortController();
      activeAbortRef.current = controller;
      setIsSubmitting(true);

      try {
        const result = await AuthRepository.signup(
          { name, email, password, termsAccepted },
          controller.signal
        );

        if (!isMountedRef.current || controller.signal.aborted) return false;

        if (!result.ok) {
          setAuthState((prev) => ({
            ...prev,
            status: result.isOffline ? 'OFFLINE' : 'ERROR',
            error: result.error,
          }));
          return false;
        }

        const pendingSyncCount = await ParkingRepository.getPendingSyncCount();
        if (!isMountedRef.current) return true;

        setAuthState({
          status: 'SUCCESS',
          data: { isAuthenticated: true, user: result.user },
          error: undefined,
          pendingSyncCount,
        });
        return true;
      } finally {
        if (isMountedRef.current) {
          setIsSubmitting(false);
        }
      }
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    activeAbortRef.current?.abort();
    setIsSubmitting(true);
    try {
      await AuthRepository.logout();
      if (!isMountedRef.current) return;
      setAuthState({
        status: 'SUCCESS',
        data: { isAuthenticated: false, user: null },
        error: undefined,
        pendingSyncCount: 0,
      });
    } finally {
      if (isMountedRef.current) {
        setIsSubmitting(false);
      }
    }
  }, []);

  const clearError = useCallback(() => {
    setAuthState((prev) => ({ ...prev, error: undefined }));
  }, []);

  return {
    authState,
    isSubmitting,
    login,
    signup,
    logout,
    clearError,
  };
}
