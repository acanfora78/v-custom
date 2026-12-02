/**
 * Protezione del sito con password.
 * Attiva solo se è impostata la variabile d'ambiente SITE_PASSWORD.
 * Il cookie contiene un'impronta HMAC della password (mai la password in chiaro):
 * cambiando SITE_PASSWORD tutti gli accessi precedenti scadono.
 */

export const ACCESS_COOKIE = "vc_accesso";
export const ACCESS_MAX_AGE = 60 * 60 * 24 * 30; // 30 giorni

export function sitePassword() {
  return process.env.SITE_PASSWORD?.trim() || "";
}

export async function accessToken(password: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode("v-custom:accesso:v1"));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Confronto a tempo costante (evita di rivelare la lunghezza del prefisso corretto). */
export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Accetta solo percorsi interni ("/qualcosa"), mai URL esterni. */
export function safeRedirectPath(p: string | null | undefined) {
  if (!p || !p.startsWith("/") || p.startsWith("//") || p.startsWith("/\\") || p.startsWith("/accesso")) return "/";
  return p;
}
