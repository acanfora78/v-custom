import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Informativa privacy",
  description: "Come V-CUSTOM tratta i dati inviati con la richiesta di preventivo.",
  alternates: { canonical: "/privacy" },
};

// NOTA: testo base da far verificare e completare (titolare, P.IVA, indirizzo) prima della pubblicazione.
export default function PrivacyPage() {
  return (
    <>
      <PageHeader kicker="Privacy" title="Informativa sul trattamento dei dati" />
      <article className="mx-auto max-w-3xl space-y-6 px-4 py-16 leading-relaxed text-fg-soft sm:px-6 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-fg">
        <p>
          Questa informativa descrive come {site.name} tratta i dati personali che invii tramite il modulo di richiesta
          preventivo, ai sensi del Regolamento UE 2016/679 (GDPR).
        </p>
        <h2>Titolare del trattamento</h2>
        <p>
          {site.name} — contatto: <a className="text-fg underline" href={`mailto:${site.email}`}>{site.email}</a>.
        </p>
        <h2>Dati raccolti e finalità</h2>
        <p>
          Nome, email, telefono, i dettagli del progetto e gli eventuali file allegati, usati esclusivamente per preparare e
          inviarti il preventivo e per ricontattarti in merito. Base giuridica: misure precontrattuali richieste
          dall&apos;interessato e consenso.
        </p>
        <h2>Conservazione</h2>
        <p>
          I dati sono conservati per il tempo necessario a gestire la richiesta e, in caso di ordine, per gli obblighi di legge.
          Gli allegati vengono eliminati al termine della lavorazione.
        </p>
        <h2>Fornitori</h2>
        <p>
          Il sito è ospitato su Vercel; le email sono inviate tramite Resend. La bozza del modulo è salvata solo nel tuo
          browser (localStorage) e puoi cancellarla con “Ricomincia”.
        </p>
        <h2>I tuoi diritti</h2>
        <p>
          Puoi chiedere in ogni momento accesso, rettifica o cancellazione dei tuoi dati scrivendo a {site.email}, e proporre
          reclamo al Garante per la protezione dei dati personali.
        </p>
      </article>
    </>
  );
}
