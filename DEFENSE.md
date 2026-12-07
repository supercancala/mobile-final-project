# Parkiate — Final Defense Guide (COP3655)

## 0. The 45-second pitch

> In Managua, finding parking at malls, stadiums and universities is stressful, and mobile data is unreliable exactly where lots are (basements, crowds). **Parkiate lets a driver browse parking, reserve a zone and show a QR pass — and keeps working with zero connectivity.** Every reservation is written to an encrypted local database first, queued, and reconciled with the server when the network returns, without duplicates.

## 1. Rubric map

| Criterion (weight) | What we claim | Evidence | Show it live |
|---|---|---|---|
| **Navigation graph & screen states (25%)** | Every screen binds to a ViewModel exposing `LOADING \| SUCCESS \| ERROR \| OFFLINE`; Views are pure presentation. | `src/models` (`ScreenStatus`); `src/viewmodels/use*ViewModel.ts`; `app/_layout.tsx` (auth guard); `CLAUDE.md` rule 1 | Skeleton cards (LOADING) → list (SUCCESS) → toggle offline (OFFLINE) → bad venue id (ERROR) |
| **Offline sync & memory safety (20%)** | Writes hit SQLite first and enqueue to `sync_queue`; flush is FIFO with idempotency keys; every subscription/timer/request is released on unmount, background and rotation. | `ParkingRepository.createReservation`, `DatabaseService.saveBookingAndEnqueue`, `SyncService.flushSyncQueue`; cleanup in each ViewModel `useEffect` | Section 4 demo + rotate phone mid-load, background the app |
| **Mobile security & KeyStore audit (25%)** | JWT + AES-256 key in Keychain/Keystore; plate, pass token and outbox payload encrypted before SQLite; deep-link allowlist; no secrets in binary. | **`SECURITY.md`**, `SecurityService.ts`, `deepLinkGuard.ts`, `DEPENDENCIES_RFC.md` | Menu → *Inspector de Seguridad* (ciphertext vs decrypted) |
| **Functional community solution (20%)** | Polished Spanish app: search, filters, map with price pins, booking, QR pass, saved plates, reservations history. Hardware API: **GPS** (distance to each venue). | App itself; `LocationService.ts` | Full flow in section 4 |
| **Live defense & offline drop (10%)** | Simulate network loss, keep working, explain persistence. | Section 4 script | Menu → *Simular Caída de Red* |
| **Constitution / RFC (section 3.0, 5.0)** | Root `CLAUDE.md` + `GEMINI.md`; one `[DEPENDENCY RFC]` per package. | `CLAUDE.md`, `GEMINI.md`, `DEPENDENCIES_RFC.md` | Open the files |

## 2. Whiteboard 1 — screen state machine

```
              ┌───────────── subscribeConnectivity ─────────────┐
              ▼                                                  │
   mount ─► LOADING ──fetch ok──► SUCCESS ◄──network back────── OFFLINE
              │                      │  ▲                         ▲
              │                      │  └────── pull-to-refresh   │
              │                      └──── network lost / API down┘
              └──fetch fails & no cache──► ERROR ──retry──► LOADING
                (fetch fails WITH cache ─► OFFLINE, shows cached data)
```
Rule: **a failed network call never crashes a screen** — it degrades to OFFLINE using SQLite.

## 3. Whiteboard 2 — write path (the heart of offline-first)

```
 Tap "Confirmar Reserva"
        │
        ▼
 ViewModel validates plate ──► ParkingRepository.createReservation
        │
        ├─1─► AES-256-GCM encrypt plate + QR token + outbox payload   (key in Keystore)
        ├─2─► ONE SQLite transaction: INSERT reservation (PENDING) + INSERT sync_queue
        ├─3─► UI shows the pass immediately            ◄── works with zero network
        │
        ▼
 SyncService.flushSyncQueue (on: booking, network back, app foregrounded, "Sincronizar ahora")
        │  FIFO, each item: POST /reservations + Idempotency-Key + Bearer JWT
        ├─ 2xx ─► mark SYNCED, store server id, delete queue row
        ├─ 5xx / timeout ─► retry_count++, stop, keep item (nothing lost)
        └─ server replays same Idempotency-Key ─► returns original, no duplicate
```

## 4. Live offline-drop script (about 3 minutes)

1. **Online baseline.** Open Explore, show venues, open the map, tap a price pin.
2. **Drop the network.** Menu (☰) → switch on *Simular Caída de Red*. Say: *"This flips the same code path a real loss triggers; I can also use airplane mode."* The dark **"Sin conexión"** strip appears at the bottom.
3. **Keep working.** Book a zone, enter plate `M 245-890`, confirm. A pass with QR opens instantly with the message that it was saved on the phone.
4. **Show persistence.** *Mis Reservas*: the ticket has the amber **"Pendiente de envío"** badge. Force-close and reopen the app: it is still there (SQLite + Keystore).
5. **Prove it is encrypted.** Menu → *Inspector de Seguridad*: left panel is the raw SQLite ciphertext, right panel is the same record decrypted in the ViewModel.
6. **Reconnect.** Switch the simulation off (or *Sincronizar Ahora*). Strip shows "Sincronizando…", badge turns green **"Sincronizada"**.
7. **Show the server saw it once.** Server log (`.dev-logs/api.log`): `POST /reservations … [Idempotency-Key: …] -> 201`. Press sync again: no second reservation.
8. **Lifecycle.** Rotate the phone and background/foreground the app during a load: no crash, state intact, sync re-checks on foreground.

## 5. Hard questions (and honest answers)

- **"Is the whole database encrypted?"** No. Sensitive fields (plate, pass token, queued payload) are AES-256-GCM encrypted individually; the public venue catalogue is plain. Whole-DB encryption (SQLCipher) is the documented next step; it needs a native build.
- **"Where is the key?"** Generated on first launch, stored only in Keychain/Keystore (`AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`). It never touches SQLite or the bundle.
- **"What if I decompile the APK?"** You get Hermes bytecode and a public API address. No secrets exist client-side; pricing, availability, auth and idempotency are enforced on the server.
- **"What stops a malicious deep link?"** An allowlist regex runs before any lookup; invalid ids never reach the repository and the pass screen redirects home.
- **"Two queued bookings for the last spot?"** The server is the authority: it answers 409 and the client keeps the item with an incremented retry count instead of losing it. *(Surfacing a "spot no longer available" notice to the driver is future work.)*
- **"What if the app is killed mid-sync?"** The reservation + queue row were committed in one transaction before any network call; the idempotency key makes the retry safe.
- **"Where is the hardware API?"** GPS via `expo-location`: foreground-only, one-shot, 4-second timeout, falls back to downtown Managua if permission is denied; the permission text is declared in Spanish.
- **"How do you know there are no leaks?"** Every ViewModel aborts its `AbortController` and unsubscribes on unmount; the connectivity service releases its NetInfo listener, AppState listener and probe timer when the last listener leaves; map-marker timers and the skeleton animation clean up on unmount.
- **"How did AI generation stay in bounds?"** The root `CLAUDE.md`/`GEMINI.md` constitution, plus the RFC log: every package was justified before install.

## 6. Do NOT overclaim

- Not whole-database encrypted; no cert pinning; no root detection; no biometrics.
- Verified so far: TypeScript strict passes and the Android bundle builds. Run a full manual pass on your actual device/emulator before the defense.
- The server (open CORS, no rate limiting) is a development server.
- Quick-tunnel URLs change on every restart; start the stack early on defense day.

## 7. Pre-defense checklist

```powershell
cd parkiate-app; npx tsc --noEmit                     # expect no output
cd ..; node scripts/dev-tunnel.mjs                    # API + tunnel + Expo QR (same Wi-Fi as phone)
Get-Content .dev-logs/api.log -Wait                   # second window: the sync proof
git status; git log --oneline -8                      # clean tree, meaningful history
```
- Open Explore once online so venues are cached before you demo offline.
- Bring a second device or emulator as backup; charge the phone.
- Have `SECURITY.md`, `CLAUDE.md` and `DEPENDENCIES_RFC.md` open in tabs.
