"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ACCEPT_ATTR,
  MAX_FILES,
  MAX_TOTAL_BYTES,
  PRODOTTI,
  QUANTITA,
  TIPI,
  formatBytes,
  isAllowedFile,
  quoteDefaults,
  quoteSchema,
  summaryRows,
  whatsappSummary,
  SENT_KEY,
  type AttachmentInfo,
  type QuoteData,
  type QuoteInput,
} from "@/lib/quote";

const DRAFT_KEY = "vcustom:bozza-preventivo";


const STEPS: { title: string; hint: string; fields: FieldPath<QuoteInput>[] }[] = [
  { title: "Per chi è?", hint: "Così capiamo da dove partire.", fields: ["tipo"] },
  { title: "Cosa vuoi stampare?", hint: "Scegli il prodotto più vicino alla tua idea.", fields: ["prodotto"] },
  { title: "I dettagli", hint: "Più ci racconti, più il preventivo sarà preciso. Tutto è modificabile dopo.", fields: ["testo", "colori", "dimensioni", "linkNfc", "note"] },
  { title: "Quanti pezzi?", hint: "Il prezzo unitario scende con la quantità.", fields: ["quantita"] },
  { title: "Allegati", hint: "Logo, foto, schizzo o file 3D. Facoltativo (gli allegati non vengono salvati nella bozza).", fields: [] },
  { title: "Per quando?", hint: "Di solito servono 3–7 giorni lavorativi.", fields: ["dataDesiderata", "nessunaFretta"] },
  { title: "Come ti ricontattiamo?", hint: "Ti rispondiamo in giornata, di solito su WhatsApp.", fields: ["nome", "email", "telefono", "privacy"] },
];

type Status = { kind: "idle" } | { kind: "sending"; label: string } | { kind: "error"; message: string };

function safeStorage<T>(fn: () => T): T | undefined {
  try {
    return fn();
  } catch {
    return undefined;
  }
}

export function QuoteForm({ blobEnabled }: { blobEnabled: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [draftInfo, setDraftInfo] = useState<"restored" | "saved" | null>(null);
  const hydrated = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const form = useForm<QuoteInput, unknown, QuoteData>({
    resolver: zodResolver(quoteSchema),
    defaultValues: quoteDefaults,
    mode: "onTouched",
  });
  const { register, control, handleSubmit, trigger, reset, setValue, getValues, formState } = form;
  const { errors } = formState;
  const values = useWatch({ control });

  // ── ripristino bozza + parametri URL (?tipo=…&prodotto=…) ──
  useEffect(() => {
    const draft = safeStorage(() => {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw ? (JSON.parse(raw) as { values: Partial<QuoteInput>; step: number }) : null;
    });
    let next: QuoteInput = { ...quoteDefaults };
    let nextStep = 0;
    if (draft?.values) {
      next = { ...next, ...draft.values, privacy: false, sito: "" };
      nextStep = Math.min(Math.max(0, draft.step | 0), STEPS.length - 1);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- valore disponibile solo nel browser
      setDraftInfo("restored");
    }
    const tipo = params.get("tipo");
    const prodotto = params.get("prodotto");
    if (tipo && TIPI.some((t) => t.id === tipo)) {
      next.tipo = tipo as QuoteInput["tipo"];
      nextStep = Math.max(nextStep, 1);
    }
    if (prodotto && PRODOTTI.some((p) => p.id === prodotto)) {
      next.prodotto = prodotto as QuoteInput["prodotto"];
      if (next.tipo) nextStep = Math.max(nextStep, 2);
    }
    reset(next);
    setStep(nextStep);
    hydrated.current = true;
  }, [params, reset]);

  // ── salvataggio bozza (senza allegati né consenso) ──
  useEffect(() => {
    if (!hydrated.current) return;
    const id = setTimeout(() => {
      const v = { ...getValues() } as Partial<QuoteInput>;
      delete v.privacy;
      delete v.sito;
      const ok = safeStorage(() => {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ values: v, step, savedAt: Date.now() }));
        return true;
      });
      if (ok) setDraftInfo((d) => (d === "restored" ? d : "saved"));
    }, 400);
    return () => clearTimeout(id);
  }, [values, step, getValues]);

  // focus sul titolo a ogni cambio di passo (accessibilità)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  const clearDraft = useCallback(() => {
    safeStorage(() => localStorage.removeItem(DRAFT_KEY));
    reset(quoteDefaults);
    setFiles([]);
    setStep(0);
    setDraftInfo(null);
  }, [reset]);

  const totalBytes = useMemo(() => files.reduce((a, f) => a + f.size, 0), [files]);

  const next = async () => {
    const ok = STEPS[step].fields.length ? await trigger(STEPS[step].fields, { shouldFocus: true }) : true;
    if (step === 4 && totalBytes > MAX_TOTAL_BYTES) {
      setFileError(`Gli allegati superano 10 MB (${formatBytes(totalBytes)}).`);
      return;
    }
    if (ok) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };
  const back = () => setStep((s) => Math.max(0, s - 1));

  // ── allegati ──
  const addFiles = (list: FileList | File[]) => {
    setFileError(null);
    const incoming = Array.from(list);
    const bad = incoming.filter((f) => !isAllowedFile(f.name));
    const good = incoming.filter((f) => isAllowedFile(f.name));
    const merged = [...files, ...good.filter((g) => !files.some((f) => f.name === g.name && f.size === g.size))];
    if (bad.length) setFileError(`Formato non supportato: ${bad.map((b) => b.name).join(", ")}`);
    if (merged.length > MAX_FILES) {
      setFileError(`Puoi allegare al massimo ${MAX_FILES} file.`);
      return;
    }
    const size = merged.reduce((a, f) => a + f.size, 0);
    if (size > MAX_TOTAL_BYTES) {
      setFileError(`Gli allegati superano 10 MB in totale (${formatBytes(size)}).`);
      return;
    }
    setFiles(merged);
  };

  // ── invio ──
  const onSubmit = async (data: QuoteData) => {
    setStatus({ kind: "sending", label: "Invio in corso…" });
    try {
      let attachments: AttachmentInfo[] = files.map((f) => ({ name: f.name, size: f.size }));
      let res: Response;
      if (blobEnabled && files.length) {
        // file caricati direttamente su Vercel Blob (niente limite di 4,5 MB delle funzioni)
        const { upload } = await import("@vercel/blob/client");
        const uploaded: AttachmentInfo[] = [];
        for (const [i, f] of files.entries()) {
          setStatus({ kind: "sending", label: `Caricamento allegato ${i + 1} di ${files.length}…` });
          const blob = await upload(`preventivi/${f.name}`, f, {
            access: "public",
            handleUploadUrl: "/api/preventivo/upload",
            contentType: f.type || "application/octet-stream",
          });
          uploaded.push({ name: f.name, size: f.size, url: blob.url });
        }
        attachments = uploaded;
        setStatus({ kind: "sending", label: "Invio richiesta…" });
        res = await fetch("/api/preventivo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data, attachments }),
        });
      } else {
        const fd = new FormData();
        fd.append("data", JSON.stringify(data));
        files.forEach((f) => fd.append("files", f, f.name));
        res = await fetch("/api/preventivo", { method: "POST", body: fd });
      }
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || "Invio non riuscito. Riprova tra poco.");

      safeStorage(() => {
        sessionStorage.setItem(
          SENT_KEY,
          JSON.stringify({ nome: data.nome, whatsapp: whatsappSummary(data, attachments), righe: summaryRows(data, attachments) }),
        );
      });
      safeStorage(() => localStorage.removeItem(DRAFT_KEY));
      router.push("/preventivo/inviato");
    } catch (e) {
      setStatus({ kind: "error", message: e instanceof Error ? e.message : "Invio non riuscito. Riprova tra poco." });
    }
  };

  const isLast = step === STEPS.length - 1;
  const sending = status.kind === "sending";

  return (
    <form
      noValidate
      onSubmit={(e) => {
        if (!isLast) {
          e.preventDefault();
          void next();
          return;
        }
        void handleSubmit(onSubmit)(e);
      }}
      className="mx-auto max-w-3xl"
    >
      {/* barra di avanzamento */}
      <div className="sticky top-16 z-20 -mx-4 bg-bg/90 px-4 pb-4 pt-3 backdrop-blur sm:mx-0 sm:px-0">
        <div className="flex items-baseline justify-between gap-4">
          <p className="tech-label">
            Passo <span className="text-fg">{step + 1}</span> di {STEPS.length}
          </p>
          <p className="tech-label truncate" aria-live="polite">
            {draftInfo === "restored" ? "Bozza ripristinata" : draftInfo === "saved" ? "Bozza salvata" : ""}
          </p>
        </div>
        <div
          className="mt-3 grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${STEPS.length}, 1fr)` }}
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={step + 1}
          aria-label="Avanzamento del preventivo"
        >
          {STEPS.map((s, i) => (
            <span key={s.title} className={`h-1 rounded-full transition-colors duration-500 ${i <= step ? "bg-accent" : "bg-line"}`} />
          ))}
        </div>
      </div>

      <div className="mt-8">
        <h2 ref={headingRef} tabIndex={-1} className="font-display text-3xl font-bold outline-none sm:text-4xl">
          {STEPS[step].title}
        </h2>
        <p className="mt-2 text-fg-soft">{STEPS[step].hint}</p>
      </div>

      <div className="mt-8 min-h-[16rem]">
        {step === 0 && (
          <ChoiceGroup legend="Per chi è" error={errors.tipo?.message}>
            {TIPI.map((t) => (
              <Choice key={t.id} {...register("tipo")} value={t.id} checked={values.tipo === t.id} label={t.label} desc={t.desc} large />
            ))}
          </ChoiceGroup>
        )}

        {step === 1 && (
          <ChoiceGroup legend="Prodotto" error={errors.prodotto?.message}>
            {PRODOTTI.map((p) => (
              <Choice key={p.id} {...register("prodotto")} value={p.id} checked={values.prodotto === p.id} label={p.label} desc={p.desc} />
            ))}
          </ChoiceGroup>
        )}

        {step === 2 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Testo o nome da stampare" hint="Es. “GIULIA”, il nome del negozio…" error={errors.testo?.message} className="sm:col-span-2">
              {(id, d) => <input id={id} aria-describedby={d} className={inputCls} {...register("testo")} placeholder="Facoltativo" />}
            </Field>
            <Field label="Colori" hint="Es. nero e arancione, colori del logo" error={errors.colori?.message}>
              {(id, d) => <input id={id} aria-describedby={d} className={inputCls} {...register("colori")} />}
            </Field>
            <Field label="Dimensioni indicative" hint="Es. 5 × 3 cm, “da portachiavi”" error={errors.dimensioni?.message}>
              {(id, d) => <input id={id} aria-describedby={d} className={inputCls} {...register("dimensioni")} />}
            </Field>
            {values.prodotto === "portachiavi-nfc" && (
              <Field
                label="Link da aprire con l'NFC"
                hint="Profilo Instagram, pagina recensioni Google, menu, sito… Puoi deciderlo anche dopo."
                error={errors.linkNfc?.message}
                className="sm:col-span-2"
              >
                {(id, d) => (
                  <input id={id} aria-describedby={d} className={inputCls} type="url" inputMode="url" placeholder="https://" {...register("linkNfc")} />
                )}
              </Field>
            )}
            <Field
              label={values.prodotto === "su-misura" || values.prodotto === "altro" ? "Descrivi la tua idea" : "Note"}
              hint="Uso, dove va messo, riferimenti, qualsiasi dettaglio utile."
              error={errors.note?.message}
              className="sm:col-span-2"
            >
              {(id, d) => <textarea id={id} aria-describedby={d} rows={5} className={`${inputCls} resize-y`} {...register("note")} />}
            </Field>
          </div>
        )}

        {step === 3 && (
          <ChoiceGroup legend="Quantità" error={errors.quantita?.message} cols="grid-cols-2 sm:grid-cols-4">
            {QUANTITA.map((q) => (
              <Choice key={q.id} {...register("quantita")} value={q.id} checked={values.quantita === q.id} label={q.label} desc={q.id === "1" ? "pezzo" : "pezzi"} center />
            ))}
          </ChoiceGroup>
        )}

        {step === 4 && <FilePicker files={files} totalBytes={totalBytes} error={fileError} onAdd={addFiles} onRemove={(i) => setFiles((f) => f.filter((_, k) => k !== i))} />}

        {step === 5 && (
          <div className="space-y-5">
            <Field label="Data desiderata" error={errors.dataDesiderata?.message}>
              {(id, d) => (
                <input
                  id={id}
                  aria-describedby={d}
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  disabled={!!values.nessunaFretta}
                  className={`${inputCls} max-w-xs [color-scheme:dark] disabled:opacity-40`}
                  {...register("dataDesiderata")}
                />
              )}
            </Field>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line-strong p-4 has-[:checked]:border-accent">
              <input
                type="checkbox"
                className="size-5 accent-[var(--accent)]"
                {...register("nessunaFretta", {
                  onChange: (e) => {
                    if (e.target.checked) setValue("dataDesiderata", "", { shouldValidate: true });
                  },
                })}
              />
              <span>
                <span className="font-medium">Nessuna fretta</span>
                <span className="block text-sm text-muted">Va bene appena è pronto.</span>
              </span>
            </label>
          </div>
        )}

        {step === 6 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nome e cognome" error={errors.nome?.message} className="sm:col-span-2">
              {(id, d) => <input id={id} aria-describedby={d} autoComplete="name" className={inputCls} {...register("nome")} />}
            </Field>
            <Field label="Email" error={errors.email?.message}>
              {(id, d) => <input id={id} aria-describedby={d} type="email" autoComplete="email" inputMode="email" className={inputCls} {...register("email")} />}
            </Field>
            <Field label="Telefono / WhatsApp" error={errors.telefono?.message}>
              {(id, d) => <input id={id} aria-describedby={d} type="tel" autoComplete="tel" inputMode="tel" className={inputCls} {...register("telefono")} />}
            </Field>
            {/* campo trappola per bot: nascosto alle persone */}
            <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label>
                Sito web
                <input tabIndex={-1} autoComplete="off" {...register("sito")} />
              </label>
            </div>
            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--accent)]" aria-invalid={!!errors.privacy} {...register("privacy")} />
                <span className="text-sm text-fg-soft">
                  Acconsento al trattamento dei miei dati per ricevere il preventivo, come descritto nell&apos;
                  <Link href="/privacy" target="_blank" className="text-fg underline underline-offset-4 hover:text-accent">
                    informativa privacy
                  </Link>
                  .
                </span>
              </label>
              {errors.privacy?.message && <p className="mt-2 text-sm text-danger">{errors.privacy.message}</p>}
            </div>
            <Recap values={values as QuoteInput} files={files} />
          </div>
        )}
      </div>

      {status.kind === "error" && (
        <p role="alert" className="mt-6 rounded-xl border border-danger/50 bg-danger/10 p-4 text-sm text-danger">
          {status.message}
        </p>
      )}

      {/* navigazione */}
      <div className="mt-10 flex items-center justify-between gap-4 border-t border-line pt-6">
        <div className="flex items-center gap-4">
          {step > 0 && (
            <button type="button" onClick={back} disabled={sending} className="rounded-full border border-line-strong px-5 py-3 text-sm hover:border-fg-soft disabled:opacity-50">
              ← Indietro
            </button>
          )}
          {(step > 0 || draftInfo) && (
            <button type="button" onClick={clearDraft} disabled={sending} className="font-mono text-xs uppercase tracking-[0.12em] text-muted hover:text-fg">
              Ricomincia
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={sending}
          className="rounded-full bg-accent px-6 py-3 font-semibold text-accent-ink transition-transform hover:scale-[1.03] disabled:scale-100 disabled:opacity-70"
        >
          {sending ? status.label : isLast ? "Invia richiesta" : "Avanti →"}
        </button>
      </div>
    </form>
  );
}

/* ─── Componenti di campo ─────────────────────────────────────────── */

const inputCls =
  "w-full rounded-xl border border-line-strong bg-elev px-4 py-3 text-fg placeholder:text-muted/70 transition-colors focus:border-accent focus:outline-none group-data-[invalid]:border-danger";

function Field({
  label,
  hint,
  error,
  className = "",
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: (id: string, describedBy: string | undefined) => ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errId = `${id}-err`;
  const describedBy = [hint ? hintId : "", error ? errId : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`group ${className}`} data-invalid={error ? "" : undefined}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      {children(id, describedBy)}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function ChoiceGroup({ legend, error, cols = "sm:grid-cols-2", children }: { legend: string; error?: string; cols?: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className={`grid gap-3 ${cols}`}>{children}</div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

type ChoiceProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  desc?: string;
  large?: boolean;
  center?: boolean;
  ref?: React.Ref<HTMLInputElement>;
};

function Choice({ label, desc, large, center, checked, ref, ...input }: ChoiceProps) {
  return (
    <label
      className={`group relative flex cursor-pointer flex-col rounded-2xl border p-5 transition-all has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${
        checked ? "border-accent bg-elev-2" : "border-line-strong bg-elev hover:border-fg-soft"
      } ${large ? "min-h-40 justify-end sm:p-7" : ""} ${center ? "items-center text-center" : ""}`}
    >
      <input ref={ref} type="radio" className="sr-only" checked={checked} {...input} />
      <span
        aria-hidden
        className={`absolute right-4 top-4 grid size-5 place-items-center rounded-full border transition-colors ${
          checked ? "border-accent bg-accent" : "border-line-strong"
        } ${center ? "hidden" : ""}`}
      >
        {checked && <span className="size-2 rounded-full bg-accent-ink" />}
      </span>
      <span className={`font-display font-bold ${large ? "text-2xl" : center ? "text-3xl" : "text-lg"}`}>{label}</span>
      {desc && <span className="mt-1 text-sm text-fg-soft">{desc}</span>}
    </label>
  );
}

function FilePicker({
  files,
  totalBytes,
  error,
  onAdd,
  onRemove,
}: {
  files: File[];
  totalBytes: number;
  error: string | null;
  onAdd: (f: FileList | File[]) => void;
  onRemove: (i: number) => void;
}) {
  const [drag, setDrag] = useState(false);
  const inputId = useId();
  return (
    <div>
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          onAdd(e.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors has-[:focus-visible]:border-accent ${
          drag ? "border-accent bg-elev-2" : "border-line-strong bg-elev hover:border-fg-soft"
        }`}
      >
        <span className="font-display text-xl font-bold">Trascina qui i file</span>
        <span className="mt-2 text-sm text-fg-soft">
          oppure <span className="text-accent underline underline-offset-4">sfoglia</span>
        </span>
        <span className="tech-label mt-5">PNG · JPG · SVG · PDF · STL · 3MF — max 10 MB in totale</span>
        <input
          id={inputId}
          type="file"
          multiple
          accept={ACCEPT_ATTR}
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) onAdd(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
      {files.length > 0 && (
        <ul className="mt-5 divide-y divide-line rounded-xl border border-line">
          {files.map((f, i) => (
            <li key={`${f.name}-${f.size}`} className="flex items-center justify-between gap-4 px-4 py-3">
              <span className="min-w-0">
                <span className="block truncate text-sm">{f.name}</span>
                <span className="font-mono text-xs text-muted">{formatBytes(f.size)}</span>
              </span>
              <button type="button" onClick={() => onRemove(i)} className="shrink-0 font-mono text-xs uppercase tracking-[0.1em] text-muted hover:text-danger" aria-label={`Rimuovi ${f.name}`}>
                Rimuovi
              </button>
            </li>
          ))}
          <li className="flex justify-between px-4 py-2 font-mono text-xs text-muted">
            <span>{files.length} file</span>
            <span>{formatBytes(totalBytes)} / 10 MB</span>
          </li>
        </ul>
      )}
    </div>
  );
}

function Recap({ values, files }: { values: QuoteInput; files: File[] }) {
  const parsed = useMemo(() => {
    const r = quoteSchema.safeParse({ ...values, nome: values.nome || "—", email: "a@b.it", telefono: "00000000", privacy: true });
    return r.success ? summaryRows(r.data, files.map((f) => ({ name: f.name, size: f.size }))) : null;
  }, [values, files]);
  if (!parsed) return null;
  return (
    <div className="mt-4 rounded-2xl border border-line bg-elev p-5 sm:col-span-2">
      <p className="tech-label mb-3">Riepilogo</p>
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[10rem_1fr]">
        {parsed.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd className="break-words text-fg-soft">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
