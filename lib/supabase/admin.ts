import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";
import { getPublicSupabaseConfig } from "./config";

export function createAdminClient() {
  const publicEnv = getPublicSupabaseConfig();
  const serviceRoleKey = getServerEnv().SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceRoleKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured.");

  return createClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
