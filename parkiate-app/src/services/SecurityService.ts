import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { AuthUser, EncryptedAuditSnapshot } from '../models';
import { DatabaseService } from './DatabaseService';

const JWT_STORAGE_KEY = 'parkiate_jwt';
const AES_STORAGE_KEY = 'parkiate_aes_key';
const USER_STORAGE_KEY = 'parkiate_user';
const CIPHER_PREFIX = 'aes256gcm:';

const SECURE_STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

// Fallback only for platforms where native Keychain/Keystore is unavailable (e.g. web preview)
const memoryFallbackStore = new Map<string, string>();
let cachedAesKeyPromise: Promise<Crypto.AESEncryptionKey> | null = null;

function utf8ToBytes(value: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(value);
  }
  const encoded = encodeURIComponent(value);
  const bytes: number[] = [];
  for (let i = 0; i < encoded.length; i += 1) {
    const ch = encoded[i];
    if (ch === '%') {
      bytes.push(parseInt(encoded.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(ch.charCodeAt(0));
    }
  }
  return new Uint8Array(bytes);
}

function bytesToUtf8(bytes: Uint8Array): string {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder().decode(bytes);
  }
  let pct = '';
  for (let i = 0; i < bytes.length; i += 1) {
    pct += `%${bytes[i].toString(16).padStart(2, '0')}`;
  }
  return decodeURIComponent(pct);
}

async function readSecureItem(key: string): Promise<string | null> {
  try {
    const available = await SecureStore.isAvailableAsync();
    if (!available) {
      return memoryFallbackStore.get(key) ?? null;
    }
    return await SecureStore.getItemAsync(key, SECURE_STORE_OPTIONS);
  } catch {
    return memoryFallbackStore.get(key) ?? null;
  }
}

async function writeSecureItem(key: string, value: string): Promise<void> {
  try {
    const available = await SecureStore.isAvailableAsync();
    if (!available) {
      memoryFallbackStore.set(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value, SECURE_STORE_OPTIONS);
  } catch {
    memoryFallbackStore.set(key, value);
  }
}

async function removeSecureItem(key: string): Promise<void> {
  memoryFallbackStore.delete(key);
  try {
    const available = await SecureStore.isAvailableAsync();
    if (available) {
      await SecureStore.deleteItemAsync(key, SECURE_STORE_OPTIONS);
    }
  } catch {
    // Ignore deletion errors if key is already absent
  }
}

async function getOrCreateAesKey(): Promise<Crypto.AESEncryptionKey> {
  if (!cachedAesKeyPromise) {
    cachedAesKeyPromise = (async () => {
      const existingBase64 = await readSecureItem(AES_STORAGE_KEY);
      if (existingBase64) {
        return Crypto.AESEncryptionKey.import(existingBase64, 'base64');
      }

      const generatedKey = await Crypto.AESEncryptionKey.generate(Crypto.AESKeySize.AES256);
      const encoded = await generatedKey.encoded('base64');
      await writeSecureItem(AES_STORAGE_KEY, encoded);
      return generatedKey;
    })().catch((err) => {
      cachedAesKeyPromise = null;
      throw err;
    });
  }
  return cachedAesKeyPromise;
}

export const SecurityService = {
  async saveJwt(token: string): Promise<void> {
    await writeSecureItem(JWT_STORAGE_KEY, token);
  },

  async getJwt(): Promise<string | null> {
    return readSecureItem(JWT_STORAGE_KEY);
  },

  async clearJwt(): Promise<void> {
    await removeSecureItem(JWT_STORAGE_KEY);
  },

  async saveUserProfile(user: AuthUser): Promise<void> {
    await writeSecureItem(USER_STORAGE_KEY, JSON.stringify(user));
  },

  async getUserProfile(): Promise<AuthUser | null> {
    const raw = await readSecureItem(USER_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  },

  async clearSession(): Promise<void> {
    await removeSecureItem(JWT_STORAGE_KEY);
    await removeSecureItem(USER_STORAGE_KEY);
  },

  async ensureEncryptionKey(): Promise<void> {
    await getOrCreateAesKey();
  },

  async encryptField(plainText: string): Promise<string> {
    if (!plainText) return '';
    try {
      const key = await getOrCreateAesKey();
      const plainBytes = utf8ToBytes(plainText);
      const sealed = await Crypto.aesEncryptAsync(plainBytes, key);
      const combinedBase64 = await sealed.combined('base64');
      return `${CIPHER_PREFIX}${combinedBase64}`;
    } catch (error) {
      throw new Error(
        `Field encryption failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  },

  async decryptField(cipherText: string): Promise<string> {
    if (!cipherText) return '';
    if (!cipherText.startsWith(CIPHER_PREFIX)) {
      return cipherText;
    }
    try {
      const key = await getOrCreateAesKey();
      const payload = cipherText.slice(CIPHER_PREFIX.length);
      const sealed = Crypto.AESSealedData.fromCombined(payload);
      const plainBytes = await Crypto.aesDecryptAsync(sealed, key, { output: 'bytes' });
      return bytesToUtf8(plainBytes);
    } catch {
      return '[ENCRYPTED]';
    }
  },

  async getRawEncryptedSnapshot(): Promise<EncryptedAuditSnapshot> {
    let keystoreAvailable = false;
    try {
      keystoreAvailable = await SecureStore.isAvailableAsync();
    } catch {
      keystoreAvailable = false;
    }

    const [jwt, aesKey, rawReservations, pendingSyncCount] = await Promise.all([
      readSecureItem(JWT_STORAGE_KEY),
      readSecureItem(AES_STORAGE_KEY),
      DatabaseService.getRawReservationAuditRows().catch(() => []),
      DatabaseService.getPendingSyncCount().catch(() => 0),
    ]);

    return {
      keystoreAvailable,
      hasJwtToken: Boolean(jwt),
      hasAesKey: Boolean(aesKey),
      aesAlgorithm: 'AES-256-GCM (Keychain/Keystore backed)',
      rawReservations,
      pendingSyncCount,
    };
  },
};
