import Link from "next/link";
import { cacheLife } from "next/cache";
import { instagramUrl, nav, site, whatsappUrl } from "@/lib/site";

async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function Footer() {
  const year = await currentYear();
  return (
    <footer className="relative z-10 border-t border-line bg-bg">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-display text-2xl font-bold">
            V<span className="text-accent">-</span>CUSTOM
          </p>
          <p className="mt-3 max-w-sm text-fg-soft">{site.tagline} Oggetti personalizzati stampati in 3D, su preventivo.</p>
          <p className="tech-label mt-6">Stampante: {site.printer} · {site.zone}</p>
        </div>
        <div>
          <p className="tech-label mb-4">Pagine</p>
          <ul className="space-y-2">
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="text-fg-soft hover:text-fg">
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/preventivo" className="text-accent hover:underline">
                Richiedi preventivo
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="tech-label mb-4">Contatti</p>
          <ul className="space-y-2 text-fg-soft">
            <li>
              <a href={`mailto:${site.email}`} className="hover:text-fg">
                {site.email}
              </a>
            </li>
            <li>
              <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="hover:text-fg">
                WhatsApp
              </a>
            </li>
            <li>
              <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-fg">
                Instagram @{site.instagram}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="mx-auto max-w-7xl px-4 py-5 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted sm:px-6">
          © {year} {site.name} · Non vendiamo online: ogni pezzo nasce da un preventivo
        </p>
      </div>
    </footer>
  );
}
