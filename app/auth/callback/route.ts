import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createUserClient } from "@/lib/supabase/server";
import { ensureAccount } from "@/lib/account";

/**
 * Auth landing for every flow:
 * - OAuth / PKCE magic links arrive with `?code=` → exchangeCodeForSession.
 * - Email template links arrive with `?token_hash=&type=` → verifyOtp.
 * Then provisions account rows and routes to onboarding or the destination.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const next = url.searchParams.get("next") ?? "/dashboard";
  // Only allow internal redirects.
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  const supabase = await createUserClient();

  let authenticated = false;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    authenticated = !error;
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    authenticated = !error;
  }

  if (authenticated) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      if (type === "recovery") {
        return NextResponse.redirect(new URL("/reset-password", url.origin));
      }
      const { needsOnboarding } = await ensureAccount(supabase, user);
      return NextResponse.redirect(new URL(needsOnboarding ? "/onboarding" : safeNext, url.origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=auth_callback", url.origin));
}
