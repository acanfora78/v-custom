"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { whatsappUrl } from "@/lib/site";
import { SENT_KEY } from "@/lib/quote";

type Sent = { nome: string; whatsapp: string; righe: [string, string][] };

export function Sent() {
  const [data, setData] = useState<Sent | null>(null);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(SENT_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- valore disponibile solo nel browser
      if (raw) setData(JSON.parse(raw) as Sent);
    } catch {
      /* storage non disponibile: mostriamo la versione generica */
    }
  }, []);

  const message = data?.whatsapp ?? "Ciao V-CUSTOM! Ho appena inviato una richiesta di preventivo dal sito.";

  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="bg-grid absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      <div className="relative mx-auto max-w-3xl px-4 pb-24 pt-36 sm:px-6">
        <p className="tech-label flex items-center gap-3">
          <span aria-hidden className="grid size-6 place-items-center rounded-full bg-accent text-accent-ink">✓</span>
          Layer 28/28 · richiesta completata
        </p>
        <h1 className="mt-6 font-display text-4xl font-bold leading-tight sm:text-6xl">
          Grazie{data?.nome ? `, ${data.nome.split(" ")[0]}` : ""}!
          <span className="block text-fg-soft">La tua richiesta è arrivata.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-fg-soft">
          Ti rispondiamo in giornata con prezzo e tempi. Se vuoi accelerare, scrivici anche su WhatsApp: il messaggio è già
          pronto con il riepilogo.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a
            href={whatsappUrl(message)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-accent-ink transition-transform hover:scale-[1.03]"
          >
            Scrivici anche su WhatsApp
          </a>
          <Link href="/lavori" className="rounded-full border border-line-strong px-6 py-3 hover:border-fg-soft">
            Guarda i lavori
          </Link>
        </div>
        {data?.righe?.length ? (
          <div className="mt-12 rounded-2xl border border-line bg-elev p-6">
            <p className="tech-label mb-4">Riepilogo inviato</p>
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
              {data.righe.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd className="break-words text-fg-soft">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </div>
    </section>
  );
}
