# SafeWatch – Real-Time Crime Reporting System

SafeWatch is a full-stack MERN civic safety and crime reporting platform built as an Individual Capstone Project. Citizens can submit incident reports with map locations and media evidence—either under their account or anonymously with a one-time tracking ID—while administrators moderate submissions and local authorities respond on a live map in real time.

> **Academic Demonstration Notice:** SafeWatch is an academic demonstration platform and **not** an official emergency reporting service. For immediate emergencies, please contact local emergency services (`100` / `112`).

## Live Demo

- **Website:** https://safewatch-chi.vercel.app
- **API health check:** https://real-time-crime-reporting.onrender.com/api/health
- **Try it without an account:** open `/track` and enter the demo ID `SW-7K2P9Q`, or file an anonymous report on `/report`.
- The API runs on a free host that sleeps when idle, so the first request after a quiet period can take up to a minute.

---

## Key Features

- **Role-Based Access Control (Citizen, Authority, Admin)** backed by JWT authentication and `bcrypt` password hashing.
- **Anonymous Reporting & Privacy First:**
  - Logged-out or anonymous submissions store `reporter: null` and never save reporter IP addresses.
  - Generates a cryptographically random `SW-XXXXXX` tracking ID, stores only its SHA-256 hash (`trackingTokenHash`), and shows the raw ID once.
  - Strips EXIF GPS/camera metadata from uploaded JPG/PNG photos with `sharp` before storage (Cloudinary or local fallback).
  - Reporters see status timestamps and rejection reasons without exposing internal authority notes or staff names.
- **Interactive Maps (Leaflet + OpenStreetMap):**
  - 3-step Report Incident wizard with draggable map pin, **Use my location** GPS, and address search.
  - Public verified incident map (approximate rounded coordinates for privacy) + **Near me** `$near` geospatial radius search (`1`, `5`, `10` km).
  - Authority Live Map with zoom-based marker clustering, heatmap intensity toggle, live incident pulse, and multi-criteria filtering.
- **Real-Time Alerts (Socket.IO):**
  - Instant notifications to `admins` on new submissions, to `authorities` on report approval (`incident:new`), and to reporters / anonymous tracking rooms (`report:statusUpdated`).
- **Admin Moderation & Analytics:**
  - Review queue (`Approve`, `Reject` with required reason, `Flag as Spam`), all-incidents table with delete, user/authority account management, category management, and analytics charts.

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, Redux Toolkit + RTK Query, React Router, Leaflet & React-Leaflet, Socket.IO Client, Lucide Icons
- **Backend:** Node.js, Express 5, MongoDB & Mongoose 9 (`2dsphere` geospatial index), Socket.IO, Multer, Sharp, Cloudinary, Helmet, Express Rate Limit, JWT, bcryptjs
- **Testing:** Node.js native test runner + Supertest

---

## Project Structure

```text
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── app/             # Redux store
│   │   ├── components/      # Reusable UI (MapView, MediaUploader, StatusTimeline, etc.)
│   │   ├── features/        # authSlice, notificationsSlice, RTK Query baseApi
│   │   ├── hooks/           # useSocket real-time synchronization
│   │   ├── layouts/         # PublicLayout, DashboardLayout
│   │   ├── pages/           # Public, Citizen, Authority, and Admin screens
│   │   └── utils/           # Constants, colors, formatting helpers
│   └── vercel.json          # SPA rewrite config for Vercel
├── server/                  # Express + Socket.IO backend
│   ├── controllers/         # auth, category, report, admin, notification
│   ├── middleware/          # protect, authorize, optionalAuth, rateLimiter, errorHandler
│   ├── models/              # User, Category, Report, StatusHistory, Notification
│   ├── routes/              # REST API routes
│   ├── tests/               # Integration tests (node:test + supertest)
│   ├── utils/               # trackingId hash, media upload + EXIF strip, socket & notify
│   ├── app.js               # Express app factory
│   ├── index.js             # HTTP server + MongoDB + Socket.IO entrypoint
│   └── seed.js              # Categories, staff accounts, and 50 sample Kochi reports
└── README.md
```

---

## Local Setup

### 1. Backend (`server/`)

```bash
cd server
npm install
cp .env.example .env
```

Fill in `server/.env`:
- `MONGO_URI`: MongoDB Atlas connection string
- `JWT_SECRET`: long random secret string
- `CLIENT_URL`: `http://localhost:5173`
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` and `SEED_AUTHORITY_EMAIL` / `SEED_AUTHORITY_PASSWORD`, and `SEED_CITIZEN_PASSWORD` (all required to run `npm run seed`)
- `CLOUDINARY_*` (optional; falls back to local `server/uploads/` if omitted)

Seed default categories, accounts, and 50 sample Kochi incidents:
```bash
npm run seed
```

Start the API + Socket.IO server:
```bash
npm run dev
```

Run backend integration tests (isolated `safewatch_test` database):
```bash
npm test
```

### 2. Frontend (`client/`)

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

For production build:
```bash
npm run lint
npm run build
```

---

## Demo Walkthrough

- **Admin & Authority logins:** Configured via `SEED_ADMIN_EMAIL` / `SEED_AUTHORITY_EMAIL` in `server/.env`.
- **Sample Citizen login (seeded):** `citizen@safewatch.test` with the password you set in `SEED_CITIZEN_PASSWORD` in `server/.env` (or register any new citizen on `/register`).
- **Sample Anonymous Tracking ID (seeded):** `SW-7K2P9Q` on `/track`.

Suggested 5-minute demo: report anonymously on `/report` → open the tracking link in a second tab → approve it as admin → move it to *In Progress* as authority → watch the tracking page update live.

---

## Quality Checks

| Check | Command | Result |
|---|---|---|
| Backend integration tests (auth, roles, privacy, uploads, workflow, geo search, rate limits) | `cd server && npm test` | 8 / 8 passing |
| Frontend lint | `cd client && npm run lint` | clean |
| Frontend production build | `cd client && npm run build` | passes (pages are lazy-loaded) |

Tests run against a separate `safewatch_test` database and never touch your real data.

---

## REST API Overview

| Group | Method & Endpoint | Access | Purpose |
|---|---|---|---|
| Health | `GET /api/health` | Public | Server health check |
| Auth | `POST /api/auth/register` | Public | Register citizen account |
| Auth | `POST /api/auth/login` | Public | Login and receive JWT |
| Auth | `GET /api/auth/me` · `PATCH /api/auth/me` | Protected | Current user profile |
| Categories | `GET /api/categories` | Public | List active categories |
| Categories | `POST /api/categories` · `PATCH /api/categories/:id` | Admin | Create or update/toggle category |
| Reports | `POST /api/reports` | Public / Optional Auth | Submit named or anonymous report (5/hr rate limit) |
| Reports | `GET /api/reports/public` | Public | Paginated & filtered verified reports (approx. location) |
| Reports | `GET /api/reports/nearby` | Public | Geospatial `$near` query (`1`, `5`, `10` km) |
| Reports | `GET /api/reports/track/:trackingId` | Public | Track anonymous report by `SW-XXXXXX` |
| Reports | `GET /api/reports/my` | Protected | Citizen's own named reports |
| Reports | `GET /api/reports` | Authority | Filter/search/sort verified incidents |
| Reports | `GET /api/reports/:id` | Protected (role/owner scoped) | Incident detail & status timeline |
| Reports | `PATCH /api/reports/:id/status` | Authority | Update `approved` → `in_progress` → `resolved` |
| Admin | `GET /api/admin/reports` | Admin | List all reports + status counts |
| Admin | `PATCH /api/admin/reports/:id/review` | Admin | Approve, reject (with reason), or flag as spam |
| Admin | `DELETE /api/admin/reports/:id` | Admin | Delete report and history |
| Admin | `GET /api/admin/stats` | Admin | Aggregated counts and 14-day trend |
| Admin | `GET /api/admin/users` · `POST /api/admin/users` · `PATCH /api/admin/users/:id/toggle` | Admin | Manage users & create authority accounts |
| Notifications | `GET /api/notifications` · `PATCH /api/notifications/:id/read` · `PATCH /api/notifications/read-all` | Protected | User notifications |

---

## Deployment

The live demo runs entirely on free plans:

| Part | Service | Address |
|---|---|---|
| Website (React) | Vercel | https://safewatch-chi.vercel.app |
| API + live updates (Express, Socket.IO) | Render | https://real-time-crime-reporting.onrender.com |
| Database | MongoDB Atlas | database `safewatch` |
| Photos | Cloudinary | folder `safewatch/reports` |

**Website (Vercel)**
- Root directory `client`, framework Vite, build command `npm run build`, output `dist`.
- Environment variables: `VITE_API_URL` (`https://<render-app>/api`) and `VITE_SOCKET_URL` (`https://<render-app>`).
- `client/vercel.json` sends every route to `index.html`, so page refreshes work.

**API (Render)**
- Root directory `server`, build command `npm install`, start command `npm start`, health check path `/api/health`.
- Environment variables: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (the Vercel address, no trailing slash) and the three `CLOUDINARY_*` values.
- The server refuses to start if `MONGO_URI` or `JWT_SECRET` is missing, and it only accepts browser requests from `CLIENT_URL`.

**Good to know**
- The free Render server sleeps when idle, so the first request can take up to a minute.
- Free hosts wipe local files on restart, so production photos use Cloudinary. The local `server/uploads/` fallback is for development only.
- Seed the database once with `npm run seed`. `--reset` is blocked when `NODE_ENV=production`.
- Secrets live only in environment settings and the git-ignored `server/.env`. Only `.env.example` files with placeholders are in the repository.
