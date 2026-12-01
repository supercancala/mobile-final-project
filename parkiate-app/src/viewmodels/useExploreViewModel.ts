import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ParkingVenue, ScreenState, VenueCategory } from '../models';
import { ParkingRepository } from '../repositories/ParkingRepository';
import { LocationService } from '../services/LocationService';
import { SyncService } from '../services/SyncService';

export function useExploreViewModel() {
  const [state, setState] = useState<ScreenState<ParkingVenue[]>>({
    status: 'LOADING',
    data: [],
    pendingSyncCount: 0,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<VenueCategory>('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOffline, setIsOffline] = useState(false);

  const isMountedRef = useRef(true);
  const activeAbortRef = useRef<AbortController | null>(null);

  const loadVenues = useCallback(async (isPullRefresh = false) => {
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
      const [coords, pendingSyncCount] = await Promise.all([
        LocationService.getCurrentCoordinates(),
        ParkingRepository.getPendingSyncCount(),
      ]);

      if (!isMountedRef.current || controller.signal.aborted) return;

      const { venues, isOfflineFallback } = await ParkingRepository.getVenues(
        coords,
        controller.signal
      );

      if (!isMountedRef.current || controller.signal.aborted) return;

      const online = await SyncService.isOnline();
      if (!isMountedRef.current || controller.signal.aborted) return;

      const offlineMode = !online || isOfflineFallback;
      setIsOffline(offlineMode);
      setState({
        status: offlineMode ? 'OFFLINE' : 'SUCCESS',
        data: venues,
        error: undefined,
        pendingSyncCount,
      });
    } catch {
      if (!isMountedRef.current || controller.signal.aborted) return;
      setState((prev) => ({
        ...prev,
        status: 'ERROR',
        error: 'Unable to load parking venues.',
      }));
    } finally {
      if (isMountedRef.current) {
        setIsRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void loadVenues(false);

    const unsubConn = SyncService.subscribeConnectivity(({ isOnline }) => {
      if (!isMountedRef.current) return;
      setIsOffline(!isOnline);
      setState((prev) => {
        if (prev.status === 'LOADING') return prev;
        return {
          ...prev,
          status: isOnline ? 'SUCCESS' : 'OFFLINE',
        };
      });
      if (isOnline) {
        void loadVenues(false);
      }
    });

    const unsubData = ParkingRepository.subscribeDataChanged(() => {
      if (!isMountedRef.current) return;
      void loadVenues(false);
    });

    return () => {
      isMountedRef.current = false;
      activeAbortRef.current?.abort();
      unsubConn();
      unsubData();
    };
  }, [loadVenues]);

  const refetch = useCallback(async () => {
    await loadVenues(true);
  }, [loadVenues]);

  const filteredVenues = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return state.data.filter((venue) => {
      const matchesCategory =
        selectedCategory === 'ALL' || venue.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        venue.name.toLowerCase().includes(query) ||
        venue.address.toLowerCase().includes(query) ||
        venue.zones.some((z) => z.name.toLowerCase().includes(query))
      );
    });
  }, [state.data, searchQuery, selectedCategory]);

  return {
    state,
    filteredVenues,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    isRefreshing,
    isOffline,
    refetch,
  };
}
