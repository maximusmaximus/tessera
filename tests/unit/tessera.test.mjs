import assert from "node:assert/strict";
import test from "node:test";
import { PRESETS, projectIso, auditCraft, exportTiledTmj, encodeSharePayload, decodeSharePayload } from "../../src/core/tessera.js";
import { handleMcpRpc } from "../../src/mcp/server.js";
import { handleRequest } from "../../src/worker/index.js";

test("integer 2:1 isometric projection snaps cleanly", () => {
  const a = projectIso(0, 0, 0);
  const b = projectIso(1, 0, 0);
  assert.equal(Number.isInteger(b.sx) && Number.isInteger(b.sy), true);
  assert.equal(b.sx - a.sx, 32);
  assert.equal(b.sy - a.sy, 16);
});

test("starter presets pass craft audit and export valid Tiled .tmj", () => {
  for (const p of PRESETS) {
    assert.equal(auditCraft(p).passed, true);
    const tmj = exportTiledTmj(p);
    assert.equal(tmj.orientation, "isometric");
    assert.deepEqual(decodeSharePayload(encodeSharePayload(p)), p);
  }
});

test("MCP tools and Worker 1200x630 PNG OG pass", async () => {
  const list = await handleMcpRpc({ jsonrpc: "2.0", id: 1, method: "tools/list" });
  assert.ok(list.result.tools.some((t) => t.name === "tessera_audit_craft"));
  const og = await handleRequest(new Request("https://tessera.test/og/starter.png"));
  assert.equal(og.status, 200);
  const buf = Buffer.from(await og.arrayBuffer());
  assert.equal(buf[0], 0x89);
  assert.equal(buf.readUInt32BE(16), 1200);
  assert.equal(buf.readUInt32BE(20), 630);
});
