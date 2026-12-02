/**
 * Galleria lavori — per aggiungere un lavoro:
 *  1. metti la foto (.jpg/.webp) o il video (.mp4) in /public/lavori/
 *  2. aggiungi un oggetto all'array `lavori` qui sotto.
 * Le immagini "esempio-*.webp" sono segnaposto generati dalla scena 3D: sostituiscile con le foto reali.
 */

export const categorie = [
  { id: "portachiavi-nfc", label: "Portachiavi NFC" },
  { id: "targhette", label: "Targhette" },
  { id: "gadget-logo", label: "Gadget con logo" },
  { id: "su-misura", label: "Su misura" },
] as const;

export type CategoriaId = (typeof categorie)[number]["id"];

export type Media =
  | { tipo: "immagine"; src: string; alt: string; width: number; height: number }
  | { tipo: "video"; src: string; poster?: string; alt: string };

export type Lavoro = {
  id: string;
  titolo: string;
  categoria: CategoriaId;
  descrizione: string;
  media: Media;
  /** dettagli tecnici opzionali mostrati in monospace */
  dettagli?: string;
};

export const lavori: Lavoro[] = [
  {
    id: "portachiavi-logo",
    titolo: "Portachiavi con logo bicolore",
    categoria: "portachiavi-nfc",
    descrizione: "Base scura e logo in rilievo nel colore del brand, con chip NFC integrato.",
    dettagli: "PLA · 2 colori · 28 layer",
    media: { tipo: "immagine", src: "/lavori/esempio-portachiavi.webp", alt: "Portachiavi nero con logo V arancione in rilievo", width: 1200, height: 900 },
  },
  {
    id: "targhetta-giulia",
    titolo: "Targhetta con nome",
    categoria: "targhette",
    descrizione: "Targhetta per porta o scrivania con nome in rilievo e fori per il fissaggio.",
    dettagli: "PLA · 150 × 46 mm",
    media: { tipo: "immagine", src: "/lavori/esempio-targhetta.webp", alt: "Targhetta chiara con la scritta GIULIA in arancione", width: 1200, height: 900 },
  },
  {
    id: "porta-cappellini",
    titolo: "Porta-cappellini con logo",
    categoria: "gadget-logo",
    descrizione: "Supporto da parete per cappellini con medaglione del logo: ideale per negozi e spogliatoi.",
    dettagli: "PETG · fissaggio a vite",
    media: { tipo: "immagine", src: "/lavori/esempio-porta-cappellini.webp", alt: "Porta-cappellini scuro da parete con logo arancione", width: 1200, height: 900 },
  },
  {
    id: "nfc-recensioni",
    titolo: "Portachiavi NFC per recensioni",
    categoria: "portachiavi-nfc",
    descrizione: "Un tocco con lo smartphone apre il profilo o la pagina delle recensioni dell'attività.",
    dettagli: "NFC NTAG213 · programmato",
    media: { tipo: "immagine", src: "/lavori/esempio-nfc.webp", alt: "Portachiavi avvicinato a uno smartphone che mostra un profilo", width: 1200, height: 900 },
  },
  {
    id: "stampa-in-corso",
    titolo: "Prototipo su misura",
    categoria: "su-misura",
    descrizione: "Dal tuo schizzo o file 3D al pezzo stampato: ricambi, supporti, prototipi.",
    dettagli: "Ugello 0,4 mm · layer 0,2 mm",
    media: { tipo: "immagine", src: "/lavori/esempio-stampa.webp", alt: "Ugello della stampante 3D che deposita gli strati di un pezzo", width: 1200, height: 900 },
  },
  {
    id: "anteprima-slicer",
    titolo: "Dal file allo slicing",
    categoria: "su-misura",
    descrizione: "Ogni progetto viene modellato e preparato per la stampa: ti mandiamo l'anteprima prima di stampare.",
    dettagli: "Anteprima inviata in chat",
    media: { tipo: "immagine", src: "/lavori/esempio-design.webp", alt: "Anteprima wireframe di un portachiavi sul piatto della stampante", width: 1200, height: 900 },
  },
  // Esempio video:
  // {
  //   id: "timelapse-1",
  //   titolo: "Timelapse di stampa",
  //   categoria: "gadget-logo",
  //   descrizione: "…",
  //   media: { tipo: "video", src: "/lavori/timelapse-1.mp4", poster: "/lavori/timelapse-1.jpg", alt: "Timelapse di stampa" },
  // },
];
