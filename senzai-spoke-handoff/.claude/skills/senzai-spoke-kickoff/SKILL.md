---
name: senzai-spoke-kickoff
description: >-
  Arranque guiado de un client project (spoke) nuevo de Senzai, para el desarrollador que lo va a
  construir. Úsalo al EMPEZAR cualquier spoke nuevo: primero carga el kernel (senzai-client-bootstrap)
  + el patrón de emisión al hub (cal-com-senzai-integration), después INTERROGA al desarrollador con
  las preguntas necesarias para dejar el proyecto sólido, produce un PLAN (schema, contrato de eventos
  canónicos, rutas, reminders, storage) y solo codea tras aprobación. Fija el stack estándar
  (Next.js + Supabase + Vercel; n8n solo comms/crons <24h; Stripe Connect si hay cobro) y hace cumplir
  las reglas de oro del kernel (conversión norte = collected_revenue, eventos server-side, atribución
  en write-time). Dispara con: "nuevo spoke", "cliente nuevo de Senzai", "empezar client project",
  "arrancar el proyecto del cliente", "kickoff", "montar el producto del cliente".
---

# Senzai — Spoke Kickoff (arranque de un client project)

> Este skill es para el **desarrollador** que va a construir un spoke nuevo. Su trabajo es
> **NO dejarte codear a ciegas**: primero entender el kernel, después interrogarte, después
> planear, y solo entonces construir. Seguí los pasos en orden.

## Stack obligatorio (estándar de todo spoke — no lo cambies)

| Capa | Tecnología |
|---|---|
| Frontend + Backend | **Next.js (App Router) + TypeScript**, en **Vercel** |
| DB + Auth + Storage | **Supabase** (Postgres + RLS + Auth + Storage) |
| Comunicaciones | **n8n** SOLO para envío de emails/mensajes y crons **<24h** |
| Crons ≥24h / jobs | **Senzai jobs** (o cron del spoke) — nunca n8n |
| Pagos (si el cliente cobra) | **Stripe Connect** |
| Emisión al hub | **outbox `business_events` + drainer (cron) → endpoint ingest** |

## Paso 0 — Cargá el contexto ANTES de nada

1. Cargá el skill **`senzai-client-bootstrap`** y leé el kernel completo (ARCHITECTURE, SENZAI_OS,
   BLUEPRINT_CLIENT_IMPLEMENTATION, Tracking Dictionary, Automation Intelligence Standard).
2. Cargá el skill **`cal-com-senzai-integration`** por el patrón **outbox → drainer → ingest**
   (aplica a CUALQUIER integración, no solo Cal.com — es cómo el spoke le reporta al hub).
3. Si va a haber tracking de conversión / ads en las landings, cargá **`instrumenting-conversion-tracking`**.
4. Si el operador te pasó un **Configuration Matrix** del cliente, leélo — es la fuente de verdad
   de `client.config`.

## Paso 1 — INTERROGÁ al desarrollador/stakeholder (no asumas defaults de negocio)

Preguntá de a poco, con opciones cuando aplique. Cubrí al menos:

- **Tier** del cliente (1 Launch / 2 Momentum / 3 Scale) y si se le corre pauta.
- **Conversión norte:** ¿cuál es el evento de **dinero**? (casi siempre un pago/booking del cliente-final).
- **Pagos:** ¿el cliente cobra? → Stripe Connect + qué modelo (one-time / suscripción / paquetes).
- **Modelo de datos y multi-tenancy interna** (si el spoke es a su vez multi-tenant).
- **Auth:** ¿quién necesita login vs quién entra por link/token?
- **Integraciones** requeridas (email sender, Stripe, calendario, etc.).
- **Atribución:** de dónde vienen los clientes; capturarla en las landings.
- **Reporting:** hourly rate para Time Saved, wording de KPIs por industria.
- **Go-live:** dominios, ambientes, quién opera qué.
- Cualquier feature especial (uploads, storage, retención de datos, compliance/privacidad).

Marcá cada respuesta abierta como decisión pendiente; **no inventes** montos, precios ni políticas.

## Paso 2 — Entregá un PLAN (sin codear todavía)

Con las respuestas, producí y hacé aprobar:

1. **Esquema Supabase + RLS** (tablas, tenancy, políticas).
2. **Contrato de eventos canónicos** que el spoke emitirá al hub: verbos aprobados del **Dictionary §7**,
   **server-side**, idempotency `entity:id:event_name`, atribución sellada en **write-time**.
   Distinguí: eventos **canónicos al hub** (plata + atribución) vs eventos **internos del producto**
   (que a lo sumo van al hub **agregados** para Time Saved/Growth).
3. **Mapa de rutas Next.js** (landings con `captureAcquisitionContext()`, dashboards, API).
4. **Plan de comunicaciones/reminders** (Senzai jobs ≥24h + n8n para el envío).
5. **Storage/uploads** si aplica (buckets, signed URLs, RLS, retención).
6. **Integración al hub** (outbox + drainer + credenciales de ingest por-tenant).

## Paso 3 — Recién ahí, construí

Codeá contra el plan aprobado. Emití eventos desde el día 1. Verificá que lleguen al hub.

## Reglas de oro del kernel (no-negociables)

1. **Conversión norte** = pago/booking del cliente-final valuado por **`collected_revenue`**.
   NUNCA optimices a micro-conversiones (form-fills, RSVPs, uploads, clicks).
2. **Eventos autoritativos SOLO server-side**, verbos aprobados (Dictionary §7), atribución en write-time.
3. **Database ROAS > platform-reported ROAS** (Meta/Google sobre-atribuyen).
4. **n8n solo** comms + crons <24h; crons ≥24h → Senzai jobs.
5. **Senzai se queda en su lane:** captura y ejecuta la intención del cliente; **no** decide ni vigila
   precios/descuentos/margen del cliente — advisa, no gatea.
6. **Secretos** → credential store del hub, nunca en `client.config` ni en el repo.

## Entregables al operador (recordáselos)

- Configuration Matrix lleno (instancia de `client.config`).
- `tenant_id` del cliente + URL del endpoint ingest del hub + connection key de ingestión por-tenant.
- Confirmación de las decisiones de negocio pendientes antes de go-live.
