/**
 * Timeline dell'esperienza a scroll della home.
 *
 * Tutto (camera, stampa, prodotti, NFC, testi, HUD) è una funzione pura del
 * progresso di scroll `p` ∈ [0,1] sul contenitore delle 6 sezioni: così
 * tornare indietro con lo scroll "riavvolge" la scena senza stati sporchi.
 */

export type StepId = "accensione" | "design" | "stampa" | "prodotto" | "nfc" | "scelta";

/** Altezza di ogni sezione in vh (più alta = più scroll dedicato a quello step). */
export const STEPS: { id: StepId; heightVh: number }[] = [
  { id: "accensione", heightVh: 140 },
  { id: "design", heightVh: 160 },
  { id: "stampa", heightVh: 240 },
  { id: "prodotto", heightVh: 220 },
  { id: "nfc", heightVh: 190 },
  { id: "scelta", heightVh: 150 },
];

const starts: number[] = [];
{
  let acc = 0;
  for (const s of STEPS) {
    starts.push(acc);
    acc += s.heightVh;
  }
}
const TOTAL_VH = STEPS.reduce((a, s) => a + s.heightVh, 0);
/** Distanza di scroll effettiva: il contenitore scorre finché il fondo tocca il fondo del viewport. */
const DISTANCE_VH = TOTAL_VH - 100;

/**
 * Una sezione è "attiva" da quando il suo inizio raggiunge metà schermo a
 * quando ci arriva la sezione successiva. local(i, p) ∈ [0,1] in quell'intervallo.
 */
export function local(i: number, p: number) {
  const scrolled = p * DISTANCE_VH;
  const from = starts[i] - 50;
  return clamp01((scrolled - from) / STEPS[i].heightVh);
}

/** Progresso globale corrispondente al punto `l` (0..1) della sezione `i`. */
export function at(i: number, l: number) {
  return clamp01((starts[i] - 50 + l * STEPS[i].heightVh) / DISTANCE_VH);
}

export function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function smoothstep(a: number, b: number, v: number) {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

/* ─── Stampa ───────────────────────────────────────────────────────── */

/** Layer totali del portachiavi: base + logo in rilievo. Altezza layer 0,2 mm. */
export const LAYERS_BASE = 18;
export const LAYERS_LOGO = 10;
export const LAYERS_TOTAL = LAYERS_BASE + LAYERS_LOGO;
export const LAYER_MM = 0.2;

/** Avanzamento della stampa 0..1 (durante lo step "stampa"). */
export function printProgress(p: number) {
  return smoothstep(0.08, 0.82, local(2, p)) ;
}

export function layerAt(p: number) {
  return Math.round(printProgress(p) * LAYERS_TOTAL);
}

/* ─── Carosello prodotti ───────────────────────────────────────────── */

export const SHOWCASE = [
  { id: "portachiavi", label: "Portachiavi con logo" },
  { id: "targhetta", label: "Targhetta con nome" },
  { id: "porta-cappellini", label: "Porta-cappellini con logo" },
] as const;

/** Indice (continuo) del prodotto in primo piano nel carosello: 0..2. */
export function carouselIndex(p: number) {
  const l = local(3, p);
  const raw = clamp01((l - 0.34) / 0.56) * 2;
  // ogni passaggio "si appoggia" sull'intero più vicino
  const base = Math.floor(raw);
  const frac = raw - base;
  return Math.min(2, base + smoothstep(0.15, 0.85, frac));
}

/* ─── Camera ───────────────────────────────────────────────────────── */

type Vec3 = [number, number, number];
export type CameraKey = { p: number; pos: Vec3; target: Vec3 };

export const CAMERA_KEYS: CameraKey[] = [
  { p: at(0, 0), pos: [0.5, 2.7, 11.2], target: [0, 2.1, 0] },
  { p: at(0, 0.55), pos: [0.35, 2.6, 10.4], target: [0, 2.05, 0] },
  { p: at(1, 0.35), pos: [2.9, 3.5, 4.4], target: [0.05, 0.75, 0.2] },
  { p: at(1, 0.8), pos: [2.3, 3.7, 3.9], target: [0.05, 0.7, 0.2] },
  { p: at(2, 0.15), pos: [1.75, 1.95, 3.05], target: [0, 0.78, 0.25] },
  { p: at(2, 0.85), pos: [0.95, 1.08, 1.9], target: [0, 0.68, 0.25] },
  { p: at(3, 0.28), pos: [0, 2.15, 5.6], target: [0, 2.0, 2.2] },
  { p: at(3, 0.95), pos: [0, 2.15, 5.5], target: [0, 2.0, 2.2] },
  { p: at(4, 0.25), pos: [0.15, 2.1, 5.4], target: [0.15, 2.0, 2.2] },
  { p: at(4, 0.85), pos: [0.1, 2.1, 5.2], target: [0.15, 2.0, 2.2] },
  { p: at(5, 0.45), pos: [-0.7, 2.9, 10.8], target: [0, 1.5, 0] },
];

export function cameraAt(p: number, outPos: Vec3, outTarget: Vec3) {
  const keys = CAMERA_KEYS;
  let i = 0;
  while (i < keys.length - 1 && p > keys[i + 1].p) i++;
  const a = keys[i];
  const b = keys[Math.min(i + 1, keys.length - 1)];
  const t = a === b ? 0 : smoothstep(a.p, b.p, p);
  for (let k = 0; k < 3; k++) {
    outPos[k] = lerp(a.pos[k], b.pos[k], t);
    outTarget[k] = lerp(a.target[k], b.target[k], t);
  }
}
