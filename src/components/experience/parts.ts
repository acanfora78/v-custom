import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  EdgesGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LineBasicMaterial,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Path,
  Plane,
  Shape,
  ShapeGeometry,
  Vector3,
} from "three";
import { PART } from "./printer-config";
import { LAYERS_BASE, LAYERS_LOGO } from "./timeline";

/* ─── Forme ───────────────────────────────────────────────────────── */

function roundedRect(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Logo "V" stilizzato. */
export function logoV(scale = 1, ox = 0, oy = 0) {
  const pts: [number, number][] = [
    [-0.2, 0.16],
    [-0.085, 0.16],
    [0, -0.05],
    [0.085, 0.16],
    [0.2, 0.16],
    [0.05, -0.17],
    [-0.05, -0.17],
  ];
  const s = new Shape();
  pts.forEach(([x, y], i) => (i === 0 ? s.moveTo(ox + x * scale, oy + y * scale) : s.lineTo(ox + x * scale, oy + y * scale)));
  s.closePath();
  return s;
}

function keychainShapes() {
  const tag = roundedRect(1.0, 0.56, 0.15);
  const hole = new Path();
  hole.absarc(-0.34, 0, 0.075, 0, Math.PI * 2, true);
  tag.holes.push(hole);
  const logo = logoV(1.05, 0.1, 0);
  return { tag, logo };
}

/** Estrusione verticale (lungo +y) di una forma disegnata nel piano XY. */
function extrudeUp(shape: Shape, depth: number, offsetY = 0, curveSegments = 10) {
  const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments });
  g.rotateX(-Math.PI / 2);
  g.translate(0, offsetY, 0);
  return g;
}

function flatUp(shape: Shape) {
  const g = new ShapeGeometry(shape, 10);
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Contorni dei layer, come le linee di slicing. */
function layerContours(shape: Shape, from: number, to: number, count: number) {
  const { shape: outline, holes } = shape.extractPoints(8);
  const loops = [outline, ...holes];
  const pos: number[] = [];
  for (let i = 0; i < count; i++) {
    const y = from + ((i + 0.5) / count) * (to - from);
    for (const loop of loops) {
      for (let k = 0; k < loop.length; k++) {
        const a = loop[k];
        const b = loop[(k + 1) % loop.length];
        pos.push(a.x, y, -a.y, b.x, y, -b.y);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  return g;
}

/* ─── Portachiavi stampato ───────────────────────────────────────── */

export function createKeychainAssets(accent: string) {
  const { tag, logo } = keychainShapes();
  const H = PART.baseHeight;
  const HL = PART.logoHeight;

  // Il piano di taglio (clipping) sale con la stampa: mostra solo i layer già depositati.
  const clip = new Plane(new Vector3(0, -1, 0), 100);

  const tagMat = new MeshStandardMaterial({
    color: "#26231f",
    roughness: 0.62,
    side: DoubleSide,
    clippingPlanes: [clip],
  });
  const logoMat = new MeshStandardMaterial({
    color: accent,
    roughness: 0.5,
    side: DoubleSide,
    clippingPlanes: [clip],
    emissive: new Color(accent),
    emissiveIntensity: 0.08,
  });
  const capMat = new MeshBasicMaterial({
    color: new Color(accent).multiplyScalar(1.6),
    transparent: true,
    opacity: 0,
    side: DoubleSide,
    toneMapped: false,
    depthWrite: false,
  });
  const wireMat = new LineBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const contourMat = new LineBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  const tagGeo = extrudeUp(tag, H);
  const logoGeo = extrudeUp(logo, HL, H);
  const wireGeo = [new EdgesGeometry(tagGeo, 20), new EdgesGeometry(logoGeo, 20)];
  const contourGeo = [layerContours(tag, 0, H, LAYERS_BASE), layerContours(logo, H, H + HL, LAYERS_LOGO)];

  return {
    clip,
    tagGeo,
    logoGeo,
    tagCapGeo: flatUp(tag),
    logoCapGeo: flatUp(logo),
    wireGeo,
    contourGeo,
    tagMat,
    logoMat,
    capMat,
    wireMat,
    contourMat,
    height: H + HL,
  };
}

export type KeychainAssets = ReturnType<typeof createKeychainAssets>;

/* ─── Porta-cappellini con logo ──────────────────────────────────── */

export function createCapHolderLogo() {
  return extrudeUp(logoV(1.0), 0.05);
}
