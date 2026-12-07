import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ParkingVenue, ParkingZone, Reservation, ScreenState } from '../models';
import { ParkingRepository } from '../repositories/ParkingRepository';
import { isStartTimeValid, nextSlot, shiftSlots, withDay } from '../utils/startTime';
import { SyncService } from '../services/SyncService';

const NICARAGUA_PLATE_REGEX = /^[A-Z0-9][A-Z0-9 -]{1,14}[A-Z0-9]$/;

export function useBookingViewModel(venueId: string | undefined) {
  const [state, setState] = useState<ScreenState<ParkingVenue | null>>({
    status: 'LOADING',
    data: null,
    pendingSyncCount: 0,
  });
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [hours, setHours] = useState<number>(2);
  const [startTime, setStartTime] = useState<Date>(() => nextSlot());
  const [licensePlate, setLicensePlate] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const isMountedRef = useRef(true);
  const activeAbortRef = useRef<AbortController | null>(null);

  const loadVenue = useCallback(async () => {
    if (!venueId) {
      setState({
        status: 'ERROR',
        data: null,
        error: 'Invalid venue identifier.',
        pendingSyncCount: 0,
      });
      return;
    }

    activeAbortRef.current?.abort();
    const controller = new AbortController();
    activeAbortRef.current = controller;

    setState((prev) => ({
      ...prev,
      status: prev.data ? prev.status : 'LOADING',
      error: undefined,
    }));

    try {
      const [{ venue, isOfflineFallback }, pendingSyncCount, online] =
        await Promise.all([
          ParkingRepository.getVenueById(venueId, controller.signal),
          ParkingRepository.getPendingSyncCount(),
          SyncService.isOnline(),
        ]);

      if (!isMountedRef.current || controller.signal.aborted) return;

      if (!venue) {
        setState({
          status: 'ERROR',
          data: null,
          error: 'Parking venue not found.',
          pendingSyncCount,
        });
        return;
      }

      setSelectedZoneId((prevSelected) => {
        if (prevSelected && venue.zones.some((z) => z.id === prevSelected)) {
          return prevSelected;
        }
        const firstAvailable = venue.zones.find((z) => z.availableSpots > 0);
        return (firstAvailable ?? venue.zones[0])?.id ?? null;
      });

      setState({
        status: !online || isOfflineFallback ? 'OFFLINE' : 'SUCCESS',
        data: venue,
        error: undefined,
        pendingSyncCount,
      });
    } catch {
      if (!isMountedRef.current || controller.signal.aborted) return;
      setState((prev) => ({
        ...prev,
        status: 'ERROR',
        error: 'Unable to load venue details.',
      }));
    }
  }, [venueId]);

  useEffect(() => {
    isMountedRef.current = true;
    void loadVenue();

    const unsubConn = SyncService.subscribeConnectivity(({ isOnline }) => {
      if (!isMountedRef.current) return;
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
      void loadVenue();
    });

    return () => {
      isMountedRef.current = false;
      activeAbortRef.current?.abort();
      unsubConn();
      unsubData();
    };
  }, [loadVenue]);

  const selectedZone: ParkingZone | null = useMemo(() => {
    if (!state.data) return null;
    return state.data.zones.find((z) => z.id === selectedZoneId) ?? null;
  }, [state.data, selectedZoneId]);

  const totalNio: number = useMemo(() => {
    if (!selectedZone) return 0;
    if (selectedZone.pricingUnit === 'flat') {
      return selectedZone.hourlyRateNio;
    }
    return selectedZone.hourlyRateNio * hours;
  }, [selectedZone, hours]);

  const endTime = useMemo(
    () => new Date(startTime.getTime() + hours * 3600 * 1000),
    [startTime, hours]
  );

  const selectStartDay = useCallback((day: Date) => {
    setValidationError(null);
    setStartTime((prev) => withDay(prev, day));
  }, []);

  const shiftStartTime = useCallback((slots: number) => {
    setValidationError(null);
    setStartTime((prev) => shiftSlots(prev, slots));
  }, []);

  const incrementHours = useCallback(() => {
    setHours((prev) => Math.min(12, prev + 1));
  }, []);

  const decrementHours = useCallback(() => {
    setHours((prev) => Math.max(1, prev - 1));
  }, []);

  const updateLicensePlate = useCallback((value: string) => {
    setValidationError(null);
    setLicensePlate(value.toUpperCase());
  }, []);

  const confirmBooking = useCallback(async (): Promise<Reservation | null> => {
    const venue = state.data;
    if (!venue || !selectedZone) {
      setValidationError('Please select an available parking zone.');
      return null;
    }

    if (selectedZone.availableSpots <= 0) {
      setValidationError('No spots available in the selected zone.');
      return null;
    }

    const normalizedPlate = licensePlate.trim().toUpperCase();
    if (!NICARAGUA_PLATE_REGEX.test(normalizedPlate)) {
      setValidationError('Enter a valid Nicaraguan plate (e.g. M 123-456).');
      return null;
    }

    if (!isStartTimeValid(startTime)) {
      setValidationError('Pick a start time that is not in the past.');
      return null;
    }

    setValidationError(null);
    setIsSubmitting(true);

    try {
      const reservation = await ParkingRepository.createReservation({
        venueId: venue.id,
        venueName: venue.name,
        zoneId: selectedZone.id,
        zoneName: selectedZone.name,
        licensePlate: normalizedPlate,
        hours,
        startTime: startTime.toISOString(),
        hourlyRateNio: selectedZone.hourlyRateNio,
        pricingUnit: selectedZone.pricingUnit,
      });
      return reservation;
    } catch (error) {
      if (isMountedRef.current) {
        setValidationError(
          error instanceof Error ? error.message : 'Unable to confirm booking.'
        );
      }
      return null;
    } finally {
      if (isMountedRef.current) {
        setIsSubmitting(false);
      }
    }
  }, [state.data, selectedZone, licensePlate, hours, startTime]);

  return {
    state,
    selectedZone,
    selectedZoneId,
    setSelectedZoneId,
    hours,
    startTime,
    endTime,
    selectStartDay,
    shiftStartTime,
    incrementHours,
    decrementHours,
    licensePlate,
    setLicensePlate: updateLicensePlate,
    totalNio,
    validationError,
    isSubmitting,
    confirmBooking,
  };
}
