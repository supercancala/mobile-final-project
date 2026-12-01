const PASS_ID_ALLOWLIST = /^[A-Za-z0-9-]{4,36}$/;

/**
 * Validates and sanitizes an incoming deep-link or route reservation ID
 * against a strict alphanumeric/hyphen allowlist before repository lookup.
 */
export function validatePassDeepLinkId(rawId: unknown): string | null {
  if (typeof rawId !== 'string') {
    return null;
  }

  if (!PASS_ID_ALLOWLIST.test(rawId)) {
    return null;
  }

  return rawId;
}
