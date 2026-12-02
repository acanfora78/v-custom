"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import type { CategoriaId, Lavoro, categorie as Categorie } from "@/data/lavori";

type Props = { lavori: Lavoro[]; categorie: typeof Categorie };

export function Gallery({ lavori, categorie }: Props) {
  const [filtro, setFiltro] = useState<CategoriaId | "tutti">("tutti");
  const visibili = useMemo(() => (filtro === "tutti" ? lavori : lavori.filter((l) => l.categoria === filtro)), [lavori, filtro]);
  const label = (id: CategoriaId) => categorie.find((c) => c.id === id)?.label ?? id;

  const opzioni = [{ id: "tutti" as const, label: "Tutti" }, ...categorie];

  return (
    <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
      <div role="group" aria-label="Filtra per categoria" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
        {opzioni.map((c) => {
          const attivo = filtro === c.id;
          const n = c.id === "tutti" ? lavori.length : lavori.filter((l) => l.categoria === c.id).length;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={attivo}
              onClick={() => setFiltro(c.id)}
              className={`shrink-0 rounded-full border px-4 py-2 font-mono text-xs uppercase tracking-[0.12em] transition-colors ${
                attivo ? "border-accent bg-accent text-accent-ink" : "border-line-strong text-fg-soft hover:border-fg-soft hover:text-fg"
              }`}
            >
              {c.label} <span className={attivo ? "opacity-70" : "text-muted"}>{n}</span>
            </button>
          );
        })}
      </div>

      <p className="sr-only" aria-live="polite">
        {visibili.length} lavori mostrati
      </p>

      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {visibili.map((l, i) => (
          <li key={l.id} className="group overflow-hidden rounded-2xl border border-line bg-elev">
            <div className="relative aspect-[4/3] overflow-hidden bg-elev-2">
              {l.media.tipo === "immagine" ? (
                <Image
                  src={l.media.src}
                  alt={l.media.alt}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  priority={i < 3}
                />
              ) : (
                <video
                  src={l.media.src}
                  poster={l.media.poster}
                  aria-label={l.media.alt}
                  className="h-full w-full object-cover"
                  muted
                  loop
                  playsInline
                  autoPlay
                  preload="none"
                />
              )}
              <span className="absolute left-3 top-3 rounded-full bg-bg/75 px-3 py-1 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-fg-soft backdrop-blur">
                {label(l.categoria)}
              </span>
            </div>
            <div className="p-5">
              <h2 className="font-display text-lg font-bold">{l.titolo}</h2>
              <p className="mt-2 text-sm leading-relaxed text-fg-soft">{l.descrizione}</p>
              {l.dettagli && <p className="tech-label mt-4">{l.dettagli}</p>}
            </div>
          </li>
        ))}
      </ul>
      {visibili.length === 0 && <p className="py-16 text-center text-muted">Nessun lavoro in questa categoria, per ora.</p>}
    </section>
  );
}
