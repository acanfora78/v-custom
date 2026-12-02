import { existsSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { HomeExperience } from "@/components/experience/HomeExperience";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${site.name} — ${site.tagline} | Stampa 3D personalizzata in Campania` },
  alternates: { canonical: "/" },
};

/** Il modello reale viene usato solo se il file esiste; altrimenti c'è la stampante placeholder. */
function modelAvailable() {
  try {
    return existsSync(path.join(process.cwd(), "public", "models", "a1mini.glb"));
  } catch {
    return false;
  }
}

export default function Home() {
  return <HomeExperience hasModel={modelAvailable()} />;
}
