# CONFIGURATION_MATRIX — `<CLIENT_NAME>` · v1 (TEMPLATE)

> Instancia del contrato **`client.config`** (SENZAI_OS §5) — la config ESTABLE de un cliente.
> Llená cada campo con la realidad operativa del negocio. Prueba de admisión de un campo: (a) varía
> por cliente, (b) no es derivable del kernel, (c) no es un secreto (los secretos → credential store
> del hub). Usado junto con: BLUEPRINT, Tracking Dictionary, Marketing Standard, Intelligence Standard.

## 1. Identidad del tenant
| Campo | Valor |
|---|---|
| `tenant_id` (UUID canónico) | |
| Nombre del negocio | |
| `client_platform_url` (NEXT_PUBLIC_APP_URL del spoke) | |
| Mercado primario / secundario | |
| Moneda | |
| Idiomas (`languages`) + default | |
| Timezone | |
| `geo_markets` (SEO local / GBP) | |
| Estilo de marca / posicionamiento | |

## 2. Tier + vertical
| Campo | Valor |
|---|---|
| `tier` (1 Launch / 2 Momentum / 3 Scale) | |
| `vertical` (ej. tattoo_studio, home_services) → kpi_label_map + priors | |

## 3. Modelo de negocio (alimenta el Blueprint)
| Regla | Valor |
|---|---|
| Industria | |
| Modelo de booking (cita / walk-in / …) | |
| ¿Consulta requerida? + fee + duración | |
| Depósito + balance | |
| ¿Múltiples sesiones? | |
| Catálogo de servicios (ref al spoke = source of truth) | |
| Waiver / compliance | |

## 4. Branding
| Campo | Valor |
|---|---|
| Voz / paleta / posicionamiento | |
| Logo / fonts (ref a storage) | |
| `higgsfield_soul_presets` (IDs de look reproducible) | |

## 5. Integraciones (SOLO status — los secretos van al credential store del hub)
| Integración | Status (connected / pending) |
|---|---|
| meta · google · stripe · calcom · gbp · higgsfield | |

## 6. Marketing (Tier 3)
| Campo | Valor |
|---|---|
| `channels_active` ([meta, google_search, youtube, gbp, organic, geo]) — el tracking stack se DERIVA de aquí | |
| `monthly_ad_budget` | |
| `budget_allocation` (caps/floors — el agente propone, el operador aprueba) | |
| `threshold_overrides` (solo overrides de los defaults del kernel) | |
| `brand_safety_rules` | |
| `autonomy_posture` (read_only / propose_approve / autonomous_guardrails) | |
| `seasonality` (declarada solo en cold-start; luego se deriva del ledger) | |
| Target CPA (≈ 30% del valor del cliente — LTV:CAC ≈ 3:1) | |

## 7. Reporting
| Campo | Valor |
|---|---|
| `kpi_label_map` (wording por industria) | |
| `configured_hourly_rate` (para labor_cost_saved) | |
| `time_assumptions` (kernel default; override opcional) | |

## 8. Vocabulario + blueprint
| Campo | Valor |
|---|---|
| `vocabulary.extensions` (SOLO adiciones entity.action del cliente, documentadas) | |
| `blueprint_ref` (→ el growth blueprint del cliente) | |

---

**Frontera (lo que NO entra aquí):** taxonomía source/medium/campaign_type → kernel; fórmulas de
KPI, nombres de evento y verbos → kernel; lista de componentes de tracking → **derivada** de
`channels_active`; triggers de activación de canal y umbrales de bidding (50/80) → kernel;
**secretos → credential store del hub.**
