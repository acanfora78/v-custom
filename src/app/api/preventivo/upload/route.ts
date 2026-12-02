import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { MAX_TOTAL_BYTES, isAllowedFile } from "@/lib/quote";

/**
 * Rilascia un token temporaneo per caricare un allegato direttamente su Vercel Blob
 * dal browser. Attivo solo se BLOB_READ_WRITE_TOKEN è configurato.
 */
export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "Upload non configurato" }, { status: 501 });
  }
  const body = (await request.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith("preventivi/") || !isAllowedFile(pathname)) {
          throw new Error("Formato non supportato");
        }
        return {
          maximumSizeInBytes: MAX_TOTAL_BYTES,
          addRandomSuffix: true,
          allowedContentTypes: [
            "image/png",
            "image/jpeg",
            "image/svg+xml",
            "application/pdf",
            "model/stl",
            "model/3mf",
            "application/sla",
            "application/vnd.ms-pki.stl",
            "application/vnd.ms-package.3dmanufacturing-3dmodel+xml",
            "application/octet-stream",
          ],
        };
      },
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Upload non riuscito" }, { status: 400 });
  }
}
