# Tessera

> 2:1 pixel-locked isometric diorama studio with greybox sculpting, stepped 2.5D water, time-of-day sun rig, craft-audit lens, and Tiled (`.tmj`) export.

Built from [`maximusmaximus/atelier`](https://github.com/maximusmaximus/atelier) brief [`research/2026-12-18-tessera.md`](https://github.com/maximusmaximus/atelier/blob/main/research/2026-12-18-tessera.md).

- **Live App (Cloudflare):** https://tessera.maxinfeld-artshow.workers.dev
- **GitHub Pages Demo:** https://maximusmaximus.github.io/tessera/
- **MCP Endpoint:** https://tessera.maxinfeld-artshow.workers.dev/mcp
- **Agent Handbook:** https://tessera.maxinfeld-artshow.workers.dev/llms.txt

## Inspired by

Ideas only. No code is copied from these repositories.

| Repository | License | Idea taken |
| --- | --- | --- |
| [cayden970207/nb3-pixel-scene-craft](https://github.com/cayden970207/nb3-pixel-scene-craft) | CC0-1.0 + MIT | 3D greybox-to-2:1 isometric pipeline, `(+0,+0)` pixel snapping, and starter ladder (`3×3` → `6×4` → `7×6`). |
| [cayden970207/pixel-barista](https://github.com/cayden970207/pixel-barista) | CC0-1.0 + MIT | Studio workbench uniting isometric tiles, stepped 2.5D pixel water, and Y-sorted props. |
| [ndragun92/gamedev-craft](https://github.com/ndragun92/gamedev-craft) | MIT | Live craft-audit lens checking silhouette readability, seam continuity, and frame-locked motion. |

## For Humans

Open the [Live App](https://tessera.maxinfeld-artshow.workers.dev) or [GitHub Pages Demo](https://maximusmaximus.github.io/tessera/):
- Start on the `3×3` platter or jump to the `6×4` courtyard.
- Scrub the **Greybox / Pixel Split Wipe** slider and switch **Dawn / Sunset / Night** lighting.
- Export PNG, `.tessera.json`, or Tiled-compatible `.tmj`, or share a remixable link.

### Local development & verification

```sh
npm install
npm run check
npm run test:e2e
```

## For AI Agents (MCP & CLI)

```json
{
  "mcpServers": {
    "tessera": { "httpUrl": "https://tessera.maxinfeld-artshow.workers.dev/mcp" }
  }
}
```

```sh
node scripts/mcp-stdio.mjs
node scripts/smoke.mjs https://tessera.maxinfeld-artshow.workers.dev https://maximusmaximus.github.io/tessera/
```

### Tailored MCP Tools

- `tessera_project_iso` — exact integer 2:1 isometric coordinate projection.
- `tessera_audit_craft` — silhouette, seam continuity, and frame-sync audit.
- `tessera_export_tiled` — export reusable Tiled `.tmj` JSON without a browser.
- Plus `tessera_info`, `tessera_list_presets`, `tessera_validate_recipe`, `tessera_create_draft`, `tessera_export_spec`.

## License

MIT — see [LICENSE](LICENSE).
