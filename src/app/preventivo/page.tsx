import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/PageHeader";
import { QuoteForm } from "@/components/quote/QuoteForm";

export const metadata: Metadata = {
  title: "Richiedi un preventivo",
  description: "Richiedi un preventivo gratuito per il tuo oggetto stampato in 3D: portachiavi NFC, targhette, gadget con logo o oggetti su misura.",
  alternates: { canonical: "/preventivo" },
  openGraph: { title: "Richiedi un preventivo · V-CUSTOM", url: "/preventivo" },
};

export default function PreventivoPage() {
  // Se è configurato Vercel Blob gli allegati vengono caricati direttamente lì (niente limite di 4,5 MB).
  const blobEnabled = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  return (
    <>
      <PageHeader kicker="Preventivo gratuito" title="Raccontaci cosa vuoi stampare.">
        Sette passaggi veloci, circa due minuti. La bozza si salva da sola su questo dispositivo.
      </PageHeader>
      <section className="px-4 pb-24 pt-6 sm:px-6">
        <Suspense fallback={<div className="mx-auto h-96 max-w-3xl animate-pulse rounded-2xl bg-elev" />}>
          <QuoteForm blobEnabled={blobEnabled} />
        </Suspense>
      </section>
    </>
  );
}
