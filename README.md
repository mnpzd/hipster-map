# Hipster Map

A single-page map application for saving and managing places. Built with React + TypeScript + Vite + Leaflet.

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [pnpm](https://pnpm.io/) package manager

## Setup

```bash
# 1. Install dependencies
pnpm install

# 2. (Optional) Configure backend
# Copy .env.example and set VITE_API_URL to your backend server:
#   VITE_API_URL=http://127.0.0.1:3000/api
# Leave empty (default) for offline mode with mock data.

# 3. Start dev server
pnpm dev
# Opens at http://127.0.0.1:5173/
```

## Backend (PostgreSQL)

The app supports two modes:

| Mode | VITE_API_URL | Behavior |
|---|---|---|
| **Mock (default)** | Empty or unset | All data stored in browser localStorage. Demo user: `demo@hipster-map.local` / `demo123456` |
| **Real backend** | `http://.../api` | Fetch requests to a PostgreSQL-backed API. Server migration plans are in `PLAN-migration-server.md` |

## Build

```bash
pnpm build
```

Output goes to `dist/`.

## Structure

```
src/
  types.ts            — Place, User, AuthState types
  main.tsx            — Entry point with AuthProvider
  App.tsx             — Main layout (map + sidebar + modal)
  index.css           — CSS tokens, layout, components
  components/         — MapView, PlaceList, PlaceFormModal, LoginPage
  context/            — AuthContext
  hooks/              — usePlaces (CRUD hook)
  lib/api/            — API client + mock server
  assets/             — Map marker PNGs
```

## Key Features

- Interactive Leaflet map with custom styled tiles (sepia/hue filter)
- Markers: custom PNG icon, green highlight for selected place
- Sidebar place list with note preview
- Add / edit / delete places via modal
- Authentication (login / register) with token-based auth; user name shown in header pill (`on-surface` color)
- Works offline with mock server (localStorage persistence)

## Notes

- No categories, no mobile support, no automated tests (per project requirements)
- Hard shadows only — no soft shadows / blur / glassmorphism
- Layout: map 2fr, list 1fr, gap 16px
