import type { Metadata } from "next";
import { CtaBand, PageHeader } from "@/components/PageHeader";
import { Gallery } from "@/components/lavori/Gallery";
import { categorie, lavori } from "@/data/lavori";

export const metadata: Metadata = {
  title: "Lavori",
  description: "Galleria dei lavori stampati in 3D da V-CUSTOM: portachiavi NFC, targhette con nome, gadget con logo e oggetti su misura.",
  alternates: { canonical: "/lavori" },
  openGraph: { title: "Lavori · V-CUSTOM", url: "/lavori" },
};

export default function LavoriPage() {
  return (
    <>
      <PageHeader kicker="Galleria" title="Lavori usciti dal piatto.">
        Pezzi veri, stampati per persone e attività. Filtra per categoria e prendi spunto per il tuo progetto.
      </PageHeader>
      <Gallery lavori={lavori} categorie={categorie} />
      <CtaBand title="Hai visto qualcosa che ti piace?" text="Descrivici la tua idea: ti mandiamo un preventivo e un'anteprima prima di stampare." />
    </>
  );
}
