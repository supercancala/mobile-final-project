import { AuthUser } from '../models';
import { DatabaseService } from '../services/DatabaseService';
import { SecurityService } from '../services/SecurityService';
import { fetchWithTimeout, getApiBaseUrl } from '../services/SyncService';

export interface SignupInput {
  email: string;
  name?: string;
  password: string;
  termsAccepted: boolean;
}

export interface LoginInput {
  email: string;
  password: string;
}

export type AuthResult =
  | { ok: true; user: AuthUser }
  | { ok: false; error: string; isOffline?: boolean };

interface AuthApiResponse {
  token?: string;
  user?: AuthUser;
  error?: string;
}

type AuthSessionListener = (authenticated: boolean) => void;
const authListeners = new Set<AuthSessionListener>();

function notifyAuthListeners(authenticated: boolean): void {
  for (const listener of authListeners) {
    try {
      listener(authenticated);
    } catch {
      // Isolate subscriber errors
    }
  }
}

function decodeBase64UrlToUtf8(input: string): string | null {
  try {
    const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const chars =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    let output = '';
    let i = 0;

    while (i < padded.length) {
      const enc1 = chars.indexOf(padded.charAt(i++));
      const enc2 = chars.indexOf(padded.charAt(i++));
      const enc3 = chars.indexOf(padded.charAt(i++));
      const enc4 = chars.indexOf(padded.charAt(i++));

      if (enc1 < 0 || enc2 < 0) return null;

      const chr1 = (enc1 << 2) | (enc2 >> 4);
      const chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
      const chr3 = ((enc3 & 3) << 6) | enc4;

      output += String.fromCharCode(chr1);
      if (enc3 !== 64 && enc3 >= 0) output += String.fromCharCode(chr2);
      if (enc4 !== 64 && enc4 >= 0) output += String.fromCharCode(chr3);
    }

    return output;
  } catch {
    return null;
  }
}

function isJwtStructurallyValidAndUnexpired(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    return false;
  }
  const jsonText = decodeBase64UrlToUtf8(parts[1]);
  if (!jsonText) return false;

  try {
    const payload = JSON.parse(jsonText) as { exp?: number; userId?: string };
    if (!payload.userId) return false;
    if (typeof payload.exp === 'number') {
      const nowSeconds = Math.floor(Date.now() / 1000);
      if (payload.exp <= nowSeconds) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

export const AuthRepository = {
  async signup(input: SignupInput, signal?: AbortSignal): Promise<AuthResult> {
    if (input.termsAccepted !== true) {
      return {
        ok: false,
        error: 'You must accept the Terms and Conditions to create an account.',
      };
    }

    const email = input.email.trim().toLowerCase();
    const password = input.password;
    const name = input.name?.trim();

    if (!email || !email.includes('@')) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }

    if (password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }

    try {
      const response = await fetchWithTimeout(
        `${getApiBaseUrl()}/auth/signup`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            name,
            password,
            termsAccepted: true,
          }),
        },
        signal
      );

      const data = (await response.json().catch(() => ({}))) as AuthApiResponse;

      if (!response.ok || !data.token || !data.user) {
        return {
          ok: false,
          error: data.error || `Signup failed (HTTP ${response.status}).`,
        };
      }

      await SecurityService.ensureEncryptionKey();
      await SecurityService.saveJwt(data.token);
      await SecurityService.saveUserProfile(data.user);
      notifyAuthListeners(true);

      return { ok: true, user: data.user };
    } catch {
      return {
        ok: false,
        error: 'Unable to reach Parkiate server. Please check your connection.',
        isOffline: true,
      };
    }
  },

  async login(input: LoginInput, signal?: AbortSignal): Promise<AuthResult> {
    const email = input.email.trim().toLowerCase();
    const password = input.password;

    if (!email || !password) {
      return { ok: false, error: 'Email and password are required.' };
    }

    try {
      const response = await fetchWithTimeout(
        `${getApiBaseUrl()}/auth/login`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        },
        signal
      );

      const data = (await response.json().catch(() => ({}))) as AuthApiResponse;

      if (!response.ok || !data.token || !data.user) {
        return {
          ok: false,
          error: data.error || 'Invalid email or password.',
        };
      }

      await SecurityService.ensureEncryptionKey();
      await SecurityService.saveJwt(data.token);
      await SecurityService.saveUserProfile(data.user);
      notifyAuthListeners(true);

      return { ok: true, user: data.user };
    } catch {
      return {
        ok: false,
        error: 'Unable to reach Parkiate server. Offline login requires an existing session.',
        isOffline: true,
      };
    }
  },

  async logout(): Promise<void> {
    try {
      await SecurityService.clearSession();
      await DatabaseService.clearUserSessionData();
    } catch {
      // Ensure logout never throws unhandled exceptions
    } finally {
      notifyAuthListeners(false);
    }
  },

  subscribeAuthSession(listener: AuthSessionListener): () => void {
    authListeners.add(listener);
    return () => {
      authListeners.delete(listener);
    };
  },

  async hasValidOfflineSession(): Promise<boolean> {
    try {
      const token = await SecurityService.getJwt();
      if (!token) return false;
      const valid = isJwtStructurallyValidAndUnexpired(token);
      if (valid) {
        await SecurityService.ensureEncryptionKey();
      }
      return valid;
    } catch {
      return false;
    }
  },

  async getCurrentUser(): Promise<AuthUser | null> {
    try {
      return await SecurityService.getUserProfile();
    } catch {
      return null;
    }
  },
};
