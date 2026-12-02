"use client";

import { RoundedBox, useGLTF } from "@react-three/drei";
import { Suspense, useLayoutEffect, useMemo, useRef } from "react";
import {
  Box3,
  Color,
  Group,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  Vector3,
} from "three";
import { PRINTER } from "./printer-config";
import { createPrinterScreen } from "./textures";

/**
 * Interfaccia comune tra stampante placeholder e modello GLB.
 * La scena anima solo questi nodi, quindi sostituire il modello non richiede
 * di toccare il resto del codice.
 */
export type PrinterRig = {
  /** testina: si muove sull'asse X */
  head: Object3D | null;
  /** piatto: si muove sull'asse Y della stampante (z in Three.js) */
  bed: Object3D | null;
  /** braccio a sbalzo: sale/scende sull'asse Z della stampante (y in Three.js) */
  arm: Object3D | null;
  /** true se la testina è figlia del braccio (si muove già con lui) */
  headFollowsArm: boolean;
  rest: { head: Vector3; bed: Vector3; arm: Vector3 };
  screen: MeshStandardMaterial[];
  led: MeshStandardMaterial[];
  ledLight: PointLight | null;
  /** ridisegna lo schermo (solo placeholder) */
  drawScreen?: (layer: number) => void;
};

type PrinterProps = {
  /** true se /public/models/a1mini.glb esiste */
  hasModel: boolean;
  accent: string;
  onRig: (rig: PrinterRig) => void;
  lite?: boolean;
};

export const MODEL_URL = "/models/a1mini.glb";

/**
 * <Printer /> — punto unico da sostituire.
 * Con il file GLB presente carica il modello reale (Draco), altrimenti mostra
 * la stampante procedurale in stile A1 mini.
 */
export function Printer({ hasModel, ...props }: PrinterProps) {
  if (!hasModel) return <PlaceholderPrinter {...props} />;
  return (
    <Suspense fallback={<PlaceholderPrinter {...props} />}>
      <GLBPrinter {...props} />
    </Suspense>
  );
}

/* ─── Modello reale ──────────────────────────────────────────────── */

/**
 * Nomi attesi nel GLB (case-insensitive, basta che il nome li contenga):
 *  - "Testina" | "Head"     → asse X
 *  - "Piatto"  | "Bed"      → asse Y stampante
 *  - "Braccio" | "Arm"      → asse Z stampante (opzionale)
 *  - "Schermo" | "Screen"   → mesh con materiale che si illumina
 *  - "LED"                  → mesh con materiale che si illumina
 */
const NODE_NAMES = {
  head: /testina|head|toolhead/i,
  bed: /piatto|bed|plate/i,
  arm: /braccio|arm|gantry/i,
  screen: /schermo|screen|display/i,
  led: /\bled\b|led_|_led|^led/i,
};

function GLBPrinter({ accent, onRig }: Omit<PrinterProps, "hasModel">) {
  const { scene } = useGLTF(MODEL_URL, "/draco/");
  const root = useMemo(() => scene.clone(true), [scene]);
  const lightRef = useRef<PointLight>(null);

  useLayoutEffect(() => {
    // normalizza dimensioni e posizione: base a y=0, centrata in x/z
    root.scale.setScalar(1);
    root.position.set(0, 0, 0);
    root.updateMatrixWorld(true);
    const box = new Box3().setFromObject(root);
    const size = box.getSize(new Vector3());
    const s = PRINTER.targetHeight / (size.y || 1);
    root.scale.setScalar(s);
    root.updateMatrixWorld(true);
    box.setFromObject(root);
    const center = box.getCenter(new Vector3());
    root.position.set(-center.x, -box.min.y, -center.z);
    root.updateMatrixWorld(true);

    const find = (re: RegExp) => {
      let found: Object3D | null = null;
      root.traverse((o) => {
        if (!found && re.test(o.name)) found = o;
      });
      return found as Object3D | null;
    };
    const glowMaterials = (re: RegExp, color: Color) => {
      const out: MeshStandardMaterial[] = [];
      root.traverse((o) => {
        if (!(o as Mesh).isMesh || !re.test(o.name + " " + (o.parent?.name ?? ""))) return;
        const mesh = o as Mesh;
        const src = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as Material;
        const m = (src as MeshStandardMaterial).isMeshStandardMaterial
          ? (src as MeshStandardMaterial).clone()
          : new MeshStandardMaterial({ color: "#111" });
        m.emissive = color.clone();
        m.emissiveIntensity = 0;
        m.toneMapped = false;
        mesh.material = m;
        out.push(m);
      });
      return out;
    };

    const head = find(NODE_NAMES.head);
    const bed = find(NODE_NAMES.bed);
    const arm = find(NODE_NAMES.arm);
    let headFollowsArm = false;
    if (head && arm) arm.traverse((o) => (o === head ? (headFollowsArm = true) : null));

    onRig({
      head,
      bed,
      arm,
      headFollowsArm,
      rest: {
        head: head?.position.clone() ?? new Vector3(),
        bed: bed?.position.clone() ?? new Vector3(),
        arm: arm?.position.clone() ?? new Vector3(),
      },
      screen: glowMaterials(NODE_NAMES.screen, new Color("#9fd3ff")),
      led: glowMaterials(NODE_NAMES.led, new Color("#ffffff")),
      ledLight: lightRef.current,
    });
  }, [root, onRig, accent]);

  return (
    <group>
      <primitive object={root} />
      <pointLight ref={lightRef} position={[0, 1.2, PRINTER.nozzleZ]} intensity={0} distance={2.5} color="#fff4e6" />
    </group>
  );
}

/* ─── Placeholder procedurale in stile A1 mini ──────────────────── */

const C = {
  body: "#1e1c1a",
  bodyLight: "#2c2926",
  head: "#d9d4cb",
  metal: "#8b8b8b",
};

function PlaceholderPrinter({ accent, onRig, lite }: Omit<PrinterProps, "hasModel">) {
  const head = useRef<Group>(null);
  const bed = useRef<Group>(null);
  const arm = useRef<Group>(null);
  const ledLight = useRef<PointLight>(null);

  const screen = useMemo(() => createPrinterScreen(accent), [accent]);
  const mats = useMemo(() => {
    const body = new MeshStandardMaterial({ color: C.body, roughness: 0.72, metalness: 0.15 });
    const bodyLight = new MeshStandardMaterial({ color: C.bodyLight, roughness: 0.6, metalness: 0.2 });
    const headMat = new MeshStandardMaterial({ color: C.head, roughness: 0.5, metalness: 0.05 });
    const metal = new MeshStandardMaterial({ color: C.metal, roughness: 0.35, metalness: 0.9 });
    const plate = new MeshStandardMaterial({ color: "#7d6a47", roughness: 0.55, metalness: 0.75 });
    const dark = new MeshStandardMaterial({ color: "#0d0c0b", roughness: 0.9 });
    const filament = new MeshStandardMaterial({ color: accent, roughness: 0.45 });
    const nozzle = new MeshStandardMaterial({
      color: "#c39a4a",
      roughness: 0.3,
      metalness: 0.9,
      emissive: new Color(accent),
      emissiveIntensity: 0,
    });
    const screenMat = new MeshStandardMaterial({
      color: "#000000",
      emissive: new Color("#ffffff"),
      emissiveMap: screen.texture,
      emissiveIntensity: 0,
      toneMapped: false,
    });
    const led = new MeshStandardMaterial({
      color: "#222",
      emissive: new Color("#fff1dc"),
      emissiveIntensity: 0,
      toneMapped: false,
    });
    const accentLine = new MeshStandardMaterial({
      color: "#000",
      emissive: new Color(accent),
      emissiveIntensity: 0,
      toneMapped: false,
    });
    return { body, bodyLight, headMat, metal, plate, dark, filament, nozzle, screenMat, led, accentLine };
  }, [accent, screen]);

  useLayoutEffect(() => {
    onRig({
      head: head.current,
      bed: bed.current,
      arm: arm.current,
      headFollowsArm: true,
      rest: {
        head: head.current!.position.clone(),
        bed: bed.current!.position.clone(),
        arm: arm.current!.position.clone(),
      },
      // l'ugello "si scalda" insieme ai LED; la linea accento sul fronte segue lo schermo
      screen: [mats.screenMat, mats.accentLine],
      led: [mats.led, mats.nozzle],
      ledLight: ledLight.current,
      drawScreen: screen.draw,
    });
  }, [onRig, mats, screen]);

  const seg = lite ? 24 : 48;

  return (
    <group name="StampantePlaceholder">
      {/* base */}
      <RoundedBox args={[3.1, 0.5, 3.0]} radius={0.08} smoothness={lite ? 2 : 4} position={[0.05, 0.25, 0.05]} material={mats.body} />
      <mesh position={[0.05, 0.505, 0.05]} material={mats.dark}>
        <boxGeometry args={[2.3, 0.01, 2.6]} />
      </mesh>
      {/* linea luminosa frontale */}
      <mesh position={[0.05, 0.1, 1.556]} material={mats.accentLine}>
        <boxGeometry args={[2.6, 0.012, 0.01]} />
      </mesh>

      {/* piatto (asse Y stampante → z) */}
      <group ref={bed} name="Piatto" position={[0, 0.5, 0]}>
        <mesh position={[0, 0.035, 0]} material={mats.bodyLight}>
          <boxGeometry args={[2.05, 0.05, 2.05]} />
        </mesh>
        <mesh position={[0, 0.07, 0]} material={mats.plate}>
          <boxGeometry args={[1.95, 0.03, 1.95]} />
        </mesh>
      </group>

      {/* torre Z */}
      <mesh position={[-1.42, 2.15, -0.1]} material={mats.body}>
        <boxGeometry args={[0.34, 3.3, 0.46]} />
      </mesh>
      <mesh position={[-1.42, 2.15, 0.135]} material={mats.dark}>
        <boxGeometry args={[0.07, 3.1, 0.02]} />
      </mesh>
      <mesh position={[-1.42, 3.82, -0.1]} material={mats.bodyLight}>
        <boxGeometry args={[0.4, 0.05, 0.52]} />
      </mesh>

      {/* bobina di filamento in cima */}
      <group position={[-1.42, 4.02, -0.1]} rotation={[0, 0, Math.PI / 2]}>
        <mesh material={mats.filament}>
          <cylinderGeometry args={[0.43, 0.43, 0.26, seg]} />
        </mesh>
        {[0.145, -0.145].map((y) => (
          <mesh key={y} position={[0, y, 0]} material={mats.bodyLight}>
            <cylinderGeometry args={[0.5, 0.5, 0.03, seg]} />
          </mesh>
        ))}
        <mesh material={mats.dark}>
          <cylinderGeometry args={[0.16, 0.16, 0.33, 24]} />
        </mesh>
      </group>

      {/* braccio a sbalzo (asse Z stampante → y) */}
      <group ref={arm} name="Braccio" position={[0, PRINTER.armRestY, 0]}>
        <RoundedBox args={[2.75, 0.24, 0.32]} radius={0.04} smoothness={2} position={[0.125, 0, 0]} material={mats.body} />
        <RoundedBox args={[0.5, 0.42, 0.62]} radius={0.05} smoothness={2} position={[-1.42, 0, -0.1]} material={mats.bodyLight} />

        {/* testina (asse X) */}
        <group ref={head} name="Testina" position={[0, 0, PRINTER.nozzleZ]}>
          <RoundedBox args={[0.44, 0.58, 0.36]} radius={0.06} smoothness={lite ? 2 : 4} position={[0, -0.08, 0]} material={mats.headMat} />
          {/* ventola frontale */}
          <mesh position={[0, -0.06, 0.182]} rotation={[Math.PI / 2, 0, 0]} material={mats.dark}>
            <cylinderGeometry args={[0.12, 0.12, 0.01, 32]} />
          </mesh>
          {/* blocco riscaldante + ugello */}
          <mesh position={[0, -0.43, 0]} material={mats.metal}>
            <boxGeometry args={[0.16, 0.1, 0.16]} />
          </mesh>
          <mesh position={[0, -0.51, 0]} material={mats.nozzle}>
            <cylinderGeometry args={[0.045, 0.012, 0.1, 16]} />
          </mesh>
          {/* LED sotto la testina */}
          <mesh name="LED" position={[0, -0.385, 0.17]} material={mats.led}>
            <boxGeometry args={[0.3, 0.02, 0.03]} />
          </mesh>
          <pointLight ref={ledLight} position={[0, -0.45, 0.12]} intensity={0} distance={2.2} decay={1.6} color="#fff1dc" />
        </group>
      </group>

      {/* schermo frontale */}
      <group name="Schermo" position={[1.08, 0.3, 1.575]} rotation={[-0.32, 0, 0]}>
        <mesh material={mats.bodyLight}>
          <boxGeometry args={[0.66, 0.44, 0.04]} />
        </mesh>
        <mesh position={[0, 0, 0.021]} material={mats.screenMat}>
          <planeGeometry args={[0.58, 0.36]} />
        </mesh>
      </group>
    </group>
  );
}
