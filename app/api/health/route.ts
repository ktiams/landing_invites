import { NextResponse } from "next/server";
import { isPublicSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export function GET() {
  const supabasePublic = isPublicSupabaseConfigured();
  const supabaseAdmin = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  const ready = supabasePublic && supabaseAdmin;

  return NextResponse.json(
    {
      status: ready ? "ok" : "degraded",
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
      services: {
        web: "ok",
        supabasePublic: supabasePublic ? "configured" : "missing",
        supabaseAdmin: supabaseAdmin ? "configured" : "missing",
        stripe: process.env.STRIPE_SECRET_KEY?.trim() ? "configured" : "optional_unconfigured",
        resend: process.env.RESEND_API_KEY?.trim() ? "configured" : "optional_unconfigured",
      },
    },
    { status: ready ? 200 : 503 },
  );
}
