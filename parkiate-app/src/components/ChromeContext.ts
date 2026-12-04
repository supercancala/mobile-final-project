import { createContext, useContext } from 'react';

interface ChromeState {
  /** True when a bottom bar (offline strip) already covers the home-indicator inset. */
  bottomConsumed: boolean;
}

export const ChromeContext = createContext<ChromeState>({ bottomConsumed: false });

export function useChrome(): ChromeState {
  return useContext(ChromeContext);
}
