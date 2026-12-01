import { useEffect, useRef, useState } from 'react';
import { ScreenState } from '../models';
import { ParkingRepository } from '../repositories/ParkingRepository';
import { SyncService } from '../services/SyncService';

export interface ConnectivityBannerData {
  isOnline: boolean;
  forceOffline: boolean;
}

export function useConnectivityViewModel() {
  const [state, setState] = useState<ScreenState<ConnectivityBannerData>>({
    status: 'LOADING',
    data: { isOnline: true, forceOffline: false },
    pendingSyncCount: 0,
  });

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;

    const refreshPendingCount = () => {
      void ParkingRepository.getPendingSyncCount().then((pendingSyncCount) => {
        if (!isMountedRef.current) return;
        setState((prev) => ({ ...prev, pendingSyncCount }));
      });
    };

    refreshPendingCount();

    const unsubConn = SyncService.subscribeConnectivity(
      ({ isOnline, forceOffline }) => {
        if (!isMountedRef.current) return;
        setState((prev) => ({
          ...prev,
          status: isOnline ? 'SUCCESS' : 'OFFLINE',
          data: { isOnline, forceOffline },
        }));
        refreshPendingCount();
      }
    );

    const unsubData = ParkingRepository.subscribeDataChanged(() => {
      refreshPendingCount();
    });

    return () => {
      isMountedRef.current = false;
      unsubConn();
      unsubData();
    };
  }, []);

  return state;
}
