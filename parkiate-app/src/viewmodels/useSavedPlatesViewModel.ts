import { useCallback, useEffect, useRef, useState } from 'react';
import { ScreenState } from '../models';
import {
  isValidPlate,
  normalizePlate,
  PlateRepository,
} from '../repositories/PlateRepository';

export function useSavedPlatesViewModel() {
  const [state, setState] = useState<ScreenState<string[]>>({
    status: 'LOADING',
    data: [],
    pendingSyncCount: 0,
  });
  const isMountedRef = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const plates = await PlateRepository.list();
      if (!isMountedRef.current) return;
      setState({ status: 'SUCCESS', data: plates, error: undefined, pendingSyncCount: 0 });
    } catch {
      if (!isMountedRef.current) return;
      setState((prev) => ({ ...prev, status: 'ERROR', error: 'Unable to load saved plates.' }));
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void refresh();
    return () => {
      isMountedRef.current = false;
    };
  }, [refresh]);

  const savePlate = useCallback(
    async (plate: string): Promise<boolean> => {
      const ok = await PlateRepository.add(plate);
      await refresh();
      return ok;
    },
    [refresh]
  );

  const removePlate = useCallback(
    async (plate: string): Promise<void> => {
      await PlateRepository.remove(plate);
      await refresh();
    },
    [refresh]
  );

  /** True when the typed plate is valid and not already in the saved list. */
  const canSave = useCallback(
    (plate: string): boolean => isValidPlate(plate) && !state.data.includes(normalizePlate(plate)),
    [state.data]
  );

  const isSaved = useCallback(
    (plate: string): boolean => state.data.includes(normalizePlate(plate)),
    [state.data]
  );

  return {
    state,
    plates: state.data,
    savePlate,
    removePlate,
    canSave,
    isSaved,
  };
}
