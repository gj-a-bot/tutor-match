import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import type { SupabaseCookieToSet } from "@/lib/supabase/cookie-methods";

/** 未登录可访问：首页、认证页、政策页、找老师列表（只读脱敏视图） */
function isPublicPath(pathname: string) {
  if (pathname === "/" || pathname === "/tutors") return true;
  return pathname.startsWith("/auth/") || pathname.startsWith("/policies/");
}

function loginUrl(request: NextRequest, redirectPath?: string) {
  const url = request.nextUrl.clone();
  url.pathname = "/auth/login";
  url.search = "";
  if (redirectPath && redirectPath !== "/") {
    url.searchParams.set("redirect", redirectPath);
  }
  return url;
}

function maybeRedirectLocalhostToHttp(request: NextRequest) {
  if (process.env.NODE_ENV !== "development") return null;
  const { hostname, protocol } = request.nextUrl;
  if (
    (hostname === "localhost" || hostname === "127.0.0.1") &&
    protocol === "https:"
  ) {
    const url = request.nextUrl.clone();
    url.protocol = "http:";
    return NextResponse.redirect(url);
  }
  return null;
}

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const protocolFix = maybeRedirectLocalhostToHttp(request);
  if (protocolFix) return protocolFix;

  if (pathname.startsWith("/api/auth/set-session")) {
    return NextResponse.next({ request });
  }

  if (pathname.startsWith("/api")) {
    return NextResponse.next({ request });
  }

  if (!hasSupabaseEnv()) {
    if (isPublicPath(pathname)) {
      return NextResponse.next({ request });
    }
    return NextResponse.redirect(loginUrl(request, `${pathname}${request.nextUrl.search}`));
  }

  let supabaseResponse = NextResponse.next({ request });

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet: SupabaseCookieToSet[]) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            );
            supabaseResponse = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            );
          },
        },
      }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const forceAuthView = request.nextUrl.searchParams.get("force") === "1";

    if (!user && !isPublicPath(pathname)) {
      return NextResponse.redirect(
        loginUrl(request, `${pathname}${request.nextUrl.search}`)
      );
    }

    if (
      user &&
      !forceAuthView &&
      (pathname === "/auth/login" || pathname === "/auth/register")
    ) {
      const redirect = request.nextUrl.searchParams.get("redirect");
      const url = request.nextUrl.clone();
      url.pathname = redirect && redirect.startsWith("/") ? redirect : "/";
      url.search = "";
      return NextResponse.redirect(url);
    }

    const adminPaths = ["/admin"];
    if (adminPaths.some((p) => pathname.startsWith(p))) {
      if (!user) {
        return NextResponse.redirect(loginUrl(request, pathname));
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role !== "admin") {
        const url = request.nextUrl.clone();
        url.pathname = "/";
        return NextResponse.redirect(url);
      }
    }

    return supabaseResponse;
  } catch (err) {
    console.error("middleware updateSession:", err);
    if (isPublicPath(pathname)) {
      return NextResponse.next({ request });
    }
    return NextResponse.redirect(loginUrl(request, `${pathname}${request.nextUrl.search}`));
  }
}
