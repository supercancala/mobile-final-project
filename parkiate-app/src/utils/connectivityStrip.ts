import { es } from '../i18n/es';

export type StripTone = 'offline' | 'syncing';

export interface StripContent {
  tone: StripTone;
  label: string;
}

/** Decides what (if anything) the bottom connectivity strip should say. */
export function getConnectivityStrip(
  isOnline: boolean,
  pendingSyncCount: number
): StripContent | null {
  if (!isOnline) return { tone: 'offline', label: es.strip.offline };
  if (pendingSyncCount > 0) {
    return { tone: 'syncing', label: es.strip.syncing(pendingSyncCount) };
  }
  return null;
}
