---
name: senzai-client-bootstrap
description: >-
  El paso 1 para arrancar cualquier cliente nuevo de Senzai, y la referencia centralizada del
  kernel arquitectónico. Úsalo ANTES de escribir código cuando: onboardees un cliente nuevo,
  construyas un client project (spoke), o diseñes cualquier feature de agente, marketing, tracking
  o reporting. Reúne los 5 docs del kernel (ARCHITECTURE, BLUEPRINT, Tracking Dictionary, Marketing
  Standard, Automation Intelligence Standard), el índice/router SENZAI_OS, la tabla de precedencia,
  los 2 contratos variables (client.config, campaign.brief), el orden de arranque y el checklist de
  onboarding. Si una idea ya está especificada en el kernel, este skill te lleva ahí en vez de
  re-derivarla.
---

# Senzai — Client Bootstrap (template arquitectónico)

> **El primer paso de un cliente nuevo.** Senzai es un *platform factory*: un prospecto elige un
> tier, y los operadores le construyen un producto a medida (su propio Next.js + Supabase) que
> emite eventos canónicos de vuelta al hub. Este skill es el punto de entrada: te dice qué leer,
> en qué orden, qué decisiones tomar, y dónde vive cada cosa — para que NO re-derives lo que el
> kernel ya especifica.

## El modelo en una frase

**Kernel invariante** (estándares + vocabulario/ledger canónico) **+ suite de herramientas
agnósticas al cliente.** Lo único que varía entre un cliente y otro son **dos contratos**:

- `client.config` — **estable**, por cliente, autor operador/sistema (instancia del *Configuration
  Matrix*).
- `campaign.brief` — **dinámico**, por campaña, autor el cliente (Tier 3).

Las herramientas no hardcodean un cliente: se parametrizan por esos dos contratos.

## Las 3 capas de documentos

### Capa 1 — KERNEL (la ley invariante; no se redefine por cliente)
| Doc | Gobierna | Copia en este skill |
|---|---|---|
| **ARCHITECTURE.md** | Qué es Senzai: platform factory, hub↔spoke, tiers, sync, convenciones | vive en el **repo root** (`/ARCHITECTURE.md`) — no se duplica |
| **BLUEPRINT_CLIENT_IMPLEMENTATION.md** | Cómo se construye un client project (spoke): schema, booking, pago, webhooks, go-live. **Canónico — gana en ambigüedad** | `kernel/BLUEPRINT_CLIENT_IMPLEMENTATION.md` |
| **SENZAI_UNIVERSAL_TRACKING_DICTIONARY_V1.md** | La lengua franca: `entity.action`, verbos aprobados (§7), contrato de atribución, KPIs | `kernel/SENZAI_UNIVERSAL_TRACKING_DICTIONARY_V1.md` |
| **SENZAI_MARKETING_IMPLEMENTATION_STANDARD.md** | Paid/orgánico: estructura de cuentas, umbrales de bidding (50/80), disciplina, anti-patterns | `kernel/SENZAI_MARKETING_IMPLEMENTATION_STANDARD.md` |
| **SENZAI_AUTOMATION_INTELLIGENCE_STANDARD_V1.md** | Valor de cara al cliente: 5 pilares, verified vs estimated, lenguaje llano por industria | `kernel/SENZAI_AUTOMATION_INTELLIGENCE_STANDARD_V1.md` |

> ⚠️ **Por qué hay copias aquí:** los 4 docs externos viven canónicamente en el repo del spoke
> piloto (`rivas_2.0`), fuera del hub. Estas copias los **centralizan** para que cualquier cliente
> nuevo los herede sin buscar rutas externas. Si el original cambia, re-sincronizá la copia.

### Capa 2 — ÍNDICE + HERRAMIENTAS (en este repo, `docs/architecture/`)
| Doc | Rol |
|---|---|
| **`docs/architecture/SENZAI_OS.md`** | El **router**: tabla de precedencia (§1) + los 2 contratos variables (`client.config` §5, `campaign.brief` §6). **Léelo primero.** |
| **`docs/architecture/agent.md`** (v0.4) | La herramienta de marketing acquisition (Tier 3): canales, loop de aprendizaje, autonomía/kill-criteria, intake de 3 wizards |
| **`docs/architecture/ads-phase-recommender.md`** | El recomendador de progresión de fase (cold-start gates → scorecard dual) |
| **`PHASE_6_QUESTIONNAIRE_DESIGN.md`** (repo root) | El diseño del intake (Configuration Matrix → cadena de wizards) |

### Capa 3 — POR-CLIENTE (instancias; el ejemplo vivo es Rivas, en `rivas_2.0`)
El **Configuration Matrix** del cliente (instancia de `client.config`) + los blueprints de
crecimiento (landing/SEO masterplan, entity map, route map). Plantilla en blanco:
`templates/CONFIGURATION_MATRIX_TEMPLATE.md`.

## Precedencia — quién gana cuando dos docs chocan

| Si la pregunta es sobre… | Manda |
|---|---|
| El hub / la fábrica / tiers / sync / convenciones | `ARCHITECTURE.md` |
| Construir un spoke: schema, booking, pago, webhooks, go-live | `BLUEPRINT_CLIENT_IMPLEMENTATION.md` |
| Vocabulario `entity.action`, atribución, KPIs | `SENZAI_UNIVERSAL_TRACKING_DICTIONARY_V1.md` |
| Estructura de cuentas, disciplina de pauta | `SENZAI_MARKETING_IMPLEMENTATION_STANDARD.md` |
| KPIs de cara al cliente, 5 pilares | `SENZAI_AUTOMATION_INTELLIGENCE_STANDARD_V1.md` |
| Los 2 contratos variables | `SENZAI_OS.md` (§5, §6) |

**Desempate en zona ambigua → `BLUEPRINT`.** **Upstream conceptual → `ARCHITECTURE`.** La tabla
autoritativa vive en `SENZAI_OS.md §1`.

## Orden de arranque de un cliente nuevo

1. **`ARCHITECTURE.md`** — entender el mundo: hub vs spoke, qué vive dónde, tiers.
2. **`SENZAI_OS.md`** — el router: precedencia + los 2 contratos. **Punto de entrada real.**
3. **`BLUEPRINT_CLIENT_IMPLEMENTATION.md`** — cómo se construye el spoke (system of record, eventos).
4. **`SENZAI_UNIVERSAL_TRACKING_DICTIONARY_V1.md`** — el vocabulario que el spoke DEBE emitir desde el día 1.
5. **Marketing + Intelligence Standards** — la capa de adquisición y la de reporte.
6. **Llenar el Configuration Matrix** del cliente (`templates/CONFIGURATION_MATRIX_TEMPLATE.md`) = instancia de `client.config`.
7. **Correr la cadena de wizards** del portal: Business Intelligence (mig 059) → Strategic interview (067) → Marketing intake (080, Tier 3).
8. **Tier 3 (ads):** `agent.md` + el `campaign.brief` (Capa 2 por campaña) + el phase-recommender.

## Checklist de onboarding (accionable)

- [ ] Tenant creado en el hub con `tier` (1/2/3) y `vertical`; `client.config` poblado vía el Configuration Matrix.
- [ ] Spoke scaffoldeado por el Blueprint (Next.js + Supabase propios), con `captureAcquisitionContext()` en las landings.
- [ ] El spoke emite eventos **server-side** con verbos aprobados (Dictionary §7); idempotency key `entity:id:event_name`.
- [ ] Atribución normalizada a canónico en **write time**, snapshot a `booking.attribution_snapshot`.
- [ ] Conversión norte = `booking.confirmed` / `payment.deposit_succeeded` valuada por `collected_revenue` (NO lead/form-fill).
- [ ] Cadena de wizards completada (BI → Strategic → Marketing).
- [ ] Tier 3: credenciales de ads vía "Grant Access" (Meta Partner / Google MCC / GBP); secretos en el credential store del hub, status en `client.config.integrations`.
- [ ] Reporting alimentando los 5 pilares (Money Made / Time Saved / Money Saved / Speed to Customer / Growth Engine), verified vs estimated.

## Reglas de oro (no-negociables del kernel)

1. **Conversión norte:** `booking.confirmed` / `payment.deposit_succeeded` valuada por `collected_revenue`. Optimizar SIEMPRE a collected_revenue, nunca a micro-conversiones.
2. **Database ROAS > platform-reported ROAS** (Meta/Google sobre-atribuyen).
3. **Eventos autoritativos solo server-side**, nunca desde el browser. Solo verbos aprobados (Dictionary §7).
4. **Las 3 preguntas (Marketing Std §20)** antes de toda acción: ¿produce data de la que aprender? ¿es comparable cross-client? ¿está conectada a collected_revenue?
5. **Cold-start** sembrado solo con priors **estructurales** cross-client — nunca creativos de otro tenant ni CPAs absolutos.
6. **n8n solo para** entrega de comunicaciones + crons sub-24h. Crons ≥24h → Senzai jobs.
7. **Senzai se queda en su lane:** captura la intención del cliente y la ejecuta/automatiza; NUNCA hace ni vigila las decisiones de negocio propias del cliente (precios, montos de descuento, margen). Advisa, no gatea.

## Recursos de este skill

- `kernel/` — los 4 docs del kernel externos, centralizados.
- `templates/CONFIGURATION_MATRIX_TEMPLATE.md` — el contrato `client.config` en blanco para un cliente nuevo.
- Las herramientas (`agent.md`, `ads-phase-recommender.md`) y el índice (`SENZAI_OS.md`) viven en `docs/architecture/` del repo — no se duplican aquí.
