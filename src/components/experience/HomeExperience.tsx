"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { experienceStore as store } from "./store";
import { LAYERS_TOTAL, SHOWCASE, STEPS, carouselIndex } from "./timeline";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

type Mode = "pending" | "3d" | "static";

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function HomeExperience({ hasModel }: { hasModel: boolean }) {
  const [mode, setMode] = useState<Mode>("pending");
  const [lite, setLite] = useState(false);
  const [load3d, setLoad3d] = useState(false);
  const [pct, setPct] = useState(0);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const container = useRef<HTMLDivElement>(null);
  const assetPct = useRef(0);

  // 1) scegli la modalità: 3D, oppure statica (niente WebGL o prefers-reduced-motion)
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const forceStatic = new URLSearchParams(window.location.search).has("statico");
    const m: Mode = reduced || forceStatic || !hasWebGL() ? "static" : "3d";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- valore disponibile solo nel browser
    setLite(window.matchMedia("(max-width: 767px), (pointer: coarse)").matches);
    setMode(m);
  }, []);

  // 2) caricamento pigro del motore 3D.
  //    Desktop: appena il browser è libero. Mobile: alla prima interazione (scroll/tocco)
  //    o dopo qualche secondo, così il primo caricamento resta leggero; nel frattempo c'è il poster.
  useEffect(() => {
    if (mode !== "3d") return;
    let done = false;
    const start = () => {
      if (done) return;
      done = true;
      setLoad3d(true);
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | undefined;
    let tid: ReturnType<typeof setTimeout> | undefined;
    const events = ["pointerdown", "touchstart", "wheel", "scroll", "keydown"] as const;
    if (lite) {
      events.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }));
      tid = setTimeout(start, 6000);
    } else if (w.requestIdleCallback) {
      idleId = w.requestIdleCallback(start, { timeout: 1800 });
    } else {
      tid = setTimeout(start, 600);
    }
    return () => {
      events.forEach((e) => window.removeEventListener(e, start));
      if (idleId !== undefined) w.cancelIdleCallback?.(idleId);
      if (tid) clearTimeout(tid);
    };
  }, [mode, lite]);

  // percentuale del loader: download del motore (fino al 70%) + asset 3D (fino al 100%)
  useEffect(() => {
    if (mode !== "3d" || ready) return;
    const iv = setInterval(() => {
      setPct((cur) => {
        const engineTarget = load3d ? 70 : 12;
        const target = Math.max(engineTarget, 70 + assetPct.current * 0.3);
        return Math.min(99, cur + Math.max(0.4, (target - cur) * 0.12));
      });
    }, 60);
    return () => clearInterval(iv);
  }, [mode, load3d, ready]);

  const onProgress = useCallback((v: number) => {
    assetPct.current = v;
  }, []);
  const onReady = useCallback(() => {
    setPct(100);
    setReady(true);
  }, []);

  // 3) scroll → progresso condiviso + fade dei testi
  useEffect(() => {
    if (mode !== "3d" || !container.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const root = container.current;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          store.progress = self.progress;
        },
      });

      const sections = gsap.utils.toArray<HTMLElement>("[data-step]", root);
      sections.forEach((section, i) => {
        const copy = section.querySelector<HTMLElement>("[data-copy]");
        if (!copy) return;
        const first = i === 0;
        const last = i === sections.length - 1;
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: first ? "top top" : "top 70%",
            end: last ? "top 10%" : "bottom bottom",
            scrub: true,
          },
        });
        if (!first) tl.fromTo(copy, { autoAlpha: 0, y: 48 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: "power2.out" });
        tl.to(copy, { autoAlpha: 1, duration: first ? 0.55 : 0.5 });
        if (!last) tl.to(copy, { autoAlpha: 0, y: -48, duration: 0.25, ease: "power2.in" });
      });
    }, root);
    return () => ctx.revert();
  }, [mode]);

  // la scena smette di renderizzare quando si è scrollato oltre l'esperienza
  useEffect(() => {
    if (mode !== "3d" || !container.current) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "100px" });
    io.observe(container.current);
    return () => io.disconnect();
  }, [mode]);

  const isStatic = mode === "static";

  return (
    <div ref={container} className="relative" data-mode={mode}>
      {mode !== "static" && (
        // poster statico: visibile subito (anche prima dell'idratazione) finché la scena 3D non è pronta
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-1000"
          style={{ opacity: ready ? 0 : 1 }}
        >
          <Image
            src="/experience/step-0.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[50%_38%] opacity-80 md:object-[50%_50%] md:pl-[34vw]"
          />
        </div>
      )}
      {mode === "3d" && (
        <>
          <div
            aria-hidden
            className="fixed inset-0 z-0 transition-opacity duration-1000"
            style={{ opacity: ready ? 1 : 0, visibility: active ? "visible" : "hidden" }}
          >
            {load3d && <Scene hasModel={hasModel} lite={lite} active={active} onProgress={onProgress} onReady={onReady} />}
          </div>
          <Loader pct={pct} done={ready} />
          <Hud />
        </>
      )}

      {STEPS.map((step, i) => (
        <Step key={step.id} index={i} heightVh={step.heightVh} isStatic={isStatic} id={step.id}>
          {COPY[i]}
        </Step>
      ))}
    </div>
  );
}

/* ─── Sezioni ─────────────────────────────────────────────────────── */

function Step({
  index,
  heightVh,
  isStatic,
  id,
  children,
}: {
  index: number;
  heightVh: number;
  isStatic: boolean;
  id: string;
  children: ReactNode;
}) {
  const final = index === STEPS.length - 1;
  if (isStatic) {
    return (
      <section id={id} data-step className="relative border-b border-line/60 py-24 md:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 md:grid-cols-2">
          <div className={final ? "md:col-span-2" : ""}>{children}</div>
          {!final && (
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-elev">
              <Image
                src={`/experience/step-${index}.webp`}
                alt=""
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
                priority={index === 0}
              />
            </div>
          )}
        </div>
      </section>
    );
  }
  return (
    <section id={id} data-step className="relative z-10" style={{ height: `${heightVh}vh` }}>
      <div
        className={`top-0 flex items-end pb-10 md:sticky md:h-svh md:items-center md:pb-0 ${
          final ? "min-h-svh items-center pt-20" : "sticky h-svh"
        }`}
      >
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <div data-copy className={final ? "" : "max-w-[34rem]"}>
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

function Eyebrow({ n, children }: { n: string; children: ReactNode }) {
  return (
    <p className="tech-label mb-4 flex items-center gap-3">
      <span className="text-accent">{n}</span>
      <span aria-hidden className="h-px w-8 bg-line-strong" />
      {children}
    </p>
  );
}

const h2 = "font-display text-[2rem] font-bold leading-[1.05] tracking-tight sm:text-5xl";
const lead = "mt-5 text-base leading-relaxed text-fg-soft sm:text-lg";
/** pannello semitrasparente per leggibilità su mobile, sopra la scena */
const panel = "rounded-2xl bg-bg/55 p-5 backdrop-blur-[2px] md:bg-transparent md:p-0 md:backdrop-blur-none";

const COPY: ReactNode[] = [
  <div key="0" className={panel}>
    <Eyebrow n="00">Accensione</Eyebrow>
    <h1 className="font-display text-[2.6rem] font-extrabold leading-[0.95] tracking-tight sm:text-7xl">
      V<span className="text-accent">-</span>CUSTOM
      <span className="mt-3 block text-[1.45rem] font-medium leading-tight text-fg-soft sm:text-4xl">
        Lo immagini. <span className="text-fg">Lo stampiamo.</span>
      </span>
    </h1>
    <p className={lead}>
      Oggetti personalizzati stampati in 3D, uno strato alla volta. Niente catalogo: ogni pezzo nasce dal tuo preventivo.
    </p>
    <p className="tech-label mt-8 flex items-center gap-2">
      <span aria-hidden className="inline-block h-6 w-px animate-pulse bg-accent" /> Scorri per entrare nella stampante
    </p>
  </div>,

  <div key="1" className={panel}>
    <Eyebrow n="01">Il design</Eyebrow>
    <h2 className={h2}>Prima è un&apos;idea. Poi un file.</h2>
    <p className={lead}>
      Partiamo dal tuo logo, da un nome o da uno schizzo. Lo modelliamo e lo dividiamo in strati da 0,2&nbsp;mm, pronti per
      la stampante.
    </p>
    <p className="tech-label mt-6">Slicing · {LAYERS_TOTAL} layer · 0,2 mm · 2 colori</p>
  </div>,

  <div key="2" className={panel}>
    <Eyebrow n="02">La stampa</Eyebrow>
    <h2 className={h2}>Strato dopo strato.</h2>
    <p className={lead}>
      L&apos;ugello a 220&nbsp;°C deposita il filamento con precisione al decimo di millimetro. Più colori nello stesso pezzo,
      nessuno stampo, anche per un solo esemplare.
    </p>
    <HudInline />
  </div>,

  <div key="3" className={panel}>
    <Eyebrow n="03">Il prodotto</Eyebrow>
    <h2 className={h2}>Pronto da tenere in mano.</h2>
    <p className={lead}>Si stacca dal piatto ed è tuo. Qualche esempio di quello che stampiamo:</p>
    <ShowcaseList />
  </div>,

  <div key="4" className={panel}>
    <Eyebrow n="04">NFC</Eyebrow>
    <h2 className={h2}>Un tocco e i tuoi clienti arrivano sul tuo profilo.</h2>
    <p className={lead}>
      Dentro il portachiavi o la targhetta c&apos;è un chip NFC: basta avvicinare lo smartphone per aprire Instagram, le
      recensioni Google, il menu o il tuo sito. Nessuna app da installare.
    </p>
    <Link href="/nfc" className="mt-6 inline-flex items-center gap-2 font-mono text-sm uppercase tracking-[0.12em] text-accent hover:underline">
      NFC per attività <span aria-hidden>→</span>
    </Link>
  </div>,

  <div key="5" className="w-full">
    <div className="mx-auto max-w-4xl text-center">
      <Eyebrow n="05">
        <span>Tocca a te</span>
      </Eyebrow>
      <h2 className={`${h2} mx-auto max-w-2xl`}>Cosa vuoi stampare?</h2>
      <p className={`${lead} mx-auto max-w-xl`}>Scegli da dove partire: il preventivo è gratuito e ti rispondiamo in giornata.</p>
    </div>
    <div className="mx-auto mt-10 grid max-w-5xl gap-4 md:grid-cols-2">
      <ChoiceCard
        href="/preventivo?tipo=privato"
        kicker="Privati"
        title="Per te / un regalo"
        text="Targhette con nome, portachiavi, idee regalo, pezzi di ricambio su misura."
      />
      <ChoiceCard
        href="/preventivo?tipo=attivita"
        kicker="Aziende e negozi"
        title="Per la tua attività"
        text="Portachiavi e targhe NFC, gadget con logo, espositori, piccole serie."
        accent
      />
    </div>
  </div>,
];

function ChoiceCard({ href, kicker, title, text, accent }: { href: string; kicker: string; title: string; text: string; accent?: boolean }) {
  return (
    <Link
      href={href}
      className={`group relative flex min-h-56 flex-col justify-between overflow-hidden rounded-3xl border p-7 transition-all duration-300 hover:-translate-y-1 sm:min-h-64 sm:p-9 ${
        accent
          ? "border-accent bg-accent text-accent-ink"
          : "border-line-strong bg-elev/80 text-fg backdrop-blur hover:border-fg-soft"
      }`}
    >
      <span className={`font-mono text-[0.72rem] uppercase tracking-[0.16em] ${accent ? "text-accent-ink/70" : "text-muted"}`}>{kicker}</span>
      <span>
        <span className="block font-display text-3xl font-bold leading-tight sm:text-4xl">{title}</span>
        <span className={`mt-3 block max-w-sm text-[0.95rem] ${accent ? "text-accent-ink/80" : "text-fg-soft"}`}>{text}</span>
        <span className="mt-6 inline-flex items-center gap-2 font-semibold">
          Richiedi preventivo
          <span aria-hidden className="transition-transform group-hover:translate-x-1">
            →
          </span>
        </span>
      </span>
    </Link>
  );
}

/* ─── Carosello prodotti (lista sincronizzata con la scena) ───────── */

function ShowcaseList() {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    let raf = 0;
    let last = -1;
    const loop = () => {
      const idx = Math.round(carouselIndex(store.progress));
      if (idx !== last && ref.current) {
        last = idx;
        ref.current.querySelectorAll("li").forEach((li, i) => li.toggleAttribute("data-active", i === idx));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <ol ref={ref} className="mt-6 space-y-2">
      {SHOWCASE.map((s, i) => (
        <li
          key={s.id}
          data-active={i === 0 ? "" : undefined}
          className="flex items-center gap-4 rounded-xl border border-transparent px-3 py-2 text-fg-soft transition-colors data-[active]:border-line-strong data-[active]:bg-elev/70 data-[active]:text-fg"
        >
          <span className="font-mono text-xs text-accent">0{i + 1}</span>
          <span className="font-medium">{s.label}</span>
        </li>
      ))}
    </ol>
  );
}

/* ─── HUD tecnico (layer, temperature, coordinate) ───────────────── */

function useHud(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const el = ref.current;
      if (el) {
        const h = store.hud;
        const set = (k: string, v: string) => {
          const n = el.querySelector(`[data-k="${k}"]`);
          if (n && n.textContent !== v) n.textContent = v;
        };
        set("layer", `${String(h.layer).padStart(2, "0")}/${LAYERS_TOTAL}`);
        set("z", h.z.toFixed(2));
        set("x", h.x.toFixed(1));
        set("y", h.y.toFixed(1));
        set("nozzle", String(h.nozzle));
        set("bed", String(h.bed));
        const bar = el.querySelector<HTMLElement>("[data-k=bar]");
        if (bar) bar.style.transform = `scaleX(${h.layer / LAYERS_TOTAL})`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [ref]);
}

function HudInline() {
  const ref = useRef<HTMLDivElement>(null);
  useHud(ref);
  return (
    <div ref={ref} className="mt-7 rounded-xl border border-line-strong bg-bg/70 p-4 font-mono text-xs text-fg-soft backdrop-blur">
      <div className="flex items-baseline justify-between">
        <span className="tech-label">Layer</span>
        <span className="text-2xl text-fg tabular-nums">
          <span data-k="layer">00/{LAYERS_TOTAL}</span>
        </span>
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded bg-line">
        <div data-k="bar" className="h-full origin-left bg-accent" style={{ transform: "scaleX(0)" }} />
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2 tabular-nums">
        <div>
          <dt className="text-muted">Z mm</dt>
          <dd data-k="z">0.00</dd>
        </div>
        <div>
          <dt className="text-muted">Ugello °C</dt>
          <dd data-k="nozzle">25</dd>
        </div>
        <div>
          <dt className="text-muted">Piatto °C</dt>
          <dd data-k="bed">25</dd>
        </div>
        <div>
          <dt className="text-muted">X</dt>
          <dd data-k="x">90.0</dd>
        </div>
        <div>
          <dt className="text-muted">Y</dt>
          <dd data-k="y">90.0</dd>
        </div>
        <div>
          <dt className="text-muted">Ø</dt>
          <dd>0.4</dd>
        </div>
      </dl>
    </div>
  );
}

/** Mini-HUD fisso in basso a destra (desktop), coordinate live */
function Hud() {
  const ref = useRef<HTMLDivElement>(null);
  useHud(ref);
  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed bottom-5 right-6 z-20 hidden gap-5 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-muted md:flex"
    >
      <span>
        X <span data-k="x" className="text-fg-soft tabular-nums">90.0</span>
      </span>
      <span>
        Y <span data-k="y" className="text-fg-soft tabular-nums">90.0</span>
      </span>
      <span>
        Z <span data-k="z" className="text-fg-soft tabular-nums">0.00</span>
      </span>
      <span>
        L <span data-k="layer" className="text-accent tabular-nums">00</span>
      </span>
    </div>
  );
}

/* ─── Loader con percentuale ─────────────────────────────────────── */

function Loader({ pct, done }: { pct: number; done: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed bottom-5 left-4 z-30 w-56 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-muted transition-opacity duration-700 sm:left-6 ${
        done ? "opacity-0" : "opacity-100"
      }`}
    >
      <div className="flex justify-between">
        <span>{done ? "Stampante pronta" : "Avvio stampante"}</span>
        <span className="tabular-nums text-fg-soft">{Math.round(pct)}%</span>
      </div>
      <div className="mt-2 h-px bg-line">
        <div className="h-px origin-left bg-accent transition-transform duration-150" style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
    </div>
  );
}
