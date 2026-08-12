import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const protectedApiPrefixes = [
  "/api/admin/",
  "/api/billing/",
  "/api/bookings/",
  "/api/flights/orders",
  "/api/flights/revalidate",
  "/api/insurance/requests",
  "/api/payments/checkout",
  "/api/payments/session",
  "/api/portal/",
  "/api/service-requests",
  "/api/travellers",
  "/api/trips",
  "/api/visa/applications",
  "/api/visa/check",
] as const;

function isProtectedApi(pathname: string) {
  return protectedApiPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(prefix));
}

function apiError(message: string, status: number) {
  return NextResponse.json({ message }, { status });
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const protectedApi = isProtectedApi(pathname);
  const protectedPage =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/staff") ||
    (pathname.startsWith("/portal") && pathname !== "/portal/login");

  if ((!protectedApi && !protectedPage) || pathname === "/admin/login") {
    return NextResponse.next();
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    if (protectedApi) return apiError("Authentication is not configured.", 503);
    const url = request.nextUrl.clone();
    url.pathname = pathname.startsWith("/portal") ? "/portal/login" : "/admin/login";
    return NextResponse.redirect(url);
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: {
            name: string;
            value: string;
            options?: Parameters<typeof response.cookies.set>[2];
          }[]
        ) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        }
      }
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    if (protectedApi) return apiError("Authentication required.", 401);
    const url = request.nextUrl.clone();
    url.pathname = pathname.startsWith("/portal") ? "/portal/login" : "/admin/login";
    return NextResponse.redirect(url);
  }

  const needsProfile = protectedApi || pathname.startsWith("/admin") || pathname.startsWith("/staff");
  const { data: profile, error: profileError } = needsProfile
    ? await supabase.from("profiles").select("role, status, suspended_at").eq("id", user.id).maybeSingle()
    : { data: null, error: null };

  if (profileError) {
    if (protectedApi) return apiError("Account authorization is temporarily unavailable.", 503);
    const url = request.nextUrl.clone();
    url.pathname = "/portal";
    return NextResponse.redirect(url);
  }

  if (profile?.status === "suspended" || profile?.status === "disabled" || profile?.suspended_at) {
    if (protectedApi) return apiError("Account access is suspended.", 403);
    const url = request.nextUrl.clone();
    url.pathname = "/portal";
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith("/api/admin/") || pathname.startsWith("/admin")) {
    if (!profile?.role || !["admin", "owner"].includes(profile.role)) {
      if (protectedApi) return apiError("Administrator permission required.", 403);
      const url = request.nextUrl.clone();
      url.pathname = "/portal";
      return NextResponse.redirect(url);
    }
  }

  if (pathname.startsWith("/staff")) {
    if (!profile?.role || !["staff", "agent", "admin", "owner"].includes(profile.role)) {
      const url = request.nextUrl.clone(); url.pathname = "/portal"; return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/portal/:path*",
    "/staff/:path*",
    "/api/admin/:path*",
    "/api/billing/:path*",
    "/api/bookings/:path*",
    "/api/flights/orders/:path*",
    "/api/flights/revalidate/:path*",
    "/api/insurance/requests/:path*",
    "/api/payments/checkout/:path*",
    "/api/payments/session/:path*",
    "/api/portal/:path*",
    "/api/service-requests/:path*",
    "/api/travellers/:path*",
    "/api/trips/:path*",
    "/api/visa/applications/:path*",
    "/api/visa/check/:path*",
  ],
};
