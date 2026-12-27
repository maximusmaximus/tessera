import { classifyActor } from "../core/actor.js";
import { createCanvasBuffer, fillRect, fillCircle, hexToRgb, encodePng } from "../core/png.js";
import { APP_META, PRESETS, LIGHTING, auditCraft, projectIso, decodeSharePayload, validateRecipe, createPairingCode, isPairingActive } from "../core/tessera.js";
import { buildTools, handleMcpRpc } from "../mcp/server.js";
import { verifyGoogleIdToken, recordUsage } from "./auth.js";

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, accept, x-atelier-actor, x-agent-client, authorization",
};
const esc = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export class PairingRoom {
  constructor(state) { this.state = state; }
  async fetch(request) {
    const url = new URL(request.url);
    if (request.headers.get("upgrade")?.toLowerCase() === "websocket") {
      const meta = (await this.state.storage.get("session")) || createPairingCode();
      if (!isPairingActive(meta)) return new Response("Pairing expired", { status: 410 });
      await this.state.storage.put("session", meta);
      const [client, server] = Object.values(new WebSocketPair());
      this.state.acceptWebSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }
    if (url.pathname.endsWith("/end") && request.method === "POST") {
      const meta = (await this.state.storage.get("session")) || {};
      meta.ended = true;
      await this.state.storage.put("session", meta);
      for (const ws of this.state.getWebSockets()) { try { ws.close(1000, "ended"); } catch {} }
      return new Response(JSON.stringify({ ok: true, ended: true }), { headers: { "content-type": "application/json" } });
    }
    return new Response(JSON.stringify({ active: isPairingActive(await this.state.storage.get("session")) }), { headers: { "content-type": "application/json" } });
  }
  async webSocketMessage(ws, message) {
    for (const peer of this.state.getWebSockets()) { if (peer !== ws) { try { peer.send(message); } catch {} } }
  }
  async webSocketClose() {}
}

export async function renderTesseraOgPng(diorama) {
  const light = LIGHTING[diorama.lighting] || LIGHTING.sunset;
  const sky = hexToRgb(light.sky);
  const top = hexToRgb(light.top);
  const left = hexToRgb(light.left);
  const right = hexToRgb(light.right);
  const water = hexToRgb(light.water);
  const buf = createCanvasBuffer(1200, 630, sky);
  // Subtle isometric backdrop diamond frame on left 65%
  const tiles = [...(diorama.tiles || [])].sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
  for (const t of tiles) {
    const p = projectIso(t.gx, t.gy, t.h, 88, 44, 410, 210);
    const col = t.mat === "water" ? water : (t.mat === "moss" ? [102, 148, 108] : (t.mat === "terracotta" ? [196, 104, 82] : top));
    fillRect(buf, p.sx - 28, p.sy, 56, 20, col, 0.96);
    fillRect(buf, p.sx - 28, p.sy + 20, 28, 16 + t.h * 12, left, 0.95);
    fillRect(buf, p.sx, p.sy + 20, 28, 16 + t.h * 12, right, 0.95);
    if (t.prop === "lantern") fillCircle(buf, p.sx, p.sy - 8, 7, [255, 224, 130], 1);
    if (t.prop === "tree") fillCircle(buf, p.sx, p.sy - 14, 14, [78, 134, 86], 1);
  }
  // Right info panel
  fillRect(buf, 800, 48, 352, 534, [Math.max(10, sky[0] - 8), Math.max(10, sky[1] - 8), Math.max(10, sky[2] - 8)], 0.92);
  fillRect(buf, 836, 118, 260, 22, top, 0.95);
  fillRect(buf, 836, 158, 190, 12, top, 0.55);
  const audit = auditCraft(diorama);
  fillRect(buf, 836, 224, 180, 40, audit.passed ? [34, 197, 94] : [245, 158, 11], 0.95);
  // 3x3 mosaic emblem bottom-right
  for (let i = 0; i < 9; i++) {
    fillRect(buf, 980 + (i % 3) * 28, 456 + Math.floor(i / 3) * 28, 22, 22, i === 4 ? water : top, 0.92);
  }
  return encodePng(buf);
}

function llmsTxt(baseUrl, env) {
  return [
    "# Tessera",
    "",
    `2:1 isometric pixel diorama studio built from https://github.com/maximusmaximus/atelier (${APP_META.brief}).`,
    "",
    `- **Live App:** ${baseUrl}`,
    `- **GitHub Pages Demo:** ${env.PAGES_URL || "https://maximusmaximus.github.io/tessera/"}`,
    `- **MCP Endpoint:** ${baseUrl}/mcp (Streamable HTTP, JSON-RPC 2.0)`,
    `- **Discovery:** ${baseUrl}/.well-known/mcp.json`,
    `- **OG Image:** ${baseUrl}/og/<id>.png (1200x630 PNG isometric diorama)`,
    "",
    "## MCP Tools",
    "",
    ...buildTools().map((t) => `- \`${t.name}\`: ${t.description}`),
    "",
  ].join("\n");
}

function legalHtml(kind) {
  const isPrivacy = kind === "privacy";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${isPrivacy ? "Privacy" : "Terms"} — Tessera</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:72ch;margin:2rem auto;padding:0 1rem;background:#101727;color:#eef2ff}a{color:#e6a87c}</style></head><body><main><h1>${isPrivacy ? "Privacy & Cookies" : "Terms of Use"} — Tessera</h1>${isPrivacy ? `<p>Dioramas save locally in your browser unless you sign in with Google to sync to Cloudflare D1/R2 or publish a share link.</p><p>Essential session cookies only after sign-in; zero ad or tracking cookies.</p><p>Optional tilt/camera sampling runs strictly on-device. Explicit agent signals (<code>/mcp</code>, <code>X-Atelier-Actor: agent</code>, <code>Accept: text/markdown</code>) tag aggregate <code>actor_kind</code> counters only; human browsers are never fingerprinted.</p><p>Anonymous Web Vitals respect Do Not Track and Global Privacy Control.</p>` : `<p>You retain ownership of all dioramas and Tiled maps you export from Tessera. Shared links are public and remixable. MIT license.</p>`}<p><a href="/">Back to Tessera</a></p></main></body></html>`;
}

export async function handleRequest(request, env = {}) {
  const url = new URL(request.url);
  const baseUrl = `${url.protocol}//${url.host}`;
  const actor = classifyActor(request, url);
  const headers = { ...CORS, "x-atelier-detected-actor": actor };

  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (url.pathname === "/healthz") return new Response(JSON.stringify({ ok: true, app: "tessera", actor, bindings: { db: Boolean(env.DB), r2: Boolean(env.MEDIA), kv: Boolean(env.KV), do: Boolean(env.PAIRING_ROOM) } }), { status: 200, headers: { ...headers, "content-type": "application/json" } });
  if (url.pathname === "/privacy") return new Response(legalHtml("privacy"), { status: 200, headers: { ...headers, "content-type": "text/html; charset=utf-8" } });
  if (url.pathname === "/terms") return new Response(legalHtml("terms"), { status: 200, headers: { ...headers, "content-type": "text/html; charset=utf-8" } });
  if (url.pathname === "/llms.txt") return new Response(llmsTxt(baseUrl, env), { status: 200, headers: { ...headers, "content-type": "text/markdown; charset=utf-8" } });
  if (url.pathname === "/.well-known/mcp.json") return new Response(JSON.stringify({ name: "tessera", version: APP_META.schemaVersion, transport: "streamable-http", endpoint: `${baseUrl}/mcp`, tools: buildTools().map((t) => ({ name: t.name, description: t.description })) }, null, 2), { status: 200, headers: { ...headers, "content-type": "application/json" } });
  if (url.pathname === "/api/v1/auth/verify" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const out = await verifyGoogleIdToken(body.idToken, env.GOOGLE_CLIENT_ID);
    return new Response(JSON.stringify(out), { status: out.ok ? 200 : (out.configured ? 401 : 501), headers: { ...headers, "content-type": "application/json" } });
  }
  if (url.pathname === "/api/v1/stats") {
    let rows = [];
    if (env.DB) {
      try {
        const res = await env.DB.prepare("SELECT day, actor_kind, event, count FROM usage_counters ORDER BY day DESC LIMIT 50").all();
        rows = res.results || [];
      } catch {}
    }
    return new Response(JSON.stringify({ app: "tessera", dbConfigured: Boolean(env.DB), rows }), { status: 200, headers: { ...headers, "content-type": "application/json" } });
  }
  if (url.pathname === "/mcp") {
    if (request.method === "GET") return new Response(JSON.stringify({ endpoint: `${baseUrl}/mcp`, tools: buildTools().map((t) => t.name) }), { status: 200, headers: { ...headers, "content-type": "application/json" } });
    if (request.method !== "POST") return new Response("Method Not Allowed", { status: 405, headers });
    await recordUsage(env, actor, "mcp_call");
    try {
      const result = await handleMcpRpc(await request.json(), { baseUrl });
      return new Response(JSON.stringify(result), { status: 200, headers: { ...headers, "content-type": "application/json" } });
    } catch (e) {
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: String(e.message || e) } }), { status: 400, headers: { ...headers, "content-type": "application/json" } });
    }
  }
  if (url.pathname === "/api/v1/pairing" && request.method === "POST") {
    const s = createPairingCode();
    if (env.KV) { try { await env.KV.put(`pair:${s.code}`, JSON.stringify(s), { expirationTtl: 900 }); } catch {} }
    return new Response(JSON.stringify({ ...s, wsPath: `/ws/pair/${s.code}` }), { status: 200, headers: { ...headers, "content-type": "application/json" } });
  }
  if (url.pathname.startsWith("/ws/pair/") && env.PAIRING_ROOM) {
    const code = url.pathname.slice("/ws/pair/".length).toUpperCase();
    return env.PAIRING_ROOM.get(env.PAIRING_ROOM.idFromName(code)).fetch(request);
  }
  let diorama = PRESETS[0];
  const encoded = url.searchParams.get("d");
  if (encoded) {
    try {
      const parsed = decodeSharePayload(encoded);
      if (validateRecipe(parsed).valid) diorama = parsed;
    } catch {}
  }
  if (url.pathname.startsWith("/og/") && url.pathname.endsWith(".png")) {
    const png = await renderTesseraOgPng(diorama);
    return new Response(png, { status: 200, headers: { ...headers, "content-type": "image/png", "cache-control": "public, max-age=300" } });
  }
  if (url.pathname.startsWith("/s/")) {
    const id = url.pathname.slice(3).replace(/\/$/, "") || "starter";
    const audit = auditCraft(diorama);
    const accept = (request.headers.get("accept") || "").toLowerCase();
    if (accept.includes("application/json") && !accept.includes("text/html")) {
      return new Response(JSON.stringify({ id, actor, diorama, audit, ogImage: `${baseUrl}/og/${id}.png` }), { status: 200, headers: { ...headers, "content-type": "application/json" } });
    }
    if (accept.includes("text/markdown")) {
      return new Response(`# ${diorama.title}\n\n- Grid: ${diorama.grid} (${audit.tileCount} tiles)\n- Craft audit passed: ${audit.passed}\n- OG: ${baseUrl}/og/${id}.png\n- MCP: ${baseUrl}/mcp\n`, { status: 200, headers: { ...headers, "content-type": "text/markdown; charset=utf-8" } });
    }
    const qs = encoded ? `?d=${encodeURIComponent(encoded)}` : "";
    return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${esc(diorama.title)} — Tessera</title><meta property="og:title" content="${esc(diorama.title)} — Tessera"/><meta property="og:description" content="2:1 isometric pixel diorama (${esc(diorama.grid)})"/><meta property="og:image" content="${esc(`${baseUrl}/og/${id}.png${qs}`)}"/><meta property="og:url" content="${esc(`${baseUrl}/s/${id}${qs}`)}"/><meta name="twitter:card" content="summary_large_image"/><link rel="mcp" href="/mcp"/><link rel="alternate" type="text/markdown" href="/llms.txt"/><style>body{font:16px/1.6 system-ui,sans-serif;max-width:860px;margin:2rem auto;padding:0 1rem;background:#101727;color:#eef2ff}img{width:100%;height:auto;border-radius:12px}a.btn{display:inline-block;padding:.75rem 1.2rem;background:#e6a87c;color:#111;font-weight:700;text-decoration:none;border-radius:8px;min-height:44px;box-sizing:border-box}</style></head><body><main><h1>${esc(diorama.title)}</h1><img src="${esc(`${baseUrl}/og/${id}.png${qs}`)}" width="1200" height="630" alt="${esc(diorama.title)}"/><p>Grid: <code>${esc(diorama.grid)}</code> · Craft Audit: <strong>${audit.passed ? "Passed" : "Flagged"}</strong></p><p><a class="btn" href="/${qs}">Remix in Tessera</a></p><p><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/llms.txt">llms.txt</a></p></main></body></html>`, { status: 200, headers: { ...headers, "content-type": "text/html; charset=utf-8" } });
  }
  if (url.pathname === "/") {
    const accept = (request.headers.get("accept") || "").toLowerCase();
    if (accept.includes("text/markdown")) return new Response(llmsTxt(baseUrl, env), { status: 200, headers: { ...headers, "content-type": "text/markdown; charset=utf-8" } });
    if (accept.includes("application/json") && !accept.includes("text/html")) return new Response(JSON.stringify({ ...APP_META, actor, mcpUrl: `${baseUrl}/mcp`, presets: PRESETS }), { status: 200, headers: { ...headers, "content-type": "application/json" } });
  }
  if (env.ASSETS) return env.ASSETS.fetch(request);
  return new Response("Not Found", { status: 404, headers });
}

export default { fetch(request, env) { return handleRequest(request, env); } };
