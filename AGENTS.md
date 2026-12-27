# AGENTS.md — Tessera

2:1 isometric pixel diorama studio built from [`maximusmaximus/atelier`](https://github.com/maximusmaximus/atelier).

## Commands
- `npm run check` — hygiene, unit tests, Vite build, 200 KB gzip bundle budget.
- `npm run test:e2e` — Playwright 3 viewports + axe WCAG 2.2 AA + `"i"` rule + reduced motion.
- `npm run mcp:stdio` — zero-dep offline stdio MCP server.

## Guardrails
- Keep `src/core/tessera.js:projectIso` strictly integer-snapped `(+0, +0)`.
- Never skip, weaken, or delete tests (`TEST-2`).
