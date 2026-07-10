begin;

create or replace function public.record_payment_succeeded(
  p_order_id uuid,
  p_payment_intent_id text,
  p_checkout_session_id text,
  p_amount_cents integer,
  p_currency text,
  p_paid_at timestamptz,
  p_stripe_event_id text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment_id uuid;
  v_order public.event_orders;
begin
  select * into v_order from public.event_orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found'; end if;
  if p_amount_cents <> v_order.amount_cents or upper(p_currency) <> v_order.currency then
    insert into public.financial_event_logs(host_id, order_id, event_name, severity, refs, data, occurred_at)
    values(v_order.host_id, v_order.id, 'reconciliation.payment_amount_mismatch', 'critical',
      jsonb_build_object('stripe_event_id', p_stripe_event_id),
      jsonb_build_object('expected_amount_cents', v_order.amount_cents, 'received_amount_cents', p_amount_cents), p_paid_at);
    raise exception 'payment_amount_mismatch';
  end if;

  insert into public.payments(order_id, stripe_payment_intent_id, stripe_checkout_session_id, amount_cents, currency, status, paid_at)
  values(v_order.id, p_payment_intent_id, p_checkout_session_id, p_amount_cents, upper(p_currency), 'succeeded', p_paid_at)
  on conflict(stripe_payment_intent_id) do update set status = excluded.status, paid_at = excluded.paid_at, updated_at = now()
  returning id into v_payment_id;

  update public.event_orders set status = 'paid', stripe_checkout_session_id = p_checkout_session_id, updated_at = now() where id = v_order.id;
  update public.events set status = 'paid', updated_at = now() where id = v_order.event_id and status in ('draft', 'checkout_pending');

  insert into public.financial_event_logs(host_id, order_id, event_name, refs, data, occurred_at)
  values(v_order.host_id, v_order.id, 'payment.succeeded',
    jsonb_build_object('payment_id', v_payment_id, 'stripe_event_id', p_stripe_event_id),
    jsonb_build_object('amount_cents', p_amount_cents, 'currency', upper(p_currency)), p_paid_at)
  on conflict do nothing;

  insert into public.business_events(event_name, occurred_at, entity_type, entity_id, source_route,
    authoritative_source, idempotency_key, refs, data)
  values('payment.succeeded', p_paid_at, 'payment', v_payment_id, '/api/webhooks/stripe',
    'stripe.checkout.session.completed', 'payment:' || v_payment_id || ':payment.succeeded',
    jsonb_build_object('payment_id', v_payment_id, 'event_order_id', v_order.id, 'event_id', v_order.event_id, 'host_id', v_order.host_id, 'stripe_event_id', p_stripe_event_id),
    jsonb_build_object('amount_cents', p_amount_cents, 'currency', upper(p_currency), 'package', v_order.package_snapshot, 'attribution', v_order.attribution_snapshot))
  on conflict(idempotency_key) do nothing;

  return v_payment_id;
end $$;

revoke all on function public.record_payment_succeeded(uuid,text,text,integer,text,timestamptz,text) from public, anon, authenticated;
grant execute on function public.record_payment_succeeded(uuid,text,text,integer,text,timestamptz,text) to service_role;

commit;
