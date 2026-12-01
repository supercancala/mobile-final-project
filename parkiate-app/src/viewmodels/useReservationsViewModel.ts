import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EncryptedAuditSnapshot, Reservation, ScreenState } from '../models';
import { ParkingRepository } from '../repositories/ParkingRepository';
import { SyncService } from '../services/SyncService';

export type ReservationViewMode = 'ACTIVE' | 'HISTORY';

export function useReservationsViewModel() {
  const [state, setState] = useState<ScreenState<Reservation[]>>({
    status: 'LOADING',
    data: [],
    pendingSyncCount: 0,
  });
  const [viewMode, setViewMode] = useState<ReservationViewMode>('ACTIVE');
  const [isOffline, setIsOffline] = useState<boolean>(SyncService.getForceOffline());
  const [forceOffline, setForceOffline] = useState<boolean>(SyncService.getForceOffline());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const isMountedRef = useRef(true);
  const activeAbortRef = useRef<AbortController | null>(null);

  const loadReservations = useCallback(async (isPullRefresh = false) => {
    activeAbortRef.current?.abort();
    const controller = new AbortController();
    activeAbortRef.current = controller;

    if (isPullRefresh) {
      setIsRefreshing(true);
    } else {
      setState((prev) => ({
        ...prev,
        status: prev.data.length > 0 ? prev.status : 'LOADING',
        error: undefined,
      }));
    }

    try {
      const [{ reservations, pendingSyncCount }, online] = await Promise.all([
        ParkingRepository.getReservations(controller.signal),
        SyncService.isOnline(),
      ]);

      if (!isMountedRef.current || controller.signal.aborted) return;

      setIsOffline(!online);
      setForceOffline(SyncService.getForceOffline());
      setState({
        status: online ? 'SUCCESS' : 'OFFLINE',
        data: reservations,
        error: undefined,
        pendingSyncCount,
      });
    } catch {
      if (!isMountedRef.current || controller.signal.aborted) return;
      setState((prev) => ({
        ...prev,
        status: 'ERROR',
        error: 'Unable to load reservations.',
      }));
    } finally {
      if (isMountedRef.current) {
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void loadReservations(false);

    const unsubConn = SyncService.subscribeConnectivity(
      ({ isOnline, forceOffline: simulatedOffline }) => {
        if (!isMountedRef.current) return;
        setIsOffline(!isOnline);
        setForceOffline(simulatedOffline);
        setState((prev) => {
          if (prev.status === 'LOADING') return prev;
          return {
            ...prev,
            status: isOnline ? 'SUCCESS' : 'OFFLINE',
          };
        });
      }
    );

    const unsubData = ParkingRepository.subscribeDataChanged(() => {
      if (!isMountedRef.current) return;
      void loadReservations(false);
    });

    return () => {
      isMountedRef.current = false;
      activeAbortRef.current?.abort();
      unsubConn();
      unsubData();
    };
  }, [loadReservations]);

  const reservations = useMemo(() => {
    if (viewMode === 'ACTIVE') {
      return state.data.filter((item) => item.status === 'ACTIVE');
    }
    return state.data.filter(
      (item) => item.status === 'CANCELLED' || item.status === 'PAST'
    );
  }, [state.data, viewMode]);

  const toggleViewMode = useCallback(() => {
    setViewMode((prev) => (prev === 'ACTIVE' ? 'HISTORY' : 'ACTIVE'));
  }, []);

  const toggleSimulateOffline = useCallback(() => {
    const next = !SyncService.getForceOffline();
    SyncService.setForceOffline(next);
    setForceOffline(next);
  }, []);

  const triggerManualSync = useCallback(async () => {
    setIsSyncing(true);
    try {
      await ParkingRepository.triggerManualSync();
      await loadReservations(false);
    } finally {
      if (isMountedRef.current) {
        setIsSyncing(false);
      }
    }
  }, [loadReservations]);

  const cancelReservation = useCallback(
    async (id: string) => {
      await ParkingRepository.cancelReservation(id);
      await loadReservations(false);
    },
    [loadReservations]
  );

  const getEncryptedAuditSnapshot =
    useCallback(async (): Promise<EncryptedAuditSnapshot> => {
      return ParkingRepository.getEncryptedAuditSnapshot();
    }, []);

  const refetch = useCallback(async () => {
    await loadReservations(true);
  }, [loadReservations]);

  return {
    state,
    reservations,
    allReservations: state.data,
    viewMode,
    setViewMode,
    toggleViewMode,
    pendingSyncCount: state.pendingSyncCount,
    isOffline,
    forceOffline,
    toggleSimulateOffline,
    triggerManualSync,
    cancelReservation,
    getEncryptedAuditSnapshot,
    refetch,
    isRefreshing,
    isSyncing,
  };
}
