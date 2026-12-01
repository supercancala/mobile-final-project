# Mobile Systems Constitution (GEMINI.md) — Parkiate (COP3655)

1. **PATTERN (STRICT MVVM):**
   - Enforce Model-View-ViewModel (MVVM) decoupling ONLY.
   - Views (`app/**/*.tsx`, `src/components/**/*.tsx`) are pure presentation layers. NEVER place `fetch`, SQLite queries, SecureStore calls, or business logic inside Views.
   - Every screen must bind to a dedicated ViewModel hook (`src/viewmodels/use*ViewModel.ts`) exposing explicit UI states: `'LOADING' | 'SUCCESS' | 'ERROR' | 'OFFLINE'`.

2. **RESILIENCE & OFFLINE-FIRST:**
   - Wrap ALL network/repository calls in `try/catch` blocks with automatic local SQLite database fallback. Unhandled promise rejections or network null exceptions are forbidden.
   - Mutations (creating/canceling a reservation) must write immediately to local SQLite and enqueue an operation in a `sync_queue` table for background reconciliation when connectivity returns.

3. **KEYSTORE PROTECTION & RED-TEAM HARDENING:**
   - Use `expo-secure-store` (iOS Keychain / Android Keystore) for session tokens and encryption keys. ZERO plain-text credentials or hardcoded API secrets anywhere in the repository.
   - Encrypt sensitive user fields (license plate, pass token) before writing to SQLite.
   - Validate and sanitize all incoming deep-link / intent parameters against a strict allowlist.

4. **LIFECYCLE & MEMORY DISPOSAL:**
   - Explicitly abort in-flight requests (`AbortController`), clear intervals/timers, and remove `NetInfo`, `AppState`, and Location subscriptions inside `useEffect` cleanup functions so screen rotation and backgrounding cause zero memory leaks.

5. **DEPENDENCY GOVERNANCE (THE RFC PROTOCOL):**
   - Before installing ANY external npm/Expo package, you MUST first append a formal `[DEPENDENCY RFC]` entry to `DEPENDENCIES_RFC.md` analyzing: (a) Package name & purpose, (b) Required OS permissions, (c) Security & privacy footprint, and (d) Offline/lifecycle impact. Wait for approval or log it prior to running `npm install` / `npx expo install`.