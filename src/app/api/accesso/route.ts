import { NextResponse } from "next/server";
import { ACCESS_COOKIE, ACCESS_MAX_AGE, accessToken, safeEqual, safeRedirectPath, sitePassword } from "@/lib/access";

/** Login: riceve il form della pagina /accesso (funziona anche senza JavaScript). */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const given = String(form?.get("password") ?? "");
  const dest = safeRedirectPath(String(form?.get("da") ?? "/"));
  const password = sitePassword();
  const base = new URL(request.url);

  if (!password) return NextResponse.redirect(new URL(dest, base), 303);

  const ok = safeEqual(await accessToken(given), await accessToken(password));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 600)); // rallenta i tentativi a raffica
    const back = new URL("/accesso", base);
    back.searchParams.set("errore", "1");
    if (dest !== "/") back.searchParams.set("da", dest);
    return NextResponse.redirect(back, 303);
  }

  const res = NextResponse.redirect(new URL(dest, base), 303);
  res.cookies.set(ACCESS_COOKIE, await accessToken(password), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_MAX_AGE,
  });
  return res;
}

/** Logout: /api/accesso?esci */
export async function GET(request: Request) {
  const res = NextResponse.redirect(new URL("/accesso", request.url), 303);
  res.cookies.delete(ACCESS_COOKIE);
  return res;
}
