export type BusinessEventRow = {
  id: string;
  event_name: string;
  occurred_at: string;
  entity_type: string;
  entity_id: string;
  idempotency_key: string;
  refs: Record<string, unknown>;
  data: Record<string, unknown>;
  source_route: string;
  authoritative_source: string;
  senzai_attempts: number;
};
