import { useCallback, useEffect, useRef, useState } from 'react';
import { Reservation, ScreenState } from '../models';
import { ParkingRepository } from '../repositories/ParkingRepository';
import { SyncService } from '../services/SyncService';

export function usePassViewModel(reservationId: string | null) {
  const [state, setState] = useState<ScreenState<Reservation | null>>({
    status: 'LOADING',
    data: null,
    pendingSyncCount: 0,
  });
  const [isOffline, setIsOffline] = useState(false);

  const isMountedRef = useRef(true);
  const activeAbortRef = useRef<AbortController | null>(null);

  const loadPass = useCallback(async () => {
    if (!reservationId) {
      setState({
        status: 'ERROR',
        data: null,
        error: 'Invalid reservation pass identifier.',
        pendingSyncCount: 0,
      });
      return;
    }

    activeAbortRef.current?.abort();
    const controller = new AbortController();
    activeAbortRef.current = controller;

    try {
      const [reservation, pendingSyncCount, online] = await Promise.all([
        ParkingRepository.getReservationById(reservationId),
        ParkingRepository.getPendingSyncCount(),
        SyncService.isOnline(),
      ]);

      if (!isMountedRef.current || controller.signal.aborted) return;

      setIsOffline(!online);

      if (!reservation) {
        setState({
          status: 'ERROR',
          data: null,
          error: 'Reservation pass not found on device.',
          pendingSyncCount,
        });
        return;
      }

      setState({
        status: online ? 'SUCCESS' : 'OFFLINE',
        data: reservation,
        error: undefined,
        pendingSyncCount,
      });
    } catch {
      if (!isMountedRef.current || controller.signal.aborted) return;
      setState((prev) => ({
        ...prev,
        status: 'ERROR',
        error: 'Unable to decrypt reservation pass.',
      }));
    }
  }, [reservationId]);

  useEffect(() => {
    isMountedRef.current = true;
    void loadPass();

    const unsubConn = SyncService.subscribeConnectivity(({ isOnline }) => {
      if (!isMountedRef.current) return;
      setIsOffline(!isOnline);
      setState((prev) => {
        if (prev.status === 'LOADING' || prev.status === 'ERROR') return prev;
        return {
          ...prev,
          status: isOnline ? 'SUCCESS' : 'OFFLINE',
        };
      });
    });

    const unsubData = ParkingRepository.subscribeDataChanged(() => {
      if (!isMountedRef.current) return;
      void loadPass();
    });

    return () => {
      isMountedRef.current = false;
      activeAbortRef.current?.abort();
      unsubConn();
      unsubData();
    };
  }, [loadPass]);

  const cancelPass = useCallback(async () => {
    if (!reservationId) return;
    await ParkingRepository.cancelReservation(reservationId);
    await loadPass();
  }, [reservationId, loadPass]);

  return {
    state,
    isOffline,
    cancelPass,
  };
}
