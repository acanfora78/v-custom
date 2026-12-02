"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { nav } from "@/lib/site";

export function Header() {
  const pathname = usePathname();
  // Il menu resta aperto solo sulla pagina in cui è stato aperto: cambiando pagina si chiude.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  // nella pagina di accesso (sito privato) niente navigazione
  if (pathname === "/accesso") return null;

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="font-display text-[1.05rem] font-bold tracking-[0.02em] text-fg"
          aria-label="V-CUSTOM — torna alla home"
        >
          V<span className="text-accent">-</span>CUSTOM
        </Link>

        <nav aria-label="Principale" className="hidden items-center gap-7 md:flex">
          {nav.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`font-mono text-[0.72rem] uppercase tracking-[0.14em] transition-colors hover:text-fg ${
                  active ? "text-fg" : "text-muted"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/preventivo"
            className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-ink transition-transform hover:scale-[1.03] active:scale-[0.98]"
          >
            Richiedi preventivo
          </Link>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full border border-line text-fg md:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? "Chiudi menu" : "Apri menu"}
            onClick={() => setOpenOn(open ? null : pathname)}
          >
            <span aria-hidden className="relative block h-3 w-4">
              <span
                className={`absolute left-0 top-0 h-px w-4 bg-current transition-transform ${open ? "translate-y-1.5 rotate-45" : ""}`}
              />
              <span
                className={`absolute bottom-0 left-0 h-px w-4 bg-current transition-transform ${open ? "-translate-y-1.5 -rotate-45" : ""}`}
              />
            </span>
          </button>
        </div>
      </div>
      {/* sfumatura per leggibilità sopra la scena */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-bg/90 to-transparent" />

      {open && (
        <nav
          id="menu-mobile"
          aria-label="Menu mobile"
          className="mx-4 rounded-2xl border border-line bg-elev/95 p-2 backdrop-blur md:hidden"
        >
          {[{ href: "/", label: "Home" }, ...nav].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-xl px-4 py-3 font-mono text-sm uppercase tracking-[0.12em] text-fg-soft hover:bg-elev-2 hover:text-fg"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
