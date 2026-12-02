import type { Metadata } from "next";
import { Suspense } from "react";
import { AccessForm } from "./AccessForm";

export const metadata: Metadata = {
  title: "Accesso riservato",
  robots: { index: false, follow: false },
};

export default function AccessoPage() {
  return (
    <section className="relative grid min-h-[80svh] place-items-center overflow-hidden px-4 py-32">
      <div aria-hidden className="bg-grid absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <div className="relative w-full max-w-sm">
        <p className="tech-label flex items-center gap-3">
          <span aria-hidden className="h-px w-8 bg-accent" />
          Anteprima privata
        </p>
        <h1 className="mt-5 font-display text-4xl font-bold leading-tight">
          V<span className="text-accent">-</span>CUSTOM
        </h1>
        <p className="mt-3 text-fg-soft">Il sito è in lavorazione. Inserisci la password per entrare.</p>
        <Suspense fallback={<div className="mt-8 h-32 animate-pulse rounded-2xl bg-elev" />}>
          <AccessForm />
        </Suspense>
      </div>
    </section>
  );
}
