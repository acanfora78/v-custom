import { NextResponse } from "next/server";
import { Resend } from "resend";
import {
  MAX_FILES,
  MAX_TOTAL_BYTES,
  PRODOTTI,
  TIPI,
  formatBytes,
  isAllowedFile,
  labelOf,
  quoteSchema,
  summaryRows,
  type AttachmentInfo,
  type QuoteData,
} from "@/lib/quote";
import { site } from "@/lib/site";

type ResendAttachment = { filename: string; content?: Buffer; path?: string };

const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

/** Solo URL pubblici di Vercel Blob possono essere allegati "per link". */
function isBlobUrl(u: string) {
  try {
    const url = new URL(u);
    return url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Numero del cliente in formato wa.me (aggiunge +39 ai cellulari italiani senza prefisso). */
function toWhatsappNumber(phone: string) {
  let n = phone.replace(/\D/g, "");
  if (n.startsWith("00")) n = n.slice(2);
  if (/^3\d{8,9}$/.test(n)) n = `39${n}`;
  return n;
}

function emailHtml(d: QuoteData, files: AttachmentInfo[]) {
  const rows = summaryRows(d, files)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px;color:#8e877c;font:12px monospace;text-transform:uppercase;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:8px 12px;color:#111;font:15px/1.5 sans-serif;white-space:pre-wrap">${esc(v)}</td></tr>`,
    )
    .join("");
  const links = files
    .filter((f) => f.url)
    .map((f) => `<li><a href="${esc(f.url!)}">${esc(f.name)}</a> (${formatBytes(f.size)})</li>`)
    .join("");
  const wa = `https://wa.me/${toWhatsappNumber(d.telefono)}?text=${encodeURIComponent(
    `Ciao ${d.nome}, sono ${site.name}: ho ricevuto la tua richiesta di preventivo!`,
  )}`;
  return `<!doctype html><html><body style="margin:0;background:#f4f1ec;padding:24px">
<table role="presentation" style="max-width:640px;margin:0 auto;background:#fff;border-radius:12px;border-collapse:separate;overflow:hidden">
<tr><td style="background:#0b0a09;padding:20px 24px;color:#ece7df;font:700 18px sans-serif">V-CUSTOM · Nuova richiesta di preventivo</td></tr>
<tr><td style="padding:20px 12px 4px 12px"><table role="presentation" style="width:100%;border-collapse:collapse">${rows}</table></td></tr>
${links ? `<tr><td style="padding:8px 24px;font:14px sans-serif"><p style="margin:0 0 6px;color:#8e877c">File (link):</p><ul style="margin:0;padding-left:18px">${links}</ul></td></tr>` : ""}
<tr><td style="padding:16px 24px 24px;font:15px/1.6 sans-serif;color:#111">
<strong>${esc(d.nome)}</strong><br>
<a href="mailto:${esc(d.email)}">${esc(d.email)}</a> · ${esc(d.telefono)}<br>
<a href="${esc(wa)}" style="display:inline-block;margin-top:12px;background:#ff5b14;color:#0b0a09;padding:10px 16px;border-radius:999px;text-decoration:none;font-weight:600">Rispondi su WhatsApp</a>
</td></tr></table></body></html>`;
}

function emailText(d: QuoteData, files: AttachmentInfo[]) {
  return [
    "Nuova richiesta di preventivo — V-CUSTOM",
    "",
    ...summaryRows(d, files).map(([k, v]) => `${k}: ${v}`),
    ...files.filter((f) => f.url).map((f) => `File: ${f.name} — ${f.url}`),
    "",
    `Nome: ${d.nome}`,
    `Email: ${d.email}`,
    `Telefono: ${d.telefono}`,
  ].join("\n");
}

export async function POST(req: Request) {
  let raw: unknown;
  const attachments: ResendAttachment[] = [];
  const infos: AttachmentInfo[] = [];

  try {
    const type = req.headers.get("content-type") ?? "";
    if (type.includes("multipart/form-data")) {
      // allegati inviati insieme alla richiesta (sviluppo locale / file piccoli)
      const fd = await req.formData();
      raw = JSON.parse(String(fd.get("data") ?? "{}"));
      const files = fd.getAll("files").filter((f): f is File => typeof f !== "string");
      if (files.length > MAX_FILES) return fail(`Massimo ${MAX_FILES} file.`);
      let total = 0;
      for (const f of files) {
        if (!isAllowedFile(f.name)) return fail(`Formato non supportato: ${f.name}`);
        total += f.size;
        if (total > MAX_TOTAL_BYTES) return fail("Gli allegati superano 10 MB.");
        attachments.push({ filename: f.name, content: Buffer.from(await f.arrayBuffer()) });
        infos.push({ name: f.name, size: f.size });
      }
    } else {
      // allegati già caricati su Vercel Blob: arrivano come link
      const body = (await req.json()) as { data?: unknown; attachments?: AttachmentInfo[] };
      raw = body.data;
      const list = Array.isArray(body.attachments) ? body.attachments.slice(0, MAX_FILES) : [];
      let total = 0;
      for (const a of list) {
        if (!a?.url || !isBlobUrl(a.url) || !isAllowedFile(String(a.name))) return fail("Allegato non valido.");
        total += Number(a.size) || 0;
        if (total > MAX_TOTAL_BYTES) return fail("Gli allegati superano 10 MB.");
        const name = String(a.name).slice(0, 200);
        attachments.push({ filename: name, path: a.url });
        infos.push({ name, size: Number(a.size) || 0, url: a.url });
      }
    }
  } catch {
    return fail("Richiesta non valida.");
  }

  const parsed = quoteSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return fail(first ? `${first.path.join(".")}: ${first.message}` : "Dati non validi.");
  }
  const d = parsed.data;

  // bot: il campo trappola è compilato → fingiamo successo senza inviare nulla
  if (d.sito) return NextResponse.json({ ok: true });

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.QUOTE_TO_EMAIL;
  if (!apiKey || !to) {
    if (process.env.NODE_ENV !== "production") {
      console.info("[preventivo] RESEND_API_KEY/QUOTE_TO_EMAIL mancanti: email non inviata (solo sviluppo).\n" + emailText(d, infos));
      return NextResponse.json({ ok: true, dev: true });
    }
    console.error("[preventivo] RESEND_API_KEY o QUOTE_TO_EMAIL non configurati");
    return fail("Il servizio di invio non è ancora configurato. Scrivici su WhatsApp o via email.", 500);
  }

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: process.env.QUOTE_FROM_EMAIL || `${site.name} <onboarding@resend.dev>`,
    to: to.split(",").map((s) => s.trim()).filter(Boolean),
    replyTo: d.email,
    subject: `Preventivo: ${labelOf(PRODOTTI, d.prodotto)} · ${labelOf(TIPI, d.tipo)} — ${d.nome}`,
    html: emailHtml(d, infos),
    text: emailText(d, infos),
    attachments: attachments.length ? attachments : undefined,
  });
  if (error) {
    console.error("[preventivo] Resend:", error);
    return fail("Invio non riuscito. Riprova tra poco o scrivici su WhatsApp.", 502);
  }
  return NextResponse.json({ ok: true });
}
