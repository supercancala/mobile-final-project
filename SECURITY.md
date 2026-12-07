# Parkiate — Mobile Security & KeyStore Audit

Scope: the `parkiate-app` binary and its local storage, plus the `parkiate-api` trust boundary.
Mapped to rubric section 4.0 (Red-Team audit) and the grading line *"Documented prevention of binary reverse-engineering and local data theft."*

## 1. Threat model

| Attacker | Goal | Where they look |
|---|---|---|
| Reverser with the APK/IPA | Extract API keys, signing secrets, endpoints | JS bundle, `app.json`, native resources |
| Thief with the unlocked-then-locked phone / a file-system dump | Read plates, pass tokens, session | App sandbox: SQLite file, key-value stores |
| Malicious app / crafted link | Make Parkiate open arbitrary data or screens | Intent filters, `parkiate://` deep links |
| Network observer | Read or replay traffic | Wi-Fi, tunnel |

## 2. Controls and where to verify them

| Threat | Control | Evidence |
|---|---|---|
| Hard-coded secrets | **None exist in the app.** The only configurable value is the public API base URL (`EXPO_PUBLIC_API_URL`), which is an address, not a credential. The JWT signing secret lives only on the server, loaded from `JWT_SECRET` in a git-ignored `.env`. `.env.example` is committed with empty values. | `parkiate-api/src/config.ts`, `.env.example`, `.gitignore`; `git log -p -S"JWT_SECRET="` shows only blank values |
| Token theft | Session JWT, user profile and the AES key are stored only in `expo-secure-store` (iOS Keychain / Android Keystore) with `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY` (not migrated to other devices or backups). Tokens are never written to SQLite. | `src/services/SecurityService.ts` |
| Local database theft | Field-level **AES-256-GCM** (random 256-bit key generated on first launch, held in the Keystore) is applied before writing: license plate, pass/QR token, **and the queued outbox payload** (which contains the plate). Saved plates are encrypted the same way. | `SecurityService.encryptField`, `ParkingRepository.createReservation`, `PlateRepository.ts` |
| Backup extraction | `android.allowBackup = false` so the app sandbox is excluded from Android cloud/ADB backups. | `parkiate-app/app.json` |
| SQL injection | Every query is parameterized (`?` placeholders); no string interpolation in SQL. | `src/services/DatabaseService.ts` (the only `${}` in the file builds a price-label *value* that is passed as a bound `?` parameter, never concatenated into SQL) |
| Deep-link / intent abuse | All route parameters pass a strict allowlist `^[A-Za-z0-9-]{4,36}$` before any lookup (`pass/[id]` and `venue/[id]`). Invalid input never reaches the repository; the pass screen redirects home. | `src/utils/deepLinkGuard.ts`, `app/pass/[id].tsx`, `app/venue/[id].tsx` |
| Binary reverse-engineering | Release builds ship **Hermes bytecode** (`.hbc`), not readable JS. Because no secret is embedded, there is nothing of value to recover; business rules that matter (pricing, availability, idempotency, auth) are enforced server-side. | `npx expo export` output; server routes in `parkiate-api/src/routes` |
| Secret isolation / dynamic routing | The app resolves its API host at runtime (env override, otherwise derived from the dev server, otherwise localhost) instead of a baked-in production key; production is intended to sit behind a proxy URL supplied at build time. | `getApiBaseUrl()` in `src/services/SyncService.ts` |
| Replay / duplicate writes | Every queued mutation carries an `Idempotency-Key`; the server returns the original result instead of creating duplicates. | `SyncService.flushSyncQueue`, `parkiate-api/src/routes/reservations.ts` |
| Location privacy | Foreground-only, one-shot position read, no background tracking, graceful fallback if denied; iOS usage string declared in Spanish. | `src/services/LocationService.ts`, `app.json` plugin config |
| Supply chain | Every package is justified in a `[DEPENDENCY RFC]` entry (permissions, privacy, lifecycle) before install. | `DEPENDENCIES_RFC.md` |

## 3. Red-team checklist (commands you can run live)

```powershell
# 1. No secrets in source (expect no hits besides docs/config names)
git grep -nEi "api[_-]?key|secret|password\s*=|BEGIN (RSA|PRIVATE)" -- parkiate-app/src parkiate-app/app
# 2. SQL is parameterized (every query uses ? placeholders; the one ${} is a bound value, not SQL)
git grep -n '\${' -- parkiate-app/src/services/DatabaseService.ts
# 3. Views never touch storage or network
git grep -nE "expo-sqlite|expo-secure-store|fetch\(|Repository|SyncService" -- parkiate-app/app parkiate-app/src/components
# 4. The in-app Security Inspector (menu) shows ciphertext in SQLite next to decrypted view-model data
```

## 4. Known limitations (state these before the auditor does)

- **Not whole-database encryption.** Sensitive/PII fields are encrypted individually. Non-sensitive data (public venue catalogue, prices, status) is plain SQLite. Roadmap: SQLCipher via the `expo-sqlite` `useSQLCipher` plugin option (needs a dev/production build, not Expo Go).
- **No certificate pinning and no root/jailbreak detection.** Both need native modules (RFC required). Mitigation today: HTTPS in any non-local deployment, short-lived server-signed JWTs.
- **JS obfuscation / R8 shrinking not enabled.** Hermes bytecode raises the bar but is decompilable; this is acceptable only because no secret ships in the binary.
- **Development uses HTTP on the LAN / HTTPS via a quick tunnel.** Production must terminate TLS.
- **Server hardening is out of scope of the mobile audit** (CORS is open for development; add rate limiting before real deployment).
