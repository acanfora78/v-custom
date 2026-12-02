import { z } from "zod";

/** sessionStorage: riepilogo per la pagina di conferma */
export const SENT_KEY = "vcustom:preventivo-inviato";

/* ─── Opzioni ─────────────────────────────────────────────────────── */

export const TIPI = [
  { id: "privato", label: "Per me / regalo", desc: "Un oggetto per te o un'idea regalo." },
  { id: "attivita", label: "Per la mia attività", desc: "Gadget, NFC e oggetti con il tuo brand." },
] as const;

export const PRODOTTI = [
  { id: "portachiavi-nfc", label: "Portachiavi NFC", desc: "Con chip che apre il tuo link." },
  { id: "targhetta", label: "Targhetta con nome", desc: "Porta, scrivania, regalo." },
  { id: "gadget-logo", label: "Gadget con logo", desc: "Porta-cappellini, espositori, merchandising." },
  { id: "su-misura", label: "Oggetto su misura", desc: "Ricambi, supporti, prototipi." },
  { id: "altro", label: "Altro", desc: "Raccontaci la tua idea." },
] as const;

export const QUANTITA = [
  { id: "1", label: "1" },
  { id: "2-10", label: "2–10" },
  { id: "10-50", label: "10–50" },
  { id: "50+", label: "50+" },
] as const;

type Ids<T extends readonly { id: string }[]> = T[number]["id"];
const ids = <T extends readonly { id: string }[]>(arr: T) => arr.map((a) => a.id) as [Ids<T>, ...Ids<T>[]];

export const labelOf = <T extends readonly { id: string; label: string }[]>(arr: T, id: string) =>
  arr.find((a) => a.id === id)?.label ?? id;

/* ─── Allegati ────────────────────────────────────────────────────── */

export const ALLOWED_EXT = [".png", ".jpg", ".jpeg", ".svg", ".pdf", ".stl", ".3mf"] as const;
export const ACCEPT_ATTR = ALLOWED_EXT.join(",");
export const MAX_TOTAL_BYTES = 10 * 1024 * 1024;
export const MAX_FILES = 5;

export function extOf(name: string) {
  const m = /\.[a-z0-9]+$/i.exec(name);
  return m ? m[0].toLowerCase() : "";
}

export function isAllowedFile(name: string) {
  return (ALLOWED_EXT as readonly string[]).includes(extOf(name));
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/* ─── Schema ──────────────────────────────────────────────────────── */

const optionalText = (max: number) => z.string().trim().max(max, `Massimo ${max} caratteri`).optional().or(z.literal(""));

function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

export const quoteSchema = z
  .object({
    tipo: z.enum(ids(TIPI), { error: "Scegli per chi è" }),
    prodotto: z.enum(ids(PRODOTTI), { error: "Scegli un prodotto" }),
    testo: optionalText(200),
    colori: optionalText(150),
    dimensioni: optionalText(150),
    linkNfc: z
      .string()
      .trim()
      .max(500)
      .optional()
      .or(z.literal(""))
      .refine((v) => !v || /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v), "Inserisci un link completo (https://…)"),
    note: optionalText(2000),
    quantita: z.enum(ids(QUANTITA), { error: "Scegli la quantità" }),
    nessunaFretta: z.boolean(),
    dataDesiderata: z.string().optional().or(z.literal("")),
    nome: z.string().trim().min(2, "Inserisci il tuo nome").max(100),
    email: z.email("Email non valida").max(200),
    telefono: z
      .string()
      .trim()
      .min(1, "Inserisci un numero di telefono")
      .refine((v) => v.replace(/\D/g, "").length >= 8 && /^[+\d\s().-]+$/.test(v), "Numero non valido"),
    privacy: z.boolean().refine((v) => v === true, "Serve il consenso per poterti rispondere"),
    /** campo trappola anti-spam: deve restare vuoto */
    sito: z.string().max(0).optional().or(z.literal("")),
  })
  .superRefine((d, ctx) => {
    if ((d.prodotto === "su-misura" || d.prodotto === "altro") && (d.note ?? "").trim().length < 10) {
      ctx.addIssue({ code: "custom", path: ["note"], message: "Descrivi in qualche parola cosa ti serve" });
    }
    if (!d.nessunaFretta) {
      if (!d.dataDesiderata) {
        ctx.addIssue({ code: "custom", path: ["dataDesiderata"], message: "Indica una data oppure scegli “nessuna fretta”" });
      } else if (d.dataDesiderata < todayISO()) {
        ctx.addIssue({ code: "custom", path: ["dataDesiderata"], message: "La data è già passata" });
      }
    }
  });

export type QuoteInput = z.input<typeof quoteSchema>;
export type QuoteData = z.output<typeof quoteSchema>;

export const quoteDefaults: QuoteInput = {
  tipo: undefined as unknown as QuoteInput["tipo"],
  prodotto: undefined as unknown as QuoteInput["prodotto"],
  testo: "",
  colori: "",
  dimensioni: "",
  linkNfc: "",
  note: "",
  quantita: undefined as unknown as QuoteInput["quantita"],
  nessunaFretta: false,
  dataDesiderata: "",
  nome: "",
  email: "",
  telefono: "",
  privacy: false,
  sito: "",
};

/* ─── Riepilogo (email e WhatsApp) ────────────────────────────────── */

export type AttachmentInfo = { name: string; size: number; url?: string };

export function formatDateIT(iso: string) {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

export function summaryRows(d: QuoteData, files: AttachmentInfo[] = []): [string, string][] {
  const rows: [string, string][] = [
    ["Per chi", labelOf(TIPI, d.tipo)],
    ["Prodotto", labelOf(PRODOTTI, d.prodotto)],
  ];
  if (d.testo) rows.push(["Testo / nome", d.testo]);
  if (d.colori) rows.push(["Colori", d.colori]);
  if (d.dimensioni) rows.push(["Dimensioni", d.dimensioni]);
  if (d.linkNfc) rows.push(["Link NFC", d.linkNfc]);
  rows.push(["Quantità", labelOf(QUANTITA, d.quantita)]);
  rows.push(["Tempistica", d.nessunaFretta || !d.dataDesiderata ? "Nessuna fretta" : `Entro il ${formatDateIT(d.dataDesiderata)}`]);
  if (d.note) rows.push(["Note", d.note]);
  if (files.length) rows.push(["Allegati", files.map((f) => f.name).join(", ")]);
  return rows;
}

export function whatsappSummary(d: QuoteData, files: AttachmentInfo[] = []) {
  const lines = summaryRows(d, files)
    .filter(([k]) => k !== "Note")
    .map(([k, v]) => `• ${k}: ${v}`);
  return [`Ciao V-CUSTOM! Sono ${d.nome}, ho appena inviato una richiesta di preventivo dal sito:`, ...lines].join("\n");
}
