import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ kicker, title, children }: { kicker: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="relative overflow-hidden border-b border-line">
      <div aria-hidden className="bg-grid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]" />
      <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-32 sm:px-6 md:pb-20 md:pt-40">
        <p className="tech-label mb-5 flex items-center gap-3">
          <span aria-hidden className="h-px w-8 bg-accent" />
          {kicker}
        </p>
        <h1 className="max-w-4xl font-display text-4xl font-bold leading-[1.02] tracking-tight sm:text-6xl">{title}</h1>
        {children && <div className="mt-6 max-w-2xl text-lg leading-relaxed text-fg-soft">{children}</div>}
      </div>
    </header>
  );
}

export function CtaBand({ title, text, href = "/preventivo", label = "Richiedi preventivo" }: { title: string; text: string; href?: string; label?: string }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-line-strong bg-elev p-8 sm:p-12 md:flex-row md:items-center">
        <div>
          <h2 className="font-display text-2xl font-bold sm:text-3xl">{title}</h2>
          <p className="mt-2 max-w-xl text-fg-soft">{text}</p>
        </div>
        <Link
          href={href}
          className="shrink-0 rounded-full bg-accent px-6 py-3 font-semibold text-accent-ink transition-transform hover:scale-[1.03]"
        >
          {label} →
        </Link>
      </div>
    </section>
  );
}
