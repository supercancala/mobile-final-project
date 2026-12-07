# Parkiate

**Offline-first parking reservations for Managua, Nicaragua.** Browse malls, stadiums and universities, reserve a parking zone for a specific date and time, and show a QR pass at the gate. It keeps working with no connection and syncs when the network returns.

Final capstone for **COP3655 – Cross-Platform Mobile Application Development**. The UI is in Spanish.

---

## Why it exists

Finding parking at malls, stadiums and universities in Managua is stressful, and mobile data is weakest where the lots are: basements, crowds, events. Parkiate writes every reservation to an encrypted local database first, queues it, and reconciles with the server once the network is back, without creating duplicates.

## Features

- **Explore** venues with search, filters, live availability and distance (GPS).
- **Interactive map** with price pins and preview cards.
- **Book a zone**: choose zone, **arrival date and time** (15-minute slots, up to 14 days ahead), duration, and plate.
- **Saved plates** in a dropdown (encrypted, per user, max 5).
- **QR pass** for each reservation, available offline.
- **My reservations** with sync status (Pending / Synced) and cancel.
- **Honest offline mode**: a bottom "Sin conexión" strip appears only when the phone has no network *or* the API is unreachable.
- **Developer tools** in the menu: network-loss simulator, manual sync, and a Security Inspector that shows raw ciphertext next to the decrypted value.

## Tech stack

| Layer | Technology |
|---|---|
| App | Expo SDK 58, React Native 0.88, React 19, TypeScript (strict), expo-router |
| Local data | expo-sqlite (encrypted sensitive fields), expo-secure-store (Keychain / Keystore) |
| Hardware API | expo-location (GPS, foreground only) |
| UI | expo-blur (glass cards), react-native-maps, react-native-svg, react-native-qrcode-svg |
| Connectivity | @react-native-community/netinfo plus an API health probe |
| API | Node.js, Express, better-sqlite3, JWT, bcryptjs |

Every package is justified in [`DEPENDENCIES_RFC.md`](DEPENDENCIES_RFC.md) before installation.

## Architecture

Strict **MVVM**. The rules are in [`CLAUDE.md`](CLAUDE.md) (mirrored in `GEMINI.md`).

```
View (app/**, src/components/**)        pure presentation, no I/O
   │ binds to
ViewModel (src/viewmodels/use*.ts)      state: LOADING | SUCCESS | ERROR | OFFLINE
   │ calls
Repository (src/repositories)           network call, try/catch, SQLite fallback
   │ uses
Services (src/services)                 DatabaseService, SyncService, SecurityService, LocationService
```

```
.
├── parkiate-app/            Expo / React Native client
│   ├── app/                 Screens (file-based routes)
│   └── src/
│       ├── components/      Reusable UI (glass cards, tab bar, pickers...)
│       ├── viewmodels/      One hook per screen
│       ├── repositories/    Remote-first with local fallback
│       ├── services/        SQLite, sync queue, crypto, location
│       ├── utils/           Deep-link guard, display and time helpers
│       ├── i18n/es.ts       All Spanish copy and error translation
│       └── theme/           Colors and spacing tokens
├── parkiate-api/            Express + SQLite REST API
├── scripts/dev-tunnel.mjs   One-command dev launcher (API + tunnel + Expo)
├── SECURITY.md              Security and KeyStore audit
├── DEFENSE.md               Final-defense guide and demo script
└── DEPENDENCIES_RFC.md      Dependency RFC log
```

### How offline writes work

1. The user taps **Confirmar Reserva**.
2. The plate, QR token and queued payload are encrypted (AES-256-GCM, key in the Keystore).
3. One SQLite transaction inserts the reservation (`PENDING`) and a `sync_queue` row.
4. The pass is shown immediately, with no network needed.
5. `SyncService` flushes the queue in FIFO order: when booking, when the network returns, when the app foregrounds, and on manual sync. Each item is sent with an `Idempotency-Key`, so retries never create duplicates.

### Screen states

Every screen exposes `LOADING`, `SUCCESS`, `ERROR` or `OFFLINE`. A failed network call never crashes a screen. It falls back to SQLite and shows `OFFLINE`.

## Getting started

### Requirements

- Node.js 22 or newer
- A phone with **Expo Go**, or an Android emulator / iOS simulator
- Optional: nothing else. The tunnel is fetched on demand with `npx`.

### 1. Install

```powershell
cd parkiate-api;  npm install
cd ..\parkiate-app; npm install --force
```

`--force` is needed because of a known `react-dom` / `react` peer-dependency conflict. Do **not** use `--legacy-peer-deps`: it prunes `expo-linking` and the bundle fails.

### 2. Configure the API (optional)

Copy `.env.example` to `.env` (repo root or `parkiate-api/`):

```
JWT_SECRET=<long random string>
PORT=3000
```

If `JWT_SECRET` is empty, the server generates an ephemeral one each run (sessions end on restart). `.env` is git-ignored.

### 3. Run everything with one command

```powershell
node scripts/dev-tunnel.mjs
```

This starts the API, opens a Cloudflare quick tunnel, waits until it answers, then starts Expo with the tunnel URL. Scan the QR code with Expo Go. API logs go to `.dev-logs/api.log`:

```powershell
Get-Content .dev-logs/api.log -Wait
```

### Or run the pieces yourself

```powershell
# terminal 1: API
cd parkiate-api; npm run dev

# terminal 2: app
cd parkiate-app; npm start
```

The app finds the API automatically: `EXPO_PUBLIC_API_URL` if set, otherwise the Metro host on port 3000, otherwise `localhost`. To force a URL:

```powershell
$env:EXPO_PUBLIC_API_URL = "https://your-tunnel.trycloudflare.com"; npm start
```

Quick-tunnel URLs change on every restart.

### Useful scripts

| Where | Command | Purpose |
|---|---|---|
| `parkiate-app` | `npm run typecheck` | Strict TypeScript check |
| `parkiate-app` | `npx expo export --platform android` | Verify the production bundle builds |
| `parkiate-api` | `npm run typecheck` | Strict TypeScript check |
| `parkiate-api` | `npm run build` / `npm start` | Compile and run the API |

## API reference

Base URL is the API host. All bodies are JSON. Protected routes need `Authorization: Bearer <jwt>`.

| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/health` | no | Liveness check (used by the app's reachability probe) |
| POST | `/auth/signup` | no | Create an account |
| POST | `/auth/login` | no | Log in, receive a JWT |
| GET | `/venues` | no | Venues with zones, prices and live availability |
| GET | `/reservations` | yes | The user's reservations |
| POST | `/reservations` | yes | Create a reservation. Send `Idempotency-Key`. Body: `venueId`, `zoneId`, `licensePlate`, `hours`, `startTime` (ISO) |
| PATCH | `/reservations/:id/cancel` | yes | Cancel a reservation and free the spot |

Notes:
- `startTime` must be a valid ISO date, no more than 24 hours in the past (queued offline bookings may sync late) and no more than 31 days ahead. If omitted, it defaults to now.
- Replaying the same `Idempotency-Key` returns the original reservation (`idempotentReplay: true`).
- `409` means no spots remain in that zone.
- Responses are sent with `Cache-Control: no-store` and no ETag, so the app never receives a bodiless `304`.

## Security summary

- Session token and AES key live only in the iOS Keychain / Android Keystore (`expo-secure-store`).
- License plate, pass token and queued outbox payload are encrypted before SQLite. Saved plates are encrypted too.
- No secrets in the app bundle. The JWT secret exists only on the server.
- Deep-link parameters pass a strict allowlist (`^[A-Za-z0-9-]{4,36}$`) before any lookup.
- All SQL is parameterized. Android backups are disabled.
- Pricing, availability and auth are enforced on the server.

Known limits (not whole-database encryption, no certificate pinning, no root detection, open dev CORS) are documented in [`SECURITY.md`](SECURITY.md).

## Demo script (about 3 minutes)

1. **Online:** open Explorar, then the map, and tap a price pin.
2. **Drop the network:** menu → *Simular Caída de Red*. The "Sin conexión" strip appears.
3. **Book offline:** pick a zone, an arrival date and time, enter plate `M 245-890`, confirm. The QR pass opens instantly.
4. **Persistence:** *Mis Reservas* shows it as "Pendiente de envío". Force-close and reopen the app. It is still there.
5. **Encryption:** menu → *Inspector de Seguridad* shows ciphertext next to the decrypted value.
6. **Reconnect:** switch the simulation off. The badge turns to "Sincronizada".
7. **Server proof:** `.dev-logs/api.log` shows a single `POST /reservations … -> 201`.

The full defense guide, with whiteboard diagrams and hard questions, is in [`DEFENSE.md`](DEFENSE.md).

## Venue images

Venue photos are loaded from `parkiate-app/assets/venues/`. The current files are placeholders. Replace them, keeping the same file names:

`venue-galerias.jpg`, `venue-metrocentro.jpg`, `venue-polideportivo.jpg`, `venue-estadio.jpg`, `venue-uam.jpg`

## Troubleshooting

| Symptom | Fix |
|---|---|
| "No pudimos conectarnos con Parkiate" | API not running or the tunnel URL changed. Restart `node scripts/dev-tunnel.mjs` and rescan the QR. |
| Always shows "Sin conexión" while online | The API is unreachable from the phone. Check the tunnel and `GET /health`. |
| Prices missing or stale after heavy use | Fully close and reopen the app, then open Explorar once online to refresh the cache. |
| `npm install` fails with ERESOLVE | Use `npm install --force`. |
| Expo QR not visible | Run through `scripts/dev-tunnel.mjs`; API output goes to `.dev-logs/api.log` so it does not scroll the QR away. |
| `JWT_SECRET not set` warning | Set `JWT_SECRET` in `.env`, or ignore it for dev (sessions reset on restart). |

## Project status

Verified: TypeScript strict passes for app and API, and the Android production bundle builds. Do a full manual pass on a real device or emulator before demoing. The API is a development server (open CORS, no rate limiting) and is not production-hardened.

## License

See [`parkiate-app/LICENSE`](parkiate-app/LICENSE).
