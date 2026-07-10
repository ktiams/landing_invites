import { getSenzaiCredentials } from "@/lib/env";
import type { BusinessEventRow } from "./types";

const CONTRACT_VERSION = "2026-04-21";

export async function sendToSenzai(row: BusinessEventRow) {
  const credentials = getSenzaiCredentials();
  if (!credentials) return { configured: false as const };

  const amountCents = Number(row.data.amount_cents);
  const body = {
    tenant_id: credentials.tenantId,
    event_name: row.event_name,
    contract_version: CONTRACT_VERSION,
    source_event_id: row.id,
    idempotency_key: row.idempotency_key,
    occurred_at: row.occurred_at,
    entity: { type: row.entity_type, id: row.entity_id },
    ...(Number.isFinite(amountCents) ? {
      amount: { value: Math.round(amountCents), currency: row.data.currency ?? "USD", unit: "cents" },
    } : {}),
    attributes: {
      refs: row.refs,
      data: row.data,
      source_route: row.source_route,
      authoritative_source: row.authoritative_source,
    },
  };

  const response = await fetch(credentials.ingestUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-senzai-connection-key": credentials.connectionKey,
      "x-senzai-connection-secret": credentials.connectionSecret,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Senzai ingest returned ${response.status}`);
  return { configured: true as const };
}
