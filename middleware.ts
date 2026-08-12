import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const protectedRoute =
    request.nextUrl.pathname.startsWith("/admin") ||
    request.nextUrl.pathname.startsWith("/staff") ||
    (request.nextUrl.pathname.startsWith("/portal") && request.nextUrl.pathname !== "/portal/login");

  if (!protectedRoute || request.nextUrl.pathname === "/admin/login") {
    return NextResponse.next();
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const url = request.nextUrl.clone();
    url.pathname = request.nextUrl.pathname.startsWith("/portal") ? "/portal/login" : "/admin/login";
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
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = request.nextUrl.pathname.startsWith("/portal") ? "/portal/login" : "/admin/login";
    return NextResponse.redirect(url);
  }

  if (request.nextUrl.pathname.startsWith("/admin")) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (!profile?.role || !["admin", "owner"].includes(profile.role)) {
      const url = request.nextUrl.clone();
      url.pathname = "/portal";
      return NextResponse.redirect(url);
    }
  }

  if (request.nextUrl.pathname.startsWith("/staff")) {
    const { data: profile } = await supabase.from("profiles").select("role, status, suspended_at").eq("id", user.id).maybeSingle();
    if (!profile?.role || !["staff", "agent", "admin", "owner"].includes(profile.role) || profile.status === "suspended" || profile.status === "disabled" || profile.suspended_at) {
      const url = request.nextUrl.clone(); url.pathname = "/portal"; return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/portal/:path*", "/staff/:path*"]
};
