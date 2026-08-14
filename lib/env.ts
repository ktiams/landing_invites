import { z } from "zod";

export function getPublicAppUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredUrl) return configuredUrl;

  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  return vercelHost ? `https://${vercelHost}` : "http://localhost:3000";
}

const serverSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.preprocess(
    (value) => (typeof value === "string" && value.trim() ? value.trim() : getPublicAppUrl()),
    z.url(),
  ),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  STRIPE_SECRET_KEY: z.string().min(1).optional(),
  STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM_EMAIL: z.email().optional(),
  CRON_SECRET: z.string().min(24).optional(),
  SENZAI_TENANT_ID: z.uuid().optional(),
  SENZAI_INGEST_URL: z.url().optional(),
  SENZAI_CONNECTION_KEY: z.string().min(1).optional(),
  SENZAI_CONNECTION_SECRET: z.string().min(1).optional(),
  META_CAPI_ACCESS_TOKEN: z.string().min(1).optional(),
  META_CAPI_API_VERSION: z.string().min(1).optional(),
  META_TEST_EVENT_CODE: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  cached ??= serverSchema.parse(process.env);
  return cached;
}

export function getSenzaiCredentials() {
  const env = getServerEnv();
  const values = [env.SENZAI_TENANT_ID, env.SENZAI_INGEST_URL, env.SENZAI_CONNECTION_KEY, env.SENZAI_CONNECTION_SECRET];
  if (values.every(Boolean)) {
    return {
      tenantId: env.SENZAI_TENANT_ID!,
      ingestUrl: env.SENZAI_INGEST_URL!,
      connectionKey: env.SENZAI_CONNECTION_KEY!,
      connectionSecret: env.SENZAI_CONNECTION_SECRET!,
    };
  }
  if (values.some(Boolean)) throw new Error("Senzai credentials are partially configured");
  return null;
}
