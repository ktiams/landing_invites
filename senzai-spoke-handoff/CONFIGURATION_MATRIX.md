# CONFIGURATION_MATRIX — `Digital Invitations` · v1 (DRAFT)

> Instancia del contrato **`client.config`** (SENZAI_OS §5) — la config ESTABLE del cliente.
> Negocio: **invitaciones digitales**. Ofrece a anfitriones de eventos: landing por evento,
> dashboard de RSVP, reminders/confirmaciones por email, y "photo dump" (Supabase Storage).
> `[DECISIÓN PENDIENTE]` = confirmar con el operador antes de go-live.

## 0. Naturaleza especial de este cliente (LEER PRIMERO)

Es un producto **multi-tenant anidado**: `Senzai (hub) → este spoke (1 tenant) → anfitriones (hosts) → eventos → invitados (guests)`.
- Senzai **solo** conoce hasta el spoke. Hosts/events/guests son **datos internos** del spoke (multi-tenancy propia con `host_id`/`event_id`).
- **Dinero real = cuando un anfitrión PAGA** por su paquete → conversión norte. RSVPs y fotos = **uso del producto**, no la conversión de plata (alimentan Time Saved / Growth, no la optimización de pauta).

## 1. Identidad del tenant
| Campo | Valor |
|---|---|
| `tenant_id` (UUID canónico) | `[PENDIENTE — se genera al crear el tenant en el hub]` |
| Nombre del negocio | `[PENDIENTE — nombre comercial del cliente]` |
| `client_platform_url` (NEXT_PUBLIC_APP_URL del spoke) | `[PENDIENTE — dominio del spoke]` |
| Mercado primario / secundario | `[PENDIENTE]` |
| Moneda | `USD` `[confirmar]` |
| Idiomas + default | `es` (default) `+ en` `[confirmar]` |
| Timezone | `[PENDIENTE]` |
| `geo_markets` (SEO local / GBP) | N/A al inicio (producto, no local-services) |
| Estilo de marca / posicionamiento | Celebracional / elegante / eventos `[afinar con el cliente]` |

## 2. Tier + vertical
| Campo | Valor |
|---|---|
| `tier` | **`[DECISIÓN PENDIENTE]`** — recomendado **Tier 1/2** (montarle el producto) para empezar; **Tier 3** solo si además le consigues anfitriones con pauta |
| `vertical` | **`digital_invitations`** — ⚠️ NUEVO, no existe en el enum. Registrar como extensión (§8) + definir su `kpi_label_map` |

## 3. Modelo de negocio (alimenta el Blueprint)
| Regla | Valor |
|---|---|
| Industria | Invitaciones digitales / gestión de eventos (SaaS-servicio) |
| Modelo de booking | **N/A citas.** El "cierre" = el anfitrión **contrata/paga** un paquete de evento |
| ¿Consulta requerida? | No (probable) `[confirmar]` |
| Depósito + balance | **`[DECISIÓN PENDIENTE]`** — ¿one-time por evento? ¿suscripción? ¿tiers de paquete? Define la conversión norte |
| ¿Múltiples sesiones? | N/A (1 evento = 1 entrega) |
| Catálogo de servicios | Paquetes de invitación (source of truth = tabla `packages` del spoke) |
| Waiver / compliance | ⚠️ **Consentimiento/privacidad del photo dump** (fotos de invitados) — política + aceptación al subir |

## 4. Branding
| Campo | Valor |
|---|---|
| Voz / paleta / posicionamiento | `[PENDIENTE — del cliente]` |
| Logo / fonts (ref a storage) | `[PENDIENTE]` |
| `higgsfield_soul_presets` | N/A (por ahora) |

## 5. Integraciones (SOLO status — secretos → credential store del hub)
| Integración | Status |
|---|---|
| stripe (si los hosts pagan) | `pending` **`[DECISIÓN PENDIENTE]`** |
| email sender (Resend/SMTP para reminders) | `pending` — **requerido** |
| meta · google | N/A salvo Tier 3 |
| calcom · gbp · higgsfield | N/A |

## 6. Marketing (Tier 3) — solo si aplica
| Campo | Valor |
|---|---|
| `channels_active` | `[N/A hasta decidir Tier 3]` |
| `monthly_ad_budget` / `budget_allocation` | `[PENDIENTE si Tier 3]` |
| `autonomy_posture` | `read_only` al inicio |
| Target CPA | ≈ 30% del valor de un anfitrión (LTV:CAC ≈ 3:1) `[si Tier 3]` |

## 7. Reporting
| Campo | Valor |
|---|---|
| `kpi_label_map` | Eventos-oriented: "Eventos activos", "Invitados confirmados", "Recordatorios enviados", "Fotos recolectadas" `[afinar]` |
| `configured_hourly_rate` | `[PENDIENTE]` (para labor_cost_saved / Time Saved) |
| `time_assumptions` | kernel default (override si se mide el ahorro real de reminders manuales) |

## 8. Vocabulario + blueprint
| Campo | Valor |
|---|---|
| `vocabulary.extensions` | **Al hub SOLO canónicos:** `payment.succeeded` (host paga) + atribución. **Eventos de producto** (`rsvp.confirmed`, `photo.uploaded`, `reminder.sent`) = internos al spoke; al hub van **agregados** que alimentan Time Saved/Growth, documentados como extensión de este cliente |
| `blueprint_ref` | `[PENDIENTE — el growth blueprint del cliente]` |

---

## Notas de arquitectura para el dev (específicas de este cliente)

- **Modelo de datos (spoke):** `hosts` → `events` (1 host N eventos) → `guests`/`rsvps` (N por evento) → `event_photos` (Storage bucket por evento). RLS por `host_id`/`event_id`; el invitado sube por **link/token** (no login) con **signed upload URL**; el host colecta todo al final.
- **Conversión norte:** `payment.succeeded` cuando el host paga, valuada por `collected_revenue`. **Nunca** optimizar a RSVP/upload.
- **Reminders:** agendado ≥24h → **Senzai job / cron del spoke**; el **envío** del email → **n8n** (o el email sender del spoke). n8n nunca agenda crons ≥24h.
- **Emisión al hub:** outbox `business_events` + drainer (cron) → endpoint ingest del hub, **server-side**, idempotency `entity:id:event_name`, atribución sellada en write-time. `captureAcquisitionContext()` en la landing del anfitrión.
- **Frontera:** taxonomía source/medium, fórmulas de KPI y verbos → kernel; secretos → credential store del hub.

## Decisiones que el operador debe cerrar antes de go-live
1. **Tier** (1/2 vs 3 con pauta).
2. **Cómo cobra el host** (one-time / suscripción / paquetes) → define Stripe + conversión norte.
3. **Retención de fotos** (¿se borran X días post-evento? → costo de Storage + política de privacidad).
