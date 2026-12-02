import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, accessToken, safeEqual, sitePassword } from "@/lib/access";

/**
 * Sito privato: senza il cookie di accesso valido ogni richiesta viene
 * mandata alla pagina /accesso (o riceve 401 se è un'API o un file).
 * Se SITE_PASSWORD non è impostata il sito resta pubblico.
 */
export async function proxy(request: NextRequest) {
  const password = sitePassword();
  if (!password) return NextResponse.next();

  const cookie = request.cookies.get(ACCESS_COOKIE)?.value ?? "";
  if (cookie && safeEqual(cookie, await accessToken(password))) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }

  const { pathname, search } = request.nextUrl;
  const isPage = request.method === "GET" && !pathname.startsWith("/api/") && !/\.[a-z0-9]+$/i.test(pathname);
  if (!isPage) {
    return new NextResponse("Accesso riservato", { status: 401, headers: { "X-Robots-Tag": "noindex, nofollow" } });
  }
  const url = request.nextUrl.clone();
  url.pathname = "/accesso";
  url.search = pathname === "/" && !search ? "" : `?da=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  // tutto tranne: pagina e API di accesso, asset del framework, favicon
  matcher: ["/((?!accesso|api/accesso|_next/static|_next/image|favicon.ico).*)"],
};
