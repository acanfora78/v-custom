import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
    { path: "/", priority: 1, changeFrequency: "monthly" },
    { path: "/lavori", priority: 0.8, changeFrequency: "weekly" },
    { path: "/nfc", priority: 0.8, changeFrequency: "monthly" },
    { path: "/preventivo", priority: 0.9, changeFrequency: "yearly" },
    { path: "/contatti", priority: 0.6, changeFrequency: "yearly" },
    { path: "/privacy", priority: 0.2, changeFrequency: "yearly" },
  ];
  return pages.map((p) => ({ url: `${site.url}${p.path === "/" ? "" : p.path}`, priority: p.priority, changeFrequency: p.changeFrequency }));
}
