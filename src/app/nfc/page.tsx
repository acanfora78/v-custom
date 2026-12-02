import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand, PageHeader } from "@/components/PageHeader";
import { casiUso, passi, prezzi, settori } from "@/data/nfc";

export const metadata: Metadata = {
  title: "NFC per attività",
  description:
    "Portachiavi e targhe NFC stampati in 3D con il tuo logo: un tocco con lo smartphone apre Instagram, recensioni Google, menu o sito. Per bar, campi sportivi, parrucchieri e negozi.",
  alternates: { canonical: "/nfc" },
  openGraph: { title: "NFC per attività · V-CUSTOM", url: "/nfc" },
};

const icone: Record<string, React.ReactNode> = {
  instagram: (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
    </svg>
  ),
  recensioni: (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
    </svg>
  ),
  menu: (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M9 8h6M9 12h6M9 16h4" />
    </svg>
  ),
  sito: (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" />
    </svg>
  ),
};

export default function NfcPage() {
  return (
    <>
      <PageHeader kicker="NFC per attività" title={<>Un tocco e i tuoi clienti arrivano sul tuo profilo.</>}>
        Portachiavi e targhe stampati in 3D con il tuo logo e un chip NFC dentro. Il cliente avvicina lo smartphone e si apre
        la pagina che vuoi tu: Instagram, recensioni Google, menu, sito.
      </PageHeader>

      {/* Come funziona */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6" aria-labelledby="come-funziona">
        <h2 id="come-funziona" className="tech-label mb-10">
          Come funziona
        </h2>
        <ol className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
          {passi.map((p) => (
            <li key={p.n} className="bg-bg p-7 sm:p-9">
              <span className="font-mono text-sm text-accent">{p.n}</span>
              <h3 className="mt-4 font-display text-xl font-bold">{p.titolo}</h3>
              <p className="mt-3 leading-relaxed text-fg-soft">{p.testo}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Casi d'uso */}
      <section className="border-y border-line bg-elev/50" aria-labelledby="casi-uso">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <h2 id="casi-uso" className="font-display text-3xl font-bold sm:text-4xl">
            Cosa si apre con un tocco
          </h2>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {casiUso.map((c) => (
              <li key={c.id} className="rounded-2xl border border-line bg-bg p-6">
                <span className="grid size-11 place-items-center rounded-xl bg-accent/12 text-accent">
                  {icone[c.id]}
                </span>
                <h3 className="mt-5 font-semibold text-fg">{c.titolo}</h3>
                <p className="mt-2 text-sm leading-relaxed text-fg-soft">{c.testo}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Settori */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6" aria-labelledby="settori">
        <h2 id="settori" className="font-display text-3xl font-bold sm:text-4xl">
          Per chi è
        </h2>
        <ul className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2">
          {settori.map((s) => (
            <li key={s.titolo} className="border-t border-line-strong pt-6">
              <h3 className="font-display text-xl font-bold">{s.titolo}</h3>
              <p className="mt-2 leading-relaxed text-fg-soft">{s.testo}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Prezzi */}
      <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6" aria-labelledby="prezzi">
        <h2 id="prezzi" className="font-display text-3xl font-bold sm:text-4xl">
          Prezzi indicativi
        </h2>
        <p className="mt-3 max-w-2xl text-fg-soft">Il prezzo finale dipende da quantità, dimensioni e colori: il preventivo è gratuito.</p>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {prezzi.map((p) => (
            <li key={p.titolo} className="flex flex-col rounded-2xl border border-line bg-elev p-7">
              <h3 className="font-semibold">{p.titolo}</h3>
              <p className="mt-6">
                <span className="tech-label block">a partire da</span>
                <span className="font-display text-4xl font-bold text-accent">{p.da}</span>{" "}
                <span className="text-muted">{p.unita}</span>
              </p>
              <p className="mt-4 text-sm text-fg-soft">{p.note}</p>
              <Link
                href="/preventivo?tipo=attivita&prodotto=portachiavi-nfc"
                className="mt-auto pt-8 font-mono text-xs uppercase tracking-[0.12em] text-fg hover:text-accent"
              >
                Chiedi un preventivo →
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <CtaBand
        title="Vuoi i tuoi portachiavi NFC?"
        text="Mandaci logo e link: ti rispondiamo con prezzo, tempi e un'anteprima grafica."
        href="/preventivo?tipo=attivita&prodotto=portachiavi-nfc"
      />
    </>
  );
}
