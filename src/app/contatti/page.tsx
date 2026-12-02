import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { WHATSAPP_NUMBER, instagramUrl, site, whatsappUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contatti",
  description: "Contatta V-CUSTOM: email, WhatsApp e Instagram. Laboratorio di stampa 3D in Campania, spedizioni in tutta Italia.",
  alternates: { canonical: "/contatti" },
  openGraph: { title: "Contatti · V-CUSTOM", url: "/contatti" },
};

export default function ContattiPage() {
  const waDisplay = WHATSAPP_NUMBER ? `+${WHATSAPP_NUMBER.replace(/^(\d{2})(\d{3})(\d+)/, "$1 $2 $3")}` : "Scrivici su WhatsApp";
  const items = [
    { k: "Email", v: site.email, href: `mailto:${site.email}`, ext: false },
    { k: "WhatsApp", v: waDisplay, href: whatsappUrl("Ciao V-CUSTOM! Vorrei un'informazione."), ext: true },
    { k: "Instagram", v: `@${site.instagram}`, href: instagramUrl, ext: true },
  ];
  return (
    <>
      <PageHeader kicker="Contatti" title="Parliamo del tuo progetto.">
        Per un prezzo preciso usa il <Link href="/preventivo" className="text-accent underline-offset-4 hover:underline">modulo di preventivo</Link>
        . Per tutto il resto, scrivici dove preferisci.
      </PageHeader>
      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-16 sm:px-6 md:grid-cols-3">
        {items.map((i) => (
          <a
            key={i.k}
            href={i.href}
            {...(i.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="group rounded-2xl border border-line bg-elev p-7 transition-colors hover:border-accent"
          >
            <span className="tech-label">{i.k}</span>
            <span className="mt-4 block break-words font-display text-xl font-bold sm:text-2xl">{i.v}</span>
            <span className="mt-6 inline-block font-mono text-xs uppercase tracking-[0.12em] text-muted group-hover:text-accent">Apri →</span>
          </a>
        ))}
      </section>
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="rounded-2xl border border-line p-7 sm:p-9">
          <span className="tech-label">Zona</span>
          <p className="mt-4 font-display text-2xl font-bold">{site.zone}</p>
          <p className="mt-2 max-w-xl text-fg-soft">{site.zoneDetail} Lavoriamo su appuntamento: niente negozio fisico, tutto parte dal preventivo.</p>
        </div>
      </section>
    </>
  );
}
