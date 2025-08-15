# FocusList — To‑Do (PWA, offline)

A fast, private to‑do list that runs entirely in your browser (localStorage). Installable as a PWA and works offline.

## Quick start
Open `index.html` in any modern browser. For best results, use a simple local web server:
- Python: `python -m http.server 8000`
- Node: `npx serve .`

Then visit `http://localhost:8000`

## Deploy (GitHub Pages)
1. Create a new repo named `focuslist`.
2. Upload all files in this folder.
3. In **Settings → Pages**, set Branch to `main` and folder `/ (root)`.
4. After it builds, your URL will be: `https://<your-username>.github.io/focuslist/`

## Deploy (Vercel / Netlify)
- Vercel: `vercel` in this folder (framework: Other, output: `.`).
- Netlify: drag-and-drop this folder into app.netlify.com.

## Features
- Add, edit, delete tasks
- Priorities, due dates, tags, notes
- Search, filter (Open/Today/Overdue/Done), sort
- Export / import JSON
- Keyboard shortcuts (N, /, Ctrl/Cmd+K, Ctrl/Cmd+E)
- Offline‑first PWA with service worker
- Zero backend, your data stays in your browser

## Files
- `index.html` — UI
- `app.js` — App logic
- `manifest.json` — PWA manifest
- `service-worker.js` — Offline cache
- `icons/` — App icons
