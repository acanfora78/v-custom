"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

export function AccessForm() {
  const params = useSearchParams();
  const error = params.get("errore") === "1";
  const [sending, setSending] = useState(false);
  return (
    <form method="post" action="/api/accesso" className="mt-8" onSubmit={() => setSending(true)}>
      <input type="hidden" name="da" value={params.get("da") ?? "/"} />
      <label htmlFor="password" className="mb-2 block text-sm font-medium">
        Password
      </label>
      <input
        id="password"
        name="password"
        type="password"
        required
        autoFocus
        autoComplete="current-password"
        aria-invalid={error}
        aria-describedby={error ? "errore-password" : undefined}
        className="w-full rounded-xl border border-line-strong bg-elev px-4 py-3 text-fg focus:border-accent focus:outline-none aria-[invalid=true]:border-danger"
      />
      {error && (
        <p id="errore-password" role="alert" className="mt-2 text-sm text-danger">
          Password non corretta.
        </p>
      )}
      <button
        type="submit"
        disabled={sending}
        className="mt-5 w-full rounded-full bg-accent px-6 py-3 font-semibold text-accent-ink transition-transform hover:scale-[1.02] disabled:opacity-70"
      >
        {sending ? "Verifica…" : "Entra"}
      </button>
    </form>
  );
}
