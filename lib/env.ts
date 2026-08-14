import { z } from "zod";

export function getPublicAppUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredUrl) return configuredUrl;

  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  return vercelHost ? `https://${vercelHost}` : "http://localhost:3000";
}

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.url().optional());

const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: optionalString,
  STRIPE_SECRET_KEY: optionalString,
  STRIPE_WEBHOOK_SECRET: optionalString,
  RESEND_API_KEY: optionalString,
  RESEND_FROM_EMAIL: z.preprocess(emptyToUndefined, z.email().optional()),
  CRON_SECRET: z.preprocess(emptyToUndefined, z.string().min(24).optional()),
  SENZAI_TENANT_ID: z.preprocess(emptyToUndefined, z.uuid().optional()),
  SENZAI_INGEST_URL: optionalUrl,
  SENZAI_CONNECTION_KEY: optionalString,
  SENZAI_CONNECTION_SECRET: optionalString,
  META_CAPI_ACCESS_TOKEN: optionalString,
  META_CAPI_API_VERSION: optionalString,
  META_TEST_EVENT_CODE: optionalString,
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
