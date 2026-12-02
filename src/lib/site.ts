/**
 * Configurazione centrale del sito.
 * I valori sensibili/variabili arrivano da variabili d'ambiente (vedi .env.example);
 * quelli qui sotto sono i default mostrati finché non le imposti.
 */

/** Numero WhatsApp in formato internazionale, solo cifre (es. 393331234567). */
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");

export const site = {
  name: "V-CUSTOM",
  tagline: "Lo immagini. Lo stampiamo.",
  description:
    "Laboratorio di stampa 3D in Campania: portachiavi NFC, targhette con nome, gadget con logo e oggetti su misura. Solo su preventivo.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "info@v-custom.it",
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_HANDLE ?? "v.custom",
  zone: "Campania",
  zoneDetail: "Consegna a mano in Campania, spedizione in tutta Italia.",
  printer: "Bambu Lab A1 mini",
} as const;

export const instagramUrl = `https://instagram.com/${site.instagram.replace(/^@/, "")}`;

/** Link wa.me con messaggio precompilato (o senza numero se non configurato). */
export function whatsappUrl(message?: string) {
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}${text}` : `https://wa.me/${text}`;
}

export const nav = [
  { href: "/lavori", label: "Lavori" },
  { href: "/nfc", label: "NFC per attività" },
  { href: "/contatti", label: "Contatti" },
] as const;
