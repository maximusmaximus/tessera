import { APP_META, PRESETS, GRID_SIZES, projectIso, auditCraft, exportTiledTmj, validateRecipe, encodeSharePayload } from "../core/tessera.js";

export function buildTools() {
  return [
    { name: "tessera_info", description: "Return Tessera metadata, endpoints, and isometric studio capabilities.", inputSchema: { type: "object", properties: {}, additionalProperties: false } },
    { name: "tessera_list_presets", description: "List starter isometric diorama presets and grid ladder sizes.", inputSchema: { type: "object", properties: {}, additionalProperties: false } },
    { name: "tessera_project_iso", description: "Project integer (gx, gy, elev) tile coordinates onto a (+0,+0) locked 2:1 isometric grid.", inputSchema: { type: "object", required: ["gx", "gy"], properties: { gx: { type: "integer" }, gy: { type: "integer" }, elev: { type: "integer" } }, additionalProperties: false } },
    { name: "tessera_audit_craft", description: "Run silhouette, seam continuity, and frame-sync craft audit on a diorama.", inputSchema: { type: "object", required: ["diorama"], properties: { diorama: { type: "object" } }, additionalProperties: false } },
    { name: "tessera_export_tiled", description: "Export a diorama as a Tiled-compatible .tmj isometric JSON map.", inputSchema: { type: "object", required: ["diorama"], properties: { diorama: { type: "object" } }, additionalProperties: false } },
    { name: "tessera_validate_recipe", description: "Validate a .tessera.json diorama recipe.", inputSchema: { type: "object", required: ["recipe"], properties: { recipe: { type: "object" } }, additionalProperties: false } },
    { name: "tessera_create_draft", description: "Encode a validated diorama into a remixable share URL + 1200x630 OG card (actor_kind=agent).", inputSchema: { type: "object", required: ["recipe"], properties: { recipe: { type: "object" } }, additionalProperties: false } },
    { name: "tessera_export_spec", description: "Export a starter .tessera.json bundle.", inputSchema: { type: "object", properties: { presetId: { type: "string" } }, additionalProperties: false } },
  ];
}

export async function handleMcpRpc(body, { baseUrl = "https://tessera.maxinfeld-artshow.workers.dev" } = {}) {
  const id = body?.id ?? null;
  const method = body?.method;
  const params = body?.params || {};
  const ok = (result) => ({ jsonrpc: "2.0", id, result });
  const err = (code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });

  if (method === "initialize") return ok({ protocolVersion: "2025-11-25", capabilities: { tools: {} }, serverInfo: { name: "tessera", version: APP_META.schemaVersion } });
  if (method === "notifications/initialized") return ok({});
  if (method === "tools/list") return ok({ tools: buildTools() });
  if (method === "tools/call") {
    const args = params.arguments || {};
    const wrap = (payload) => ok({ content: [{ type: "text", text: JSON.stringify(payload, null, 2) }], structuredContent: payload });
    if (params.name === "tessera_info") return wrap({ ...APP_META, mcpUrl: `${baseUrl}/mcp`, llmsUrl: `${baseUrl}/llms.txt`, actorKind: "agent" });
    if (params.name === "tessera_list_presets") return wrap({ presets: PRESETS, grids: GRID_SIZES });
    if (params.name === "tessera_project_iso") return wrap(projectIso(args.gx, args.gy, args.elev ?? 0));
    if (params.name === "tessera_audit_craft") return wrap(auditCraft(args.diorama));
    if (params.name === "tessera_export_tiled") {
      const check = validateRecipe(args.diorama);
      if (!check.valid) return err(-32602, check.errors.join("; "));
      return wrap(exportTiledTmj(args.diorama));
    }
    if (params.name === "tessera_validate_recipe") return wrap(validateRecipe(args.recipe));
    if (params.name === "tessera_create_draft") {
      const check = validateRecipe(args.recipe);
      if (!check.valid) return err(-32602, check.errors.join("; "));
      const token = encodeSharePayload(args.recipe);
      return wrap({ actorKind: "agent", draftToken: token, shareUrl: `${baseUrl}/s/starter?d=${token}`, ogUrl: `${baseUrl}/og/starter.png?d=${token}` });
    }
    if (params.name === "tessera_export_spec") {
      const preset = PRESETS.find((p) => p.id === args.presetId) || PRESETS[0];
      return wrap({ schemaVersion: APP_META.schemaVersion, actorKind: "agent", diorama: preset });
    }
    return err(-32601, `Unknown tool: ${params.name}`);
  }
  return err(-32601, `Unsupported method: ${method}`);
}
