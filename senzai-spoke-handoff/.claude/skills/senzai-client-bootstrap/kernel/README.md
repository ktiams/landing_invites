# kernel/ — los docs canónicos del kernel, centralizados

Estos 4 documentos son la **ley invariante** de Senzai. Canónicamente viven en el repo del spoke
piloto (`rivas_2.0`), fuera del hub — estas son **copias centralizadas** para que cualquier cliente
nuevo los herede desde el hub sin depender de rutas externas.

| Archivo | Origen canónico |
|---|---|
| `BLUEPRINT_CLIENT_IMPLEMENTATION.md` | `rivas_2.0/BLUEPRINT_CLIENT_IMPLEMENTATION.md` |
| `SENZAI_UNIVERSAL_TRACKING_DICTIONARY_V1.md` | `rivas_2.0/SENZAI_UNIVERSAL_TRACKING_DICTIONARY_V1.md` |
| `SENZAI_MARKETING_IMPLEMENTATION_STANDARD.md` | `rivas_2.0/SENZAI_MARKETING_IMPLEMENTATION_STANDARD.md` |
| `SENZAI_AUTOMATION_INTELLIGENCE_STANDARD_V1.md` | `rivas_2.0/SENZAI_AUTOMATION_INTELLIGENCE_STANDARD_V1.md` |

> `ARCHITECTURE.md` NO está acá: vive y se mantiene en el **root de este repo** (`/ARCHITECTURE.md`).
> No se duplica para evitar divergencia.

**Sincronización:** si un original cambia en `rivas_2.0`, re-copiá la versión nueva acá. Snapshot
inicial tomado el 2026-06-12. La fuente de verdad sigue siendo el original; esto es una caché de
lectura para el bootstrap de clientes.
