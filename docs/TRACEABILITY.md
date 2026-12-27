# Tessera Traceability Matrix

| Family | Implementation | Test / Gate |
| --- | --- | --- |
| `NAME` | `README.md`, `.atelier.json` (Inspired by + CC0/MIT licenses) | `scripts/check-hygiene.mjs` |
| `UI` | `src/web/index.html`, `src/web/styles.css` | `tests/e2e/app.spec.mjs` (3 viewports + axe AA) |
| `INFO` | Top-right `.info-btn` on every module + Escape close | `tests/e2e/app.spec.mjs` |
| `DATA` | `localStorage` draft, PNG/JSON/Tiled `.tmj` export, Remix `?d=`, D1/R2 bindings | `tests/unit/tessera.test.mjs` |
| `SHARE` | `/s/<id>` OG HTML + `/og/<id>.png` real 1200×630 isometric diorama PNG | `tests/unit/tessera.test.mjs`, `scripts/smoke.mjs` |
| `PAGES` | `.github/workflows/pages.yml` + GH Pages banner | Live HTTP 200 check |
| `SENS` | `PairingRoom` DO + KV + `/api/v1/pairing` | Worker + DO + KV |
| `LOGO` | 3×3 mosaic SVG logo with `prefers-reduced-motion: reduce` | `tests/e2e/app.spec.mjs` |
| `PERF` | Vite build + 200 KB gz budget gate | `npm run check:budget` |
| `CF` | `wrangler.jsonc` (real D1 `tessera-db`, R2 `tessera-media`, KV `TESSERA_KV`, DO `PairingRoom`) | Live deploy + `scripts/smoke.mjs` |
| `PRIV` | `/privacy` & `/terms` routes (discloses Google login, cookies, sensors, `actor_kind`) | Worker routes |
| `TEST` | `tests/unit/tessera.test.mjs`, `tests/e2e/app.spec.mjs`, `scripts/smoke.mjs` | `npm run check && npm run test:e2e` |
| `HYG` | `scripts/check-hygiene.mjs` + `secret-shield` | Pre-commit + CI |
| `MCP` | `src/mcp/server.js` (8 tools), `scripts/mcp-stdio.mjs`, `server.json`, `glama.json`, `gemini-extension.json`, `llms.txt` | `tests/unit/tessera.test.mjs`, `scripts/smoke.mjs` |
| `AGENT` | `src/core/actor.js`, `<link rel="mcp">`, `Accept: text/markdown` / `application/json` negotiation, `/api/v1/stats` | `tests/unit/tessera.test.mjs`, `scripts/smoke.mjs` |
