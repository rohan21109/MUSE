# Muse

Muse is a free, ad-free, open-source music workstation and streaming player built from the ground up as a modular TypeScript monorepo. It preserves a crisp Neo-Brutalist UI layout with full-height collapsible/resizable sidebars, OKLCH themes, Web Audio EQ, multi-provider streaming, synced lyrics, listening analytics, LAN remote control, and an MCP HTTP endpoint.

## Workspace Architecture

- `packages/core` (`@muse/core`) — Domain types, Zod validation schemas, LRC lyrics parser, duration/artwork helpers, track fingerprinting.
- `packages/themes` (`@muse/themes`) — OKLCH Neo-Brutalist theme system (`Default`, `Aurora`, `Ember`, `Lagoon`, `Moss`, community store themes, and custom CSS themes) with light & dark modes.
- `packages/ui` (`@muse/ui`) — Reusable React 19 + Tailwind CSS v4 component library (`PlayerShell`, `PlayerWorkspace`, `PlayerBar`, `Card`, `TrackTable`, `QueuePanel`, `Mosaic`, `Tabs`, `Dialog`, `Popover`, etc.).
- `packages/audio` (`@muse/audio`) — Web Audio API engine (`MuseAudioEngine`) with a 10-band parametric Equalizer, presets, gain control, and built-in offline ambient synth fallback.
- `apps/server` (`@muse/server`) — Express backend providing Range-capable stream CORS proxy (`/api/stream/proxy`), local music library scanning (`/api/local/*`), Audius/iTunes/LRCLIB/Muse Studio providers, persistent JSON storage, Muse Jam remote control (`/remote`, SSE), and MCP endpoint (`/mcp`).
- `apps/web` (`@muse/web`) — Vite + React + Zustand + TanStack Query frontend implementing Dashboard, Search, Artist, Album, Favorites, Playlists & Folders, History & Stats, Synced Lyrics, Sources, and Preferences.

## Getting Started

```bash
npm install
npm run dev
```

- Web App: `http://localhost:5173`
- Backend API & Muse Jam Remote: `http://127.0.0.1:4175/remote`
- MCP Endpoint: `http://127.0.0.1:4175/mcp`

## Scripts

```bash
npm run dev          # Start server + Vite web client concurrently
npm run type-check   # Run TypeScript checks across all workspaces
npm test             # Run Vitest unit & integration tests
npm run build        # Type-check and build server + web client
```

---

Built for personal use by **Rohan Prasad** (`rohan21109`).
