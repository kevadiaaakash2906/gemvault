import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "@/lib/env";
import { isPublicPath, needsSignIn } from "@/lib/permissions";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // getClaims() checks the login's signature on this server without a trip to Supabase
  // (when the project uses Supabase's newer signing keys), which keeps every click fast.
  // The database still checks who you are on every query, so access is never trusted from this check alone.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims ?? null;

  const path = request.nextUrl.pathname;
  const redirectTo = (to: string) => {
    const redirect = NextResponse.redirect(new URL(to, request.url));
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  };

  if (!user && !isPublicPath(path)) {
    if (needsSignIn(path)) return redirectTo("/login");
    return NextResponse.rewrite(new URL("/page-not-found", request.url)); // no such page, so src/app/not-found.tsx is shown
  }
  // Signed in, the sign-in page and the visitors' catalogue preview lead to the dashboard, which sends buyers on to their full catalogue.
  if (user && (path === "/login" || path === "/collection")) return redirectTo("/dashboard");
  return response;
}
