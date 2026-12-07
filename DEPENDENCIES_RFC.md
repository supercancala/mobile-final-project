# Parkiate (COP3655) — Dependency Governance & RFC Log

> Governed by `GEMINI.md` Rule 5 (**Dependency Governance — The RFC Protocol**).  
> Every external npm / Expo package installed in `parkiate-app` or `parkiate-api` MUST be logged here with a formal `[DEPENDENCY RFC]` entry analyzing purpose, OS permissions, security/privacy footprint, and offline/lifecycle impact prior to installation.

---

## Mobile App (`./parkiate-app`)

### [DEPENDENCY RFC] `expo-router`
- **(a) Package name & purpose:** `expo-router` — File-based routing and navigation framework for React Native / Expo, supporting typed routes, deep-linking (`parkiate://` scheme), and stack/tab layouts while keeping Views strictly decoupled from ViewModels.
- **(b) Required OS permissions:** None directly. Handles Android App Links / iOS Universal Links and custom URL scheme (`parkiate://`) intent routing configured via `app.json`.
- **(c) Security & privacy footprint:** Parses incoming deep-link URLs and query/path parameters. Per `GEMINI.md` Rule 3, all incoming route and deep-link parameters MUST be validated and sanitized against a strict allowlist before being passed to ViewModels or repositories. No telemetry or credential storage.
- **(d) Offline/lifecycle impact:** Pure client-side navigation state; works 100% offline. Route transitions and screen unmounts trigger React `useEffect` cleanups, ensuring ViewModels dispose subscriptions and abort in-flight requests cleanly.

### [DEPENDENCY RFC] `expo-sqlite`
- **(a) Package name & purpose:** `expo-sqlite` — Local embedded SQLite database engine for caching Managua parking venues/zones, storing encrypted reservation passes, and persisting the offline `sync_queue` table.
- **(b) Required OS permissions:** None (reads/writes inside the app's sandboxed private data directory).
- **(c) Security & privacy footprint:** Local persistent storage. Plain-text sensitive user fields (e.g., license plate, pass tokens) MUST be encrypted via `expo-crypto` using keys stored in `expo-secure-store` before insertion (`GEMINI.md` Rule 3).
- **(d) Offline/lifecycle impact:** Core enabler of Offline-First resilience (`GEMINI.md` Rule 2). All reads fall back to SQLite when offline, and mutations write immediately to SQLite + `sync_queue`. Connections/prepared statements should be managed cleanly and closed or reused safely across app backgrounding.

### [DEPENDENCY RFC] `expo-secure-store`
- **(a) Package name & purpose:** `expo-secure-store` — Encrypted key-value storage backed by iOS Keychain and Android Keystore for persisting JWT session tokens and local SQLite field-encryption keys.
- **(b) Required OS permissions:** None (uses OS hardware/platform keystore services automatically).
- **(c) Security & privacy footprint:** High-assurance credential store (`GEMINI.md` Rule 3). Eliminates plain-text credentials on disk or in AsyncStorage. Subject to OS lock-screen/keychain availability policies; never log retrieved values.
- **(d) Offline/lifecycle impact:** Works 100% offline, enabling offline authentication state verification and offline pass decryption. Asynchronous reads/writes must be handled inside Repository/Service layers (never in Views) with proper error handling.

### [DEPENDENCY RFC] `expo-location`
- **(a) Package name & purpose:** `expo-location` — Provides foreground geolocation coordinates to calculate distances from the user's device to Managua parking venues and center the discovery map.
- **(b) Required OS permissions:**
  - **iOS:** `NSLocationWhenInUseUsageDescription` (`Info.plist`).
  - **Android:** `ACCESS_FINE_LOCATION` and `ACCESS_COARSE_LOCATION` (`AndroidManifest.xml`).
  - Background location is NOT requested or required.
- **(c) Security & privacy footprint:** Accesses precise/approximate user location. Coordinates are used locally for distance sorting and map centering; never persisted to SQLite or transmitted unless explicitly needed, and permission denials must degrade gracefully to a default Managua city center (`12.1364, -86.2514`).
- **(d) Offline/lifecycle impact:** GPS/network location lookup works offline via device GNSS hardware. Location watchers (`watchPositionAsync`) MUST have their subscription removed in `useEffect` cleanup (`GEMINI.md` Rule 4) to prevent battery drain and memory leaks on screen rotation or backgrounding.

### [DEPENDENCY RFC] `expo-crypto`
- **(a) Package name & purpose:** `expo-crypto` — Native cryptographic primitives (SHA digests, UUID/random byte generation) used for client-side idempotency keys, pass integrity checks, and supporting field-level encryption before SQLite writes.
- **(b) Required OS permissions:** None.
- **(c) Security & privacy footprint:** Uses platform CSPRNG and native crypto APIs. Key material must originate from or be persisted in `expo-secure-store`; never hardcode static salts or keys in source files (`GEMINI.md` Rule 3).
- **(d) Offline/lifecycle impact:** 100% synchronous/local offline operation with minimal memory overhead and no lingering subscriptions or timers.

### [DEPENDENCY RFC] `@react-native-community/netinfo`
- **(a) Package name & purpose:** `@react-native-community/netinfo` — Monitors real-time device network connectivity and reachability to drive the ViewModel `'OFFLINE'` UI state and trigger background `sync_queue` reconciliation when connectivity returns.
- **(b) Required OS permissions:**
  - **Android:** `ACCESS_NETWORK_STATE` (and `ACCESS_WIFI_STATE` if inspecting interface details).
  - **iOS:** None required for basic reachability.
- **(c) Security & privacy footprint:** Reads local network interface status only (no traffic inspection, no PII).
- **(d) Offline/lifecycle impact:** Essential for Offline-First state transitions (`GEMINI.md` Rules 1, 2, 4). Every `NetInfo.addEventListener` subscription MUST be unsubscribed inside `useEffect` cleanup to prevent leaks across rotations and backgrounding.

### [DEPENDENCY RFC] `react-native-maps`
- **(a) Package name & purpose:** `react-native-maps` — Renders native Apple Maps (iOS) / Google Maps (Android) views for plotting Managua parking venues, availability markers, and user proximity.
- **(b) Required OS permissions:** Inherits location display permissions (`ACCESS_FINE_LOCATION` / `NSLocationWhenInUseUsageDescription`) if `showsUserLocation` is enabled; requires Google Maps API key configuration via environment/config plugin for production Android builds.
- **(c) Security & privacy footprint:** Map tile requests transmit viewport coordinates to Apple/Google map tile servers when online. No API keys may be hardcoded in JS source (`GEMINI.md` Rule 3).
- **(d) Offline/lifecycle impact:** Map tiles require network unless previously cached by the OS map SDK. When offline, the ViewModel MUST gracefully fall back to the SQLite-cached venue list view so the user can still browse and book without crashing.

### [DEPENDENCY RFC] `react-native-svg`
- **(a) Package name & purpose:** `react-native-svg` — Native SVG rendering engine required as a peer dependency by `react-native-qrcode-svg` and for custom vector icons/graphics.
- **(b) Required OS permissions:** None.
- **(c) Security & privacy footprint:** Purely local UI rendering library; processes only in-memory vector paths. Does not fetch external SVG URIs unless explicitly invoked (avoid remote SVG fetching).
- **(d) Offline/lifecycle impact:** Works 100% offline with zero background listeners or timers.

### [DEPENDENCY RFC] `react-native-qrcode-svg`
- **(a) Package name & purpose:** `react-native-qrcode-svg` — Generates offline-scannable QR codes representing active parking reservation passes directly on the device.
- **(b) Required OS permissions:** None.
- **(c) Security & privacy footprint:** Encodes reservation pass token/payload locally into SVG paths without calling any third-party QR web API, keeping pass tokens off external servers.
- **(d) Offline/lifecycle impact:** 100% offline rendering capability—users can display valid entry/exit QR passes inside underground Managua parking garages with zero cellular signal.

### [DEPENDENCY RFC] `@expo/vector-icons`
- **(a) Package name & purpose:** `@expo/vector-icons` — Bundled vector icon fonts (Ionicons, MaterialIcons, etc.) for consistent UI iconography across parking status, offline indicators, and navigation tabs.
- **(b) Required OS permissions:** None.
- **(c) Security & privacy footprint:** Local bundled font assets; zero network requests, telemetry, or data access.
- **(d) Offline/lifecycle impact:** 100% offline after app bundling; static font rendering with no lifecycle side effects.

### [DEPENDENCY RFC] `typescript` & `@types/react` (Mobile Dev Tooling)
- **(a) Package name & purpose:** `typescript` and `@types/react` — Enables strict static type checking (`"strict": true`) across Views, ViewModels, Repositories, and SQLite models in `parkiate-app`.
- **(b) Required OS permissions:** None (compile-time devDependency only).
- **(c) Security & privacy footprint:** Zero runtime footprint; excluded from production native bundles. Improves correctness and prevents null/undefined runtime exceptions (`GEMINI.md` Rule 2).
- **(d) Offline/lifecycle impact:** None at runtime; local build-time verification via `tsc --noEmit`.

---

## Backend API (`./parkiate-api`)

### [DEPENDENCY RFC] `express`
- **(a) Package name & purpose:** `express` — Minimalist HTTP web framework powering the Parkiate REST API (`/auth`, `/venues`, `/reservations`) on port `3000` bound to `0.0.0.0`.
- **(b) Required OS permissions:** Host TCP socket bind (`0.0.0.0:3000`) for LAN mobile device testing.
- **(c) Security & privacy footprint:** Parses JSON request bodies and headers (`Authorization`, `Idempotency-Key`). All inputs must be validated, `termsAccepted` enforced on signup, and sensitive errors scrubbed before returning responses.
- **(d) Offline/lifecycle impact:** Server-side runtime only; handles intermittent offline-sync bursts gracefully alongside SQLite idempotency guarantees.

### [DEPENDENCY RFC] `cors`
- **(a) Package name & purpose:** `cors` — Express middleware enabling Cross-Origin Resource Sharing so Expo Web, LAN mobile clients, and local development tools can communicate with `parkiate-api`.
- **(b) Required OS permissions:** None.
- **(c) Security & privacy footprint:** Controls browser/client cross-origin access headers. Permissive for local development/LAN demos; should be restricted to explicit allowlisted origins in production deployments.
- **(d) Offline/lifecycle impact:** Stateless per-request header middleware; zero persistence or lifecycle leaks.

### [DEPENDENCY RFC] `better-sqlite3`
- **(a) Package name & purpose:** `better-sqlite3` — Synchronous, high-performance SQLite3 driver for Node.js storing `users`, `venues`, `parking_zones`, and `reservations` (with unique `idempotency_key`) in `parkiate_server.db`.
- **(b) Required OS permissions:** Local filesystem read/write access in `./parkiate-api` for `parkiate_server.db` and WAL files.
- **(c) Security & privacy footprint:** Local relational storage. Passwords are stored exclusively as `bcryptjs` hashes; parameterized queries (`?` bindings) MUST be used everywhere to prevent SQL injection. `*.db` files are excluded from Git via `.gitignore`.
- **(d) Offline/lifecycle impact:** ACID transactions (`db.transaction(...)`) guarantee atomic spot-count updates and idempotent reservation creation when replaying queued offline mobile requests. Database connection should be closed cleanly on `SIGINT`/`SIGTERM`.

### [DEPENDENCY RFC] `jsonwebtoken`
- **(a) Package name & purpose:** `jsonwebtoken` — Signs and verifies stateless Bearer JWTs used to authenticate mobile clients on protected routes (`GET /reservations`, `POST /reservations`, `PATCH /reservations/:id/cancel`).
- **(b) Required OS permissions:** None.
- **(c) Security & privacy footprint:** Uses HMAC/symmetric signing; signing secret MUST be loaded from `process.env.JWT_SECRET` (with a clearly labeled dev-only runtime fallback if unset in local dev, never a production secret committed to source). Tokens carry minimal claims (`userId`, `email`).
- **(d) Offline/lifecycle impact:** Stateless token verification allows mobile clients to cache valid tokens in `expo-secure-store` offline and authenticate immediately upon reconnecting.

### [DEPENDENCY RFC] `bcryptjs`
- **(a) Package name & purpose:** `bcryptjs` — Pure-JS bcrypt password hashing and comparison library for `POST /auth/signup` and `POST /auth/login`.
- **(b) Required OS permissions:** None.
- **(c) Security & privacy footprint:** Adaptive salted cost-factor hashing (cost 10+) protects user passwords against rainbow-table and brute-force attacks even if `parkiate_server.db` were exposed. Pure JS avoids native C++ build friction across Windows/macOS/Linux.
- **(d) Offline/lifecycle impact:** Async hashing (`bcrypt.hash` / `bcrypt.compare`) avoids blocking the Node event loop during concurrent auth requests.

### [DEPENDENCY RFC] `uuid`
- **(a) Package name & purpose:** `uuid` — Generates RFC-4122 v4 UUIDs for primary keys (`users.id`, `reservations.id`) and server-side fallback identifiers.
- **(b) Required OS permissions:** None.
- **(c) Security & privacy footprint:** Uses Node `crypto.randomBytes` CSPRNG; eliminates predictable sequential integer IDs (reducing IDOR enumeration risk on `/reservations/:id`).
- **(d) Offline/lifecycle impact:** Stateless in-memory ID generation with zero I/O or lifecycle dependencies.

### [DEPENDENCY RFC] `typescript`, `tsx`, `@types/node`, `@types/express`, `@types/cors`, `@types/better-sqlite3`, `@types/jsonwebtoken`, `@types/bcryptjs`, `@types/uuid` (Backend Dev/Build Tooling)
- **(a) Package name & purpose:** TypeScript compiler, `tsx` runner/watcher, and DefinitelyTyped declarations for strict type-safe Node/Express backend development and compilation (`tsc`).
- **(b) Required OS permissions:** None (development/build tooling only).
- **(c) Security & privacy footprint:** Compile-time type safety reduces runtime type-coercion bugs; `tsx` is used only for local dev execution, while compiled JS (`dist/`) is produced via `tsc`.
- **(d) Offline/lifecycle impact:** Zero production runtime footprint when running compiled `dist/index.js`.

### [DEPENDENCY RFC] `cloudflared` (Dev-only tunnel, run via `npx`, NOT an app dependency)
- **(a) Package name & purpose:** `cloudflared` (npm wrapper around Cloudflare's tunnel binary) — exposes the local Express API on a temporary public HTTPS URL (`*.trycloudflare.com`) so a physical phone on any WiFi/cellular network can reach it without LAN IP configuration. Launched by `scripts/dev-tunnel.mjs`; never bundled into the mobile app and not in any `package.json`.
- **(b) Required OS permissions:** None beyond outbound network. Needs no inbound firewall rule (the tunnel connects outward).
- **(c) Security & privacy footprint:** Quick tunnels publish the API to the public internet at an unguessable, ephemeral URL that dies when the process stops. API still requires JWT on protected routes; `JWT_SECRET` must be set. Downloads a third-party binary on first run. Use for local development/demo only, never production.
- **(d) Offline/lifecycle impact:** None on the app. The URL changes every run, so the script injects it as `EXPO_PUBLIC_API_URL` at Metro start; the app's existing offline SQLite/outbox fallback is unchanged. The script terminates the tunnel, API and Expo child processes on exit.

### [DEPENDENCY RFC] `expo-blur`
- **(a) Package name & purpose:** `expo-blur` — Provides the native `BlurView` used by the shared `<GlassCard>` component to render frosted-glass (glassmorphic) surfaces for the Parkiate "Noche Managua" / "Día Claro" visual identity.
- **(b) Required OS permissions:** None.
- **(c) Security & privacy footprint:** Pure presentation module. No network access, no storage, no data collection, and it never touches reservation, plate, or token data (it only blurs pixels behind a view). First-party Expo SDK module.
- **(d) Offline/lifecycle impact:** None offline. No subscriptions, timers, or listeners, so nothing to dispose; the native view is torn down with its parent on unmount. Falls back to a layered translucent surface when the blur is unavailable.

### [DEPENDENCY RFC] `react-native-safe-area-context` (declared as a direct dependency; already installed transitively via `expo-router`)
- **(a) Package name & purpose:** `react-native-safe-area-context` — Exposes device safe-area insets (notch, status bar, home indicator, landscape side cutouts) so screens stay usable in portrait and landscape. Already a required peer of `expo-router`; this entry only promotes it to an explicit dependency so app code does not import an undeclared package.
- **(b) Required OS permissions:** None.
- **(c) Security & privacy footprint:** Reads window inset geometry only. No network, storage, or personal data. First-party Expo-recommended module.
- **(d) Offline/lifecycle impact:** None offline. Inset listeners are managed by the library's provider and are removed on unmount. No new package is downloaded beyond the version Expo already resolved.

### [DEPENDENCY RFC] `expo`, `react`, `react-native` (Core Framework — retroactive entry)
- **(a) Package name & purpose:** `expo` (SDK runtime, Metro config, native module host), `react` (UI reconciler), `react-native` (native view layer). Foundation of the cross-platform app generated with `create-expo-app`.
- **(b) Required OS permissions:** None by themselves. Every permission is declared per feature module (location, secure store, etc.), each with its own RFC above.
- **(c) Security & privacy footprint:** No telemetry or data collection added by app code. Release builds ship Hermes bytecode (not plain JS) and contain no API secrets; the only configurable value is the public API base URL.
- **(d) Offline/lifecycle impact:** Hosts the lifecycle model used by the MVVM hooks (mount/unmount cleanup, `AppState`, rotation handled without activity recreation). Fully usable offline once installed.
- **Note:** logged retroactively during the pre-submission audit; these packages were part of the project scaffold before the RFC protocol file was created.

### [DEPENDENCY RFC] `expo-status-bar` (retroactive entry)
- **(a) Package name & purpose:** `expo-status-bar` — sets the status-bar icon style (dark icons on the light Parkiate theme).
- **(b) Required OS permissions:** None.
- **(c) Security & privacy footprint:** Presentation only; no network, storage, or personal data.
- **(d) Offline/lifecycle impact:** None; no subscriptions or timers.
- **Note:** logged retroactively during the pre-submission audit.
