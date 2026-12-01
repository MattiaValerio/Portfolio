import { NextRequest, NextResponse } from "next/server";

import { isLocale, type Locale } from "@/lib/i18n";
import { ACCESS_COOKIE, cookieOptions, getSecrets } from "@/lib/mensa/env";
import { safeEqual, signAccess, verifyAccess } from "@/lib/mensa/tokens";

const localeCookie = "NEXT_LOCALE";

function preferredLocale(request: NextRequest): Locale {
  const saved = request.cookies.get(localeCookie)?.value;
  if (saved && isLocale(saved)) return saved;

  const candidates = (request.headers.get("accept-language") ?? "")
    .split(",")
    .map((entry) => {
      const [tag, ...parameters] = entry.trim().toLowerCase().split(";");
      const qualityParameter = parameters.find((value) =>
        value.trim().startsWith("q="),
      );
      const quality = qualityParameter
        ? Number(qualityParameter.split("=")[1])
        : 1;
      return {
        locale: tag?.split("-")[0] ?? "",
        quality: Number.isNaN(quality) ? 0 : quality,
      };
    })
    .filter((candidate) => isLocale(candidate.locale) && candidate.quality > 0)
    .sort((a, b) => b.quality - a.quality);

  return (candidates[0]?.locale as Locale | undefined) ?? "it";
}

const notFound = () =>
  new NextResponse(null, {
    status: 404,
    headers: { "X-Robots-Tag": "noindex, nofollow" },
  });

async function mensaGate(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  // Link di chiusura nelle mail: protetto dal proprio token firmato.
  if (pathname.startsWith("/mensa/ordinato")) return NextResponse.next();

  const secrets = getSecrets();
  if (!secrets) return notFound();

  const key = searchParams.get("k");
  if (pathname === "/mensa" && key && safeEqual(key, secrets.qrKey)) {
    const clean = request.nextUrl.clone();
    clean.search = "";
    const response = NextResponse.redirect(clean, 303);
    response.cookies.set(
      ACCESS_COOKIE,
      await signAccess(secrets),
      cookieOptions(),
    );
    return response;
  }

  if (
    !(await verifyAccess(secrets, request.cookies.get(ACCESS_COOKIE)?.value))
  ) {
    return notFound();
  }
  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

export async function middleware(request: NextRequest) {
  if (
    request.nextUrl.pathname.startsWith("/mensa") ||
    request.nextUrl.pathname.startsWith("/api/mensa")
  ) {
    return mensaGate(request);
  }

  if (request.nextUrl.pathname === "/") {
    return NextResponse.redirect(
      new URL(`/${preferredLocale(request)}`, request.url),
      307,
    );
  }

  const locale = request.nextUrl.pathname.slice(1) as Locale;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-portfolio-locale", locale);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ["/", "/it", "/en", "/mensa/:path*", "/mensa", "/api/mensa/:path*"],
};
