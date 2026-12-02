"use client";

/* Scena R3F: gli oggetti Three.js vengono mutati ogni frame dentro useFrame, come da pratica R3F. */
/* eslint-disable react-hooks/immutability */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox, useProgress } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  Color,
  DirectionalLight,
  Group,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  RingGeometry,
  Vector3,
} from "three";
import { experienceStore as store } from "./store";
import { Printer, type PrinterRig } from "./Printer";
import { PART, PRINTER } from "./printer-config";
import { createCapHolderLogo, createKeychainAssets } from "./parts";
import { createNameplateText, createPhoneScreens, cssVar } from "./textures";
import {
  LAYERS_TOTAL,
  LAYER_MM,
  cameraAt,
  carouselIndex,
  lerp,
  local,
  printProgress,
  smoothstep,
} from "./timeline";

export type SceneProps = {
  hasModel: boolean;
  /** dispositivo mobile: scena semplificata */
  lite: boolean;
  active: boolean;
  onProgress?: (pct: number) => void;
  onReady?: () => void;
};

export default function Scene({ hasModel, lite, active, onProgress, onReady }: SceneProps) {
  const accent = useMemo(() => cssVar("--accent", "#ff5b14"), []);
  return (
    <Canvas
      dpr={lite ? [1, 1.5] : [1, 2]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: 35, near: 0.1, far: 60, position: [0.4, 2.3, 9.6] }}
      gl={{ antialias: !lite, powerPreference: "high-performance", alpha: false, stencil: false }}
      onCreated={({ gl }) => {
        gl.localClippingEnabled = true;
      }}
      aria-hidden
    >
      <color attach="background" args={["#0b0a09"]} />
      <fog attach="fog" args={["#0b0a09", 12, 28]} />
      <ProgressReporter onProgress={onProgress} />
      <World hasModel={hasModel} lite={lite} accent={accent} onReady={onReady} />
      {!lite && (
        <>
          <Environment resolution={128} frames={1}>
            <Lightformer form="rect" intensity={2} position={[0, 5, 2]} scale={[8, 2, 1]} />
            <Lightformer form="rect" intensity={1} position={[-6, 2, 0]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
            <Lightformer form="rect" intensity={0.6} color={accent} position={[6, 1, -2]} rotation-y={-Math.PI / 2} scale={[4, 2, 1]} />
          </Environment>
          <EffectComposer multisampling={4}>
            <Bloom mipmapBlur luminanceThreshold={0.9} luminanceSmoothing={0.2} intensity={0.85} radius={0.7} />
            <Vignette offset={0.25} darkness={0.65} />
          </EffectComposer>
        </>
      )}
    </Canvas>
  );
}

function ProgressReporter({ onProgress }: { onProgress?: (pct: number) => void }) {
  const { progress } = useProgress();
  useEffect(() => onProgress?.(progress), [progress, onProgress]);
  return null;
}

/* ─── Mondo ───────────────────────────────────────────────────────── */

const SHOW = new Vector3(0, 2.0, 2.2);
const PHONE_POS = new Vector3(0.55, 2.0, 2.25);

function World({ hasModel, lite, accent, onReady }: { hasModel: boolean; lite: boolean; accent: string; onReady?: () => void }) {
  const { camera, size, scene } = useThree();
  const rig = useRef<PrinterRig | null>(null);
  const parentScale = useRef({ head: 1, bed: 1, arm: 1 });
  const onRig = useCallback((r: PrinterRig) => {
    rig.current = r;
    const sy = (o: Object3D | null) => {
      if (!o?.parent) return 1;
      const v = new Vector3();
      o.parent.getWorldScale(v);
      return v.y || 1;
    };
    parentScale.current = { head: sy(r.head), bed: sy(r.bed), arm: sy(r.arm) };
  }, []);

  const kc = useMemo(() => createKeychainAssets(accent), [accent]);
  const phoneScreens = useMemo(() => createPhoneScreens(accent), [accent]);
  const nameplateText = useMemo(() => createNameplateText("GIULIA"), []);
  const capLogo = useMemo(() => createCapHolderLogo(), []);
  const mats = useMemo(
    () => ({
      filamentLight: new MeshStandardMaterial({ color: "#e9e4da", roughness: 0.55 }),
      filamentDark: new MeshStandardMaterial({ color: "#26231f", roughness: 0.6 }),
      accent: new MeshStandardMaterial({ color: accent, roughness: 0.45, emissive: new Color(accent), emissiveIntensity: 0.1 }),
      phoneBody: new MeshStandardMaterial({ color: "#121316", roughness: 0.3, metalness: 0.6 }),
      idle: new MeshBasicMaterial({ map: phoneScreens.idle, transparent: true }),
      profile: new MeshBasicMaterial({ map: phoneScreens.profile, transparent: true, opacity: 0 }),
      nameText: new MeshStandardMaterial({ color: accent, roughness: 0.45, alphaMap: nameplateText, transparent: true, emissive: new Color(accent), emissiveIntensity: 0.12 }),
      wave: new MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false }),
      floor: new MeshStandardMaterial({ color: "#0f0e0c", roughness: 0.95 }),
    }),
    [accent, phoneScreens, nameplateText],
  );
  const ringGeo = useMemo(() => new RingGeometry(0.2, 0.225, 48), []);

  // riferimenti agli oggetti animati
  const bedContent = useRef<Group>(null);
  const wire = useRef<Group>(null);
  const grid = useRef<LineSegments>(null);
  const tagCap = useRef<Mesh>(null);
  const logoCap = useRef<Mesh>(null);
  const kcOuter = useRef<Group>(null);
  const kcInner = useRef<Group>(null);
  const nameplate = useRef<Group>(null);
  const capHolder = useRef<Group>(null);
  const phone = useRef<Group>(null);
  const waves = useRef<Group>(null);
  const key = useRef<DirectionalLight>(null);
  const rim = useRef<DirectionalLight>(null);
  const show = useRef<DirectionalLight>(null);
  const ambient = useRef<{ intensity: number }>(null);

  const state = useRef({ p: store.progress, powerT: 0, ready: false, lastW: 0, lastH: 0, offX: 0, offY: 0 });
  const tmpPos = useMemo<[number, number, number]>(() => [0, 0, 0], []);
  const tmpTgt = useMemo<[number, number, number]>(() => [0, 0, 0], []);
  const v = useMemo(() => ({ a: new Vector3(), b: new Vector3(), c: new Vector3() }), []);

  useEffect(() => {
    const gridObj = grid.current;
    if (gridObj) {
      const m = gridObj.material as MeshBasicMaterial;
      m.transparent = true;
      m.opacity = 0;
      m.depthWrite = false;
    }
  }, []);

  useFrame((three, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const s = state.current;
    const t = three.clock.elapsedTime;

    if (!s.ready) {
      s.ready = true;
      onReady?.();
    }

    // progresso di scroll smorzato
    s.p += (store.progress - s.p) * (1 - Math.exp(-dt * 7));
    const p = s.p;

    // ── accensione (a tempo) ──
    s.powerT += dt;
    const pt = s.powerT;
    const base = smoothstep(0.35, 2.1, pt);
    const flicker = pt < 1.25 ? (Math.sin(pt * 47) > -0.1 ? 1 : 0.25) : 1;
    const power = base * flicker;
    store.power = power;

    const l1 = local(1, p);
    const l3 = local(3, p);
    const l4 = local(4, p);
    const l5 = local(5, p);
    const printT = printProgress(p);
    const act = smoothstep(0, 0.02, printT) * (1 - smoothstep(0.97, 1, printT));

    // ── camera ──
    cameraAt(p, tmpPos, tmpTgt);
    // schermi stretti (telefono in verticale): la camera arretra per non tagliare la scena
    const aspect = size.width / size.height;
    const k = Math.min(1.9, Math.max(1, 0.85 / aspect));
    if (k !== 1) for (let i = 0; i < 3; i++) tmpPos[i] = tmpTgt[i] + (tmpPos[i] - tmpTgt[i]) * k;
    const parallax = lite ? 0 : 0.18;
    camera.position.set(tmpPos[0] + three.pointer.x * parallax, tmpPos[1] + three.pointer.y * parallax * 0.5, tmpPos[2]);
    camera.lookAt(tmpTgt[0], tmpTgt[1], tmpTgt[2]);
    // inquadratura decentrata: su desktop la scena sta a destra del testo, su mobile sopra
    const cam = camera as PerspectiveCamera;
    // (data-capture: usato solo dallo script che genera le immagini statiche, inquadratura centrata)
    const centered = document.documentElement.dataset.capture === "1";
    const wantX = size.width >= 768 && !centered ? -0.17 * size.width : 0;
    const wantY = size.width >= 768 || centered ? 0 : 0.17 * size.height;
    if (s.lastW !== size.width || s.lastH !== size.height || s.offX !== wantX || s.offY !== wantY) {
      s.lastW = size.width;
      s.lastH = size.height;
      s.offX = wantX;
      s.offY = wantY;
      cam.setViewOffset(size.width, size.height, wantX, wantY, size.width, size.height);
    }

    // ── luci ──
    const showLight = smoothstep(0, 0.3, l3) * (1 - smoothstep(0.2, 0.6, l5));
    if (ambient.current) ambient.current.intensity = 0.18 * power + 0.02;
    if (key.current) key.current.intensity = 2.1 * power;
    if (rim.current) rim.current.intensity = 1.6 * power;
    if (show.current) show.current.intensity = 2.2 * showLight;
    scene.environmentIntensity = 0.7 * power;
    // nebbia: durante prodotti e NFC la stampante sfuma nel buio e restano gli oggetti
    if (scene.fog && "near" in scene.fog) {
      scene.fog.near = lerp(12 * k, 2.7 * k, showLight);
      scene.fog.far = lerp(28 * k, 5.4 * k, showLight);
    }

    // ── stampante ──
    const r = rig.current;
    const engage = smoothstep(0.5, 1, l1) * (1 - smoothstep(0.0, 0.25, l3));
    const armPrintY = PRINTER.plateTop + PRINTER.nozzleDrop + kc.height * printT + 0.004;
    const armY = lerp(PRINTER.armRestY, armPrintY, engage);
    const headX = (Math.sin(t * 6.3) * 0.8 + Math.sin(t * 13.1) * 0.2) * PRINTER.headTravelX * act;
    const bedZ = Math.sin(t * 3.7 + 1) * PRINTER.bedTravel * act;
    if (r) {
      const ps = parentScale.current;
      if (r.arm) r.arm.position.y = r.rest.arm.y + (armY - PRINTER.armRestY) / ps.arm;
      if (r.head) {
        r.head.position.x = r.rest.head.x + headX / ps.head;
        if (!r.headFollowsArm) r.head.position.y = r.rest.head.y + (armY - PRINTER.armRestY) / ps.head;
      }
      if (r.bed) r.bed.position.z = r.rest.bed.z + bedZ / ps.bed;
      for (const m of r.screen) m.emissiveIntensity = power * 1.15;
      for (const m of r.led) m.emissiveIntensity = power * (2.2 + act * 1.2);
      if (r.ledLight) r.ledLight.intensity = power * (lite ? 1.0 : 1.35);
      r.drawScreen?.(Math.round(printT * LAYERS_TOTAL));
    }

    // HUD tecnico
    const layer = Math.round(printT * LAYERS_TOTAL);
    store.hud.layer = layer;
    store.hud.x = 90 + headX * 100;
    store.hud.y = 90 + bedZ * 100;
    store.hud.z = layer * LAYER_MM;
    store.hud.nozzle = Math.round(lerp(25, 220, smoothstep(0.3, 1, engage + act)));
    store.hud.bed = Math.round(lerp(25, 65, smoothstep(0.2, 1, engage + act)));

    // ── contenuto del piatto: griglia, anteprima slicer, layer corrente ──
    const detach = smoothstep(0.02, 0.3, l3);
    if (bedContent.current) bedContent.current.position.set(0, PRINTER.plateTop, bedZ);
    const wireIn = smoothstep(0.08, 0.4, l1);
    const settle = smoothstep(0.35, 0.85, l1);
    if (wire.current) {
      wire.current.position.y = (1 - settle) * 0.45 + Math.sin(t * 1.4) * 0.02 * (1 - settle);
      wire.current.scale.y = 1 + (1 - settle) * 3.2; // layer "esplosi" che si compattano
      wire.current.rotation.y = (1 - settle) * (t * 0.35);
    }
    kc.wireMat.opacity = wireIn * (1 - 0.7 * printT) * (1 - detach);
    kc.contourMat.opacity = wireIn * 0.5 * (1 - 0.6 * printT) * (1 - detach);
    if (grid.current) (grid.current.material as MeshBasicMaterial).opacity = smoothstep(0.05, 0.35, l1) * 0.35 * (1 - smoothstep(0.4, 1, printT));

    const capY = kc.height * printT;
    kc.capMat.opacity = act * 0.95;
    if (tagCap.current) {
      tagCap.current.visible = act > 0 && capY < PART.baseHeight;
      tagCap.current.position.y = capY + 0.0015;
    }
    if (logoCap.current) {
      logoCap.current.visible = act > 0 && capY >= PART.baseHeight;
      logoCap.current.position.y = capY + 0.0015;
    }

    // ── piano di taglio: il pezzo cresce strato per strato ──
    kc.clip.constant = l3 > 0.001 || printT >= 0.999 ? 100 : PRINTER.plateTop - 0.002 + capY;

    // ── portachiavi: dal piatto al primo piano, poi verso lo smartphone ──
    const c = carouselIndex(p);
    const slot = (i: number, out: Vector3) => {
      const d = i - c;
      out.set(SHOW.x + d * 1.45, SHOW.y + Math.min(1.5, Math.abs(d)) * 0.1, SHOW.z - Math.min(1.5, Math.abs(d)) * 1.7);
      return out;
    };
    const onBed = v.a.set(0, PRINTER.plateTop, bedZ + PRINTER.nozzleZ);
    const kcPos = slot(0, v.b);
    kcPos.lerpVectors(onBed, kcPos, detach);
    kcPos.y += Math.sin(detach * Math.PI) * 0.6;
    let kcScale = lerp(1, 1.55, detach) * (1 - 0.35 * Math.min(1, Math.abs(c)));
    let tilt = detach * (Math.PI / 2 - 0.18);
    // un giro completo mentre si stacca, poi si ferma di fronte alla camera
    let spin = detach * (smoothstep(0.05, 0.34, l3) * Math.PI * 2 + Math.sin(t * 0.7) * 0.25);

    const nfcIn = smoothstep(0.05, 0.45, l4);
    const tap = smoothstep(0.42, 0.6, l4);
    if (l4 > 0) {
      const near = v.c.set(-0.75, 1.9, 2.6);
      kcPos.lerp(near, nfcIn);
      const touch = v.a.set(-0.02, 1.5, 2.36);
      kcPos.lerp(touch, tap);
      kcPos.y += Math.sin(t * 2) * 0.02 * nfcIn;
      kcScale = lerp(kcScale, 0.58, nfcIn);
      tilt = lerp(tilt, Math.PI / 2 - 0.1, nfcIn);
      spin = lerp(spin, -0.35 + tap * 0.25, nfcIn);
    }
    kcScale *= 1 - smoothstep(0.0, 0.3, l5);
    if (kcOuter.current) {
      kcOuter.current.position.copy(kcPos);
      kcOuter.current.rotation.y = spin;
      kcOuter.current.scale.setScalar(Math.max(kcScale, 0.0001));
    }
    if (kcInner.current) kcInner.current.rotation.x = tilt;

    // ── carosello: targhetta e porta-cappellini ──
    const appear = smoothstep(0.15, 0.35, l3) * (1 - smoothstep(0.0, 0.2, l4));
    const place = (g: Group | null, i: number) => {
      if (!g) return;
      slot(i, g.position);
      const d = Math.abs(i - c);
      const sc = appear * (1 - 0.35 * Math.min(1, d)) * 1.05;
      g.scale.setScalar(Math.max(sc, 0.0001));
      g.visible = sc > 0.001;
      g.rotation.y = Math.sin(t * 0.6 + i) * 0.3 + (i - c) * 0.6;
    };
    place(nameplate.current, 1);
    place(capHolder.current, 2);

    // ── smartphone + onda NFC ──
    const phoneS = smoothstep(0.0, 0.25, l4) * (1 - smoothstep(0.0, 0.3, l5));
    if (phone.current) {
      phone.current.visible = phoneS > 0.001;
      phone.current.scale.setScalar(Math.max(phoneS, 0.0001));
      phone.current.position.set(PHONE_POS.x, PHONE_POS.y - (1 - phoneS) * 0.4, PHONE_POS.z);
      phone.current.rotation.y = -0.28 + Math.sin(t * 0.8) * 0.03;
    }
    mats.profile.opacity = smoothstep(0.58, 0.64, l4);
    mats.idle.opacity = 1 - mats.profile.opacity;
    const waveOn = smoothstep(0.5, 0.6, l4) * phoneS;
    if (waves.current) {
      waves.current.visible = waveOn > 0.001;
      waves.current.position.set(kcPos.x + 0.25, kcPos.y + 0.1, kcPos.z + 0.05);
      waves.current.children.forEach((w, i) => {
        const ph = (t * 0.9 + i / 3) % 1;
        w.scale.setScalar(0.3 + ph * 1.4);
        ((w as Mesh).material as MeshBasicMaterial).opacity = (1 - ph) * waveOn * 0.9;
      });
    }
  });

  return (
    <>
      {/* luci */}
      <ambientLight ref={ambient as never} intensity={0} />
      <directionalLight ref={key} position={[4, 7, 6]} intensity={0} color="#fff3e6" />
      <directionalLight ref={rim} position={[-6, 4, -5]} intensity={0} color={lite ? "#ffd9c4" : accent} />
      <directionalLight ref={show} position={[0, 4, 6]} intensity={0} color="#ffffff" />

      {/* pavimento / banco di lavoro */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} material={mats.floor}>
        <planeGeometry args={[40, 40]} />
      </mesh>

      <Printer hasModel={hasModel} accent={accent} onRig={onRig} lite={lite} />

      {/* contenuto del piatto (segue l'asse Y del piatto) */}
      <group ref={bedContent}>
        <gridHelper ref={grid as never} args={[1.9, 19, accent, accent]} position={[0, 0.002, 0]} />
        <group ref={wire} position={[0, 0, PRINTER.nozzleZ]}>
          {kc.wireGeo.map((g, i) => (
            <lineSegments key={`w${i}`} geometry={g} material={kc.wireMat} />
          ))}
          {kc.contourGeo.map((g, i) => (
            <lineSegments key={`c${i}`} geometry={g} material={kc.contourMat} />
          ))}
        </group>
        <group position={[0, 0, PRINTER.nozzleZ]}>
          <mesh ref={tagCap} geometry={kc.tagCapGeo} material={kc.capMat} visible={false} />
          <mesh ref={logoCap} geometry={kc.logoCapGeo} material={kc.capMat} visible={false} />
        </group>
      </group>

      {/* portachiavi stampato */}
      <group ref={kcOuter}>
        <group ref={kcInner}>
          <mesh geometry={kc.tagGeo} material={kc.tagMat} />
          <mesh geometry={kc.logoGeo} material={kc.logoMat} />
        </group>
      </group>

      {/* targhetta con nome */}
      <group ref={nameplate} visible={false}>
        <RoundedBox args={[1.5, 0.46, 0.08]} radius={0.04} smoothness={2} material={mats.filamentLight} />
        <mesh position={[0, 0, 0.045]} material={mats.nameText}>
          <planeGeometry args={[1.36, 0.4]} />
        </mesh>
        {[-0.66, 0.66].map((x) => (
          <mesh key={x} position={[x, 0, 0.041]} rotation-x={Math.PI / 2} material={mats.filamentDark}>
            <cylinderGeometry args={[0.025, 0.025, 0.01, 16]} />
          </mesh>
        ))}
      </group>

      {/* porta-cappellini con logo */}
      <group ref={capHolder} visible={false}>
        <RoundedBox args={[0.62, 1.0, 0.07]} radius={0.05} smoothness={2} material={mats.filamentDark} />
        <mesh position={[0, -0.12, 0.04]} rotation={[0, 0, Math.PI]} material={mats.filamentDark}>
          <torusGeometry args={[0.22, 0.045, 12, 32, Math.PI]} />
        </mesh>
        <mesh position={[0, -0.12, 0.04]} rotation={[-Math.PI / 2.4, 0, 0]} material={mats.filamentDark}>
          <cylinderGeometry args={[0.045, 0.045, 0.01, 12]} />
        </mesh>
        <mesh position={[0, 0.27, 0.035]} rotation-x={Math.PI / 2} material={mats.accent}>
          <cylinderGeometry args={[0.17, 0.17, 0.02, 40]} />
        </mesh>
        <mesh geometry={capLogo} position={[0, 0.27, 0.045]} rotation-x={Math.PI / 2} scale={0.62} material={mats.filamentDark} />
      </group>

      {/* smartphone stilizzato */}
      <group ref={phone} visible={false}>
        <RoundedBox args={[0.78, 1.56, 0.08]} radius={0.08} smoothness={lite ? 2 : 4} material={mats.phoneBody} />
        <mesh position={[0, 0, 0.041]} material={mats.idle}>
          <planeGeometry args={[0.7, 1.44]} />
        </mesh>
        <mesh position={[0, 0, 0.042]} material={mats.profile}>
          <planeGeometry args={[0.7, 1.44]} />
        </mesh>
      </group>

      {/* onde NFC */}
      <group ref={waves} visible={false}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={ringGeo} material={i === 0 ? mats.wave : mats.wave.clone()} />
        ))}
      </group>
    </>
  );
}
