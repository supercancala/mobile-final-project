import * as SecureStore from 'expo-secure-store';
import { SecurityService } from '../services/SecurityService';

const MAX_SAVED_PLATES = 5;
const PLATE_REGEX = /^[A-Z0-9][A-Z0-9 -]{1,14}[A-Z0-9]$/;
const memoryFallback = new Map<string, string>();
const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export function normalizePlate(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9- ]/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, 16);
}

export function isValidPlate(raw: string): boolean {
  return PLATE_REGEX.test(normalizePlate(raw));
}

/** Storage is scoped per signed-in user so a shared phone never leaks plates between accounts. */
async function getStorageKey(): Promise<string | null> {
  const user = await SecurityService.getUserProfile();
  if (!user) return null;
  return `parkiate_saved_plates_${user.id.replace(/[^A-Za-z0-9._-]/g, '_')}`;
}

async function readRaw(key: string): Promise<string | null> {
  try {
    if (!(await SecureStore.isAvailableAsync())) return memoryFallback.get(key) ?? null;
    return await SecureStore.getItemAsync(key, SECURE_OPTIONS);
  } catch {
    return memoryFallback.get(key) ?? null;
  }
}

async function writeRaw(key: string, value: string): Promise<void> {
  try {
    if (!(await SecureStore.isAvailableAsync())) {
      memoryFallback.set(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value, SECURE_OPTIONS);
  } catch {
    memoryFallback.set(key, value);
  }
}

async function readPlates(key: string): Promise<string[]> {
  const raw = await readRaw(key);
  if (!raw) return [];
  try {
    const encryptedList = JSON.parse(raw) as unknown;
    if (!Array.isArray(encryptedList)) return [];
    const plates = await Promise.all(
      encryptedList
        .filter((item): item is string => typeof item === 'string')
        .map((item) => SecurityService.decryptField(item))
    );
    return plates.filter((plate) => plate.length > 0 && plate !== '[ENCRYPTED]');
  } catch {
    return [];
  }
}

async function writePlates(key: string, plates: string[]): Promise<void> {
  const encrypted = await Promise.all(plates.map((plate) => SecurityService.encryptField(plate)));
  await writeRaw(key, JSON.stringify(encrypted));
}

export const PlateRepository = {
  maxPlates: MAX_SAVED_PLATES,

  /** Saved plates for the current user, newest first. Never throws. */
  async list(): Promise<string[]> {
    try {
      const key = await getStorageKey();
      return key ? await readPlates(key) : [];
    } catch {
      return [];
    }
  },

  /** Saves a plate (encrypted at rest). Returns false when invalid or storage failed. */
  async add(rawPlate: string): Promise<boolean> {
    try {
      const plate = normalizePlate(rawPlate);
      if (!PLATE_REGEX.test(plate)) return false;
      const key = await getStorageKey();
      if (!key) return false;

      const current = await readPlates(key);
      const next = [plate, ...current.filter((item) => item !== plate)].slice(0, MAX_SAVED_PLATES);
      await writePlates(key, next);
      return true;
    } catch {
      return false;
    }
  },

  async remove(rawPlate: string): Promise<boolean> {
    try {
      const plate = normalizePlate(rawPlate);
      const key = await getStorageKey();
      if (!key) return false;
      const current = await readPlates(key);
      await writePlates(
        key,
        current.filter((item) => item !== plate)
      );
      return true;
    } catch {
      return false;
    }
  },
};
