# V-CUSTOM — sito

Sito di V-CUSTOM, laboratorio di stampa 3D (Bambu Lab A1 mini). Non è un e-commerce: tutto porta al **preventivo**.

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · React Three Fiber + drei · GSAP ScrollTrigger + Lenis · zod + react-hook-form · Resend.

## Avvio

```bash
npm install
cp .env.example .env.local   # poi compila i valori
npm run dev                  # http://localhost:3000
```

Senza `RESEND_API_KEY` in sviluppo il preventivo viene solo stampato nel terminale (in produzione restituisce un errore chiaro).

## Sito privato (password)

Con la variabile `SITE_PASSWORD` impostata l'intero sito (pagine, API, immagini, modello 3D) è accessibile solo dopo aver inserito la password nella pagina `/accesso`. L'accesso resta valido 30 giorni su quel browser (cookie firmato); cambiando la password tutti devono reinserirla. Per uscire: `/api/accesso`. Per andare online pubblicamente basta rimuovere la variabile (su Vercel: rimuovila e rifai il deploy). Mentre è privato il sito invia anche `X-Robots-Tag: noindex`.

## Cosa sostituire

| Cosa | Dove |
| --- | --- |
| Modello 3D della stampante | `public/models/a1mini.glb` (vedi sotto) |
| Foto/video dei lavori | `public/lavori/` + elenco in `src/data/lavori.ts` |
| Colore accento del brand | `--accent` in `src/app/globals.css` (vale anche per la scena 3D) |
| WhatsApp, email, Instagram, URL sito | variabili `NEXT_PUBLIC_*` in `.env.local` / Vercel |
| Chiave Resend e destinatario | `RESEND_API_KEY`, `QUOTE_TO_EMAIL`, `QUOTE_FROM_EMAIL` |
| Prezzi e testi pagina NFC | `src/data/nfc.ts` |
| Dati del titolare (privacy) | `src/app/privacy/page.tsx` |
| Immagine di condivisione social | `src/app/opengraph-image.png` (1200×630) |

### Modello `a1mini.glb`

- Mettilo in `public/models/a1mini.glb`: viene rilevato in automatico in fase di build, altrimenti si usa la stampante procedurale (`src/components/experience/Printer.tsx`).
- Compressione Draco supportata (decoder in `public/draco/`).
- Nomi dei nodi da usare nel modello (bastano che *contengano* la parola, maiuscole indifferenti):
  - `Testina` (o `Head`) → si muove sull'asse X
  - `Piatto` (o `Bed`) → si muove sull'asse Y della stampante
  - `Braccio` (o `Arm`) → sale e scende (asse Z); meglio se `Testina` è figlia di `Braccio`
  - `Schermo` (o `Screen`) e `LED` → si illuminano all'accensione
- Il modello viene scalato e centrato da solo (altezza target in `printer-config.ts`). Se il pezzo stampato non risulta sotto l'ugello, ritocca `plateTop`, `nozzleDrop` e `nozzleZ` in `src/components/experience/printer-config.ts`.

## Struttura

```
src/app/                    pagine (home, lavori, nfc, preventivo, contatti, privacy), sitemap, robots, API
src/app/api/preventivo/     invio email con Resend (+ /upload per Vercel Blob)
src/components/experience/  scena 3D a scroll: timeline.ts (tutto è funzione dello scroll), Scene.tsx, Printer.tsx
src/components/quote/       modulo preventivo a passaggi + pagina di conferma
src/data/                   contenuti facili da aggiornare (lavori, NFC)
src/lib/quote.ts            schema zod condiviso client/server, riepilogo email/WhatsApp
```

## Prestazioni e accessibilità

- Il 3D si carica in modo pigro; su mobile alla prima interazione (o dopo 6 s), con un poster statico immediato. Mobile: niente post-processing, DPR max 1,5, meno luci.
- `prefers-reduced-motion` o WebGL assente → versione statica con immagini (`public/experience/step-*.webp`). Puoi vederla con `/?statico`.
- Lighthouse mobile (build locale): performance 90–99, accessibilità/best practice/SEO 100.

## Deploy su Vercel

1. Importa il repository su Vercel (framework rilevato in automatico).
2. Imposta le variabili d'ambiente di `.env.example`.
3. **Allegati fino a 10 MB**: le funzioni Vercel accettano al massimo 4,5 MB per richiesta. Crea uno store **Blob** nel progetto (Storage → Blob): `BLOB_READ_WRITE_TOKEN` viene aggiunta da sola e il modulo carica i file direttamente su Blob, poi li allega all'email.
4. Per inviare a qualunque indirizzo con Resend serve un dominio verificato (`QUOTE_FROM_EMAIL`).
