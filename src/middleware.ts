import { NextRequest, NextResponse } from "next/server";
import { defaultLocale, isLocale } from "@/i18n/config";
import { ADMIN_AUTH_COOKIE } from "@/lib/admin-constants";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/medusa") || pathname.startsWith("/api/revalidate")) {
    return NextResponse.next();
  }

  const segments = pathname.split("/").filter(Boolean);
  const first = segments[0];

  // API routes and crawler feeds (e.g. Torob) are not locale-routed —
  // rewriting them to /fa/... would 404 the route handlers.
  if (first === "api" || first === "feeds") {
    return NextResponse.next();
  }

  // Admin panel — not locale-routed. Gate on the lightweight auth-flag cookie
  // (real security is enforced by Medusa admin APIs via JWT).
  if (first === "admin") {
    const authed = request.cookies.get(ADMIN_AUTH_COOKIE)?.value === "1";
    const isLogin = segments[1] === "login";
    if (!authed && !isLogin) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      return NextResponse.redirect(url);
    }
    if (authed && isLogin) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (first === defaultLocale) {
    const rest = segments.slice(1).join("/");
    const url = request.nextUrl.clone();
    url.pathname = rest ? `/${rest}` : "/";
    return NextResponse.redirect(url);
  }

  if (first && isLocale(first) && first !== defaultLocale) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = pathname === "/" ? `/${defaultLocale}` : `/${defaultLocale}${pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
