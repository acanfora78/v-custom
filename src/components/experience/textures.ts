import { CanvasTexture, SRGBColorSpace } from "three";
import { LAYERS_TOTAL } from "./timeline";

/** Legge una variabile CSS dal documento (es. --accent). */
export function cssVar(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function fontStack(varName: string, fallback: string) {
  const fam = cssVar(varName, "");
  return fam ? `${fam}, ${fallback}` : fallback;
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return { c, ctx };
}

function toTexture(c: HTMLCanvasElement) {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ─── Schermo della stampante ─────────────────────────────────────── */

export function createPrinterScreen(accent: string) {
  const { c, ctx } = makeCanvas(320, 200);
  const tex = toTexture(c);
  const mono = fontStack("--font-mono-face", "monospace");
  let last = -1;

  function draw(layer: number) {
    if (layer === last) return;
    last = layer;
    ctx.fillStyle = "#07090b";
    ctx.fillRect(0, 0, 320, 200);
    ctx.fillStyle = accent;
    ctx.font = `600 22px ${mono}`;
    ctx.fillText("V-CUSTOM", 20, 40);
    ctx.fillStyle = "#9aa3ab";
    ctx.font = `16px ${mono}`;
    const printing = layer > 0 && layer < LAYERS_TOTAL;
    ctx.fillText(layer >= LAYERS_TOTAL ? "COMPLETATO" : printing ? "IN STAMPA" : "PRONTA", 20, 72);
    ctx.fillText(`UGELLO ${printing ? 220 : 25}°`, 20, 104);
    ctx.fillText(`PIATTO ${printing || layer >= LAYERS_TOTAL ? 65 : 25}°`, 20, 128);
    // barra di avanzamento
    ctx.fillStyle = "#1d232a";
    roundRect(ctx, 20, 152, 280, 14, 7);
    ctx.fill();
    ctx.fillStyle = accent;
    roundRect(ctx, 20, 152, Math.max(14, (280 * layer) / LAYERS_TOTAL), 14, 7);
    ctx.fill();
    tex.needsUpdate = true;
  }
  draw(0);
  return { texture: tex, draw };
}

/* ─── Schermo dello smartphone (NFC) ──────────────────────────────── */

export function createPhoneScreens(accent: string) {
  const W = 360;
  const H = 740;
  const body = fontStack("--font-body", "sans-serif");
  const display = fontStack("--font-display-face", "sans-serif");

  // 1) in attesa del tocco
  const idle = makeCanvas(W, H);
  {
    const ctx = idle.ctx;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#15171b");
    g.addColorStop(1, "#0a0b0d");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#e8e4dc";
    ctx.textAlign = "center";
    ctx.font = `300 88px ${body}`;
    ctx.fillText("09:41", W / 2, 190);
    ctx.font = `400 22px ${body}`;
    ctx.fillStyle = "#8c8a86";
    ctx.fillText("martedì 2 dicembre", W / 2, 230);
    // icona NFC: tre archi
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(W / 2 - 30, 470, 22 + i * 22, -Math.PI / 4, Math.PI / 4);
      ctx.stroke();
    }
    ctx.fillStyle = "#e8e4dc";
    ctx.font = `500 22px ${body}`;
    ctx.fillText("Avvicina il portachiavi", W / 2, 590);
  }

  // 2) profilo aperto dopo il tocco
  const profile = makeCanvas(W, H);
  {
    const ctx = profile.ctx;
    ctx.fillStyle = "#f6f3ee";
    ctx.fillRect(0, 0, W, H);
    // barra superiore
    ctx.fillStyle = "#121212";
    ctx.font = `600 22px ${body}`;
    ctx.textAlign = "left";
    ctx.fillText("latuaattivita", 24, 64);
    // avatar con anello accento
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(76, 150, 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#121212";
    ctx.beginPath();
    ctx.arc(76, 150, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.font = `800 34px ${display}`;
    ctx.textAlign = "center";
    ctx.fillText("V", 76, 163);
    // statistiche
    ctx.fillStyle = "#121212";
    const stats: [string, string][] = [
      ["248", "post"],
      ["3,1k", "follower"],
      ["4,9★", "recensioni"],
    ];
    stats.forEach(([n, l], i) => {
      const x = 180 + i * 64;
      ctx.font = `700 22px ${body}`;
      ctx.fillText(n, x, 146);
      ctx.font = `400 14px ${body}`;
      ctx.fillStyle = "#666";
      ctx.fillText(l, x, 168);
      ctx.fillStyle = "#121212";
    });
    ctx.textAlign = "left";
    ctx.font = `600 18px ${body}`;
    ctx.fillText("La Tua Attività", 24, 232);
    ctx.font = `400 16px ${body}`;
    ctx.fillStyle = "#555";
    ctx.fillText("Campania · aperto ora", 24, 258);
    // pulsanti
    ctx.fillStyle = accent;
    roundRect(ctx, 24, 284, 150, 44, 10);
    ctx.fill();
    ctx.fillStyle = "#e7e3dc";
    roundRect(ctx, 186, 284, 150, 44, 10);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.font = `600 17px ${body}`;
    ctx.fillStyle = "#121212";
    ctx.fillText("Segui", 99, 312);
    ctx.fillText("Recensisci ★", 261, 312);
    // griglia post
    const tile = (W - 4) / 3;
    const tones = ["#d9d2c7", "#2a2724", accent, "#bfb6a8", "#3b3732", "#e8e1d6", "#2a2724", "#cfc6b9", "#8f877c"];
    for (let i = 0; i < 9; i++) {
      const x = (i % 3) * (tile + 2);
      const y = 352 + Math.floor(i / 3) * (tile + 2);
      ctx.fillStyle = tones[i];
      ctx.fillRect(x, y, tile, tile);
    }
  }

  return { idle: toTexture(idle.c), profile: toTexture(profile.c) };
}

/* ─── Testo della targhetta ───────────────────────────────────────── */

export function createNameplateText(name: string) {
  const { c, ctx } = makeCanvas(1024, 300);
  const display = fontStack("--font-display-face", "sans-serif");
  ctx.clearRect(0, 0, 1024, 300);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 168px ${display}`;
  ctx.fillText(name, 512, 160);
  const t = toTexture(c);
  return t;
}
