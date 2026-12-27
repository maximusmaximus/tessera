import {
  PRESETS,
  LIGHTING,
  projectIso,
  auditCraft,
  exportTiledTmj,
  encodeSharePayload,
  decodeSharePayload,
  validateRecipe,
} from "../core/tessera.js";

const loader = document.getElementById("boot-loader");
const canvas = document.getElementById("iso-canvas");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;
const auditList = document.getElementById("audit-list");
const wipeInput = document.getElementById("wipe-input");
const wipeVal = document.getElementById("wipe-val");
const statusEl = document.getElementById("status");
const pagesBanner = document.getElementById("pages-banner");

if (location.hostname.endsWith(".github.io")) pagesBanner.hidden = false;

let diorama = structuredClone(PRESETS[0]);
const qs = new URLSearchParams(location.search);
if (qs.get("d")) {
  try {
    const parsed = decodeSharePayload(qs.get("d"));
    if (validateRecipe(parsed).valid) diorama = parsed;
  } catch {}
} else {
  try {
    const saved = JSON.parse(localStorage.getItem("tessera_draft") || "null");
    if (saved && validateRecipe(saved).valid) diorama = saved;
  } catch {}
}

function saveLocal() {
  try { localStorage.setItem("tessera_draft", JSON.stringify(diorama)); } catch {}
}

function drawTile(t, light, greyboxOnly) {
  const tw = 64, th = 32;
  const { sx, sy } = projectIso(t.gx, t.gy, t.h, tw, th, 320, 120);
  const depth = 16 + t.h * 14;
  let topCol = "#9aa3b2", leftCol = "#6f7785", rightCol = "#4f5561";
  if (!greyboxOnly) {
    topCol = t.mat === "water" ? light.water : (t.mat === "moss" ? "#6d9d70" : (t.mat === "terracotta" ? "#c96e57" : light.top));
    leftCol = t.mat === "water" ? "#2e5e78" : light.left;
    rightCol = t.mat === "water" ? "#204358" : light.right;
  }
  // Top diamond
  ctx.fillStyle = topCol;
  ctx.beginPath();
  ctx.moveTo(sx, sy); ctx.lineTo(sx + tw / 2, sy + th / 2);
  ctx.lineTo(sx, sy + th); ctx.lineTo(sx - tw / 2, sy + th / 2);
  ctx.closePath(); ctx.fill();
  // Left face
  ctx.fillStyle = leftCol;
  ctx.beginPath();
  ctx.moveTo(sx - tw / 2, sy + th / 2); ctx.lineTo(sx, sy + th);
  ctx.lineTo(sx, sy + th + depth); ctx.lineTo(sx - tw / 2, sy + th / 2 + depth);
  ctx.closePath(); ctx.fill();
  // Right face
  ctx.fillStyle = rightCol;
  ctx.beginPath();
  ctx.moveTo(sx + tw / 2, sy + th / 2); ctx.lineTo(sx, sy + th);
  ctx.lineTo(sx, sy + th + depth); ctx.lineTo(sx + tw / 2, sy + th / 2 + depth);
  ctx.closePath(); ctx.fill();

  if (!greyboxOnly && t.prop === "lantern") {
    ctx.fillStyle = "#ffe082";
    ctx.fillRect(sx - 4, sy - 6, 8, 12);
  } else if (!greyboxOnly && t.prop === "tree") {
    ctx.fillStyle = "#6c4f3d";
    ctx.fillRect(sx - 3, sy - 6, 6, 16);
    ctx.fillStyle = "#4d8a55";
    ctx.fillRect(sx - 12, sy - 26, 24, 22);
  }
}

function draw() {
  const light = LIGHTING[diorama.lighting] || LIGHTING.sunset;
  const wipeX = Math.round((Number(wipeInput.value) / 100) * canvas.width);
  const sorted = [...diorama.tiles].sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
  // Full greybox pass
  ctx.fillStyle = "#2b303a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const t of sorted) drawTile(t, light, true);
  // Clipped pixel-lit pass
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, wipeX, canvas.height); ctx.clip();
  ctx.fillStyle = light.sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const t of sorted) drawTile(t, light, false);
  ctx.restore();
  // Audit render
  const audit = auditCraft(diorama);
  auditList.innerHTML = Object.entries(audit.checks)
    .map(([k, ok]) => `<li><span>${k.replaceAll("_", " ")}</span><span class="${ok ? "ok" : "fail"}">${ok ? "Pass" : "Flag"}</span></li>`)
    .join("");
}

document.getElementById("light-select").value = diorama.lighting;
document.getElementById("preset-select").addEventListener("change", (e) => {
  const p = PRESETS.find((x) => x.id === e.target.value);
  if (p) { diorama = structuredClone(p); document.getElementById("light-select").value = diorama.lighting; saveLocal(); draw(); }
});
document.getElementById("light-select").addEventListener("change", (e) => {
  diorama.lighting = e.target.value; saveLocal(); draw();
});
wipeInput.addEventListener("input", () => { wipeVal.textContent = `${wipeInput.value}%`; draw(); });
document.getElementById("raise-btn").addEventListener("click", () => {
  const mid = diorama.tiles.find((t) => t.gx === 1 && t.gy === 1) || diorama.tiles[0];
  mid.h = (mid.h + 1) % 4;
  saveLocal(); draw();
});
document.getElementById("water-btn").addEventListener("click", () => {
  const mid = diorama.tiles.find((t) => t.gx === 1 && t.gy === 1) || diorama.tiles[0];
  mid.mat = mid.mat === "water" ? "stone" : "water";
  saveLocal(); draw();
});
document.getElementById("tree-btn").addEventListener("click", () => {
  const corner = diorama.tiles[0];
  corner.prop = corner.prop === "lantern" ? "tree" : (corner.prop === "tree" ? null : "lantern");
  saveLocal(); draw();
});
document.getElementById("png-btn").addEventListener("click", () => {
  canvas.toBlob((b) => { if (!b) return; const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "tessera-diorama.png"; a.click(); }, "image/png");
});
document.getElementById("tmj-btn").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(exportTiledTmj(diorama), null, 2)], { type: "application/json" }));
  a.download = "tessera-map.tmj"; a.click();
});
document.getElementById("json-btn").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(diorama, null, 2)], { type: "application/json" }));
  a.download = "diorama.tessera.json"; a.click();
});
document.getElementById("share-btn").addEventListener("click", async () => {
  const origin = location.hostname.endsWith(".github.io") ? "https://tessera.maxinfeld-artshow.workers.dev" : location.origin;
  const shareUrl = `${origin}/s/starter?d=${encodeSharePayload(diorama)}`;
  try { await navigator.clipboard.writeText(shareUrl); } catch {}
  statusEl.textContent = `Share link ready: ${shareUrl}`;
});
document.getElementById("pair-btn").addEventListener("click", async () => {
  if (location.hostname.endsWith(".github.io")) { statusEl.textContent = "Phone pairing requires the full Cloudflare deployment."; return; }
  const res = await fetch("/api/v1/pairing", { method: "POST" });
  const data = await res.json();
  statusEl.textContent = `Pairing code: ${data.code} (expires in 15m)`;
});
document.querySelectorAll(".info-btn").forEach((btn) => {
  const panel = document.getElementById(btn.getAttribute("aria-controls"));
  btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    panel.hidden = open;
  });
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    document.querySelectorAll(".info-btn").forEach((b) => {
      b.setAttribute("aria-expanded", "false");
      document.getElementById(b.getAttribute("aria-controls")).hidden = true;
    });
  }
});

draw();
setTimeout(() => loader.classList.add("hidden"), 250);
