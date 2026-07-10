# Handoff — Spoke Senzai: Invitaciones Digitales

## Cómo arrancar (en el repo NUEVO del proyecto)
1. Copiá la carpeta `.claude/skills/` de este bundle al **root del repo nuevo**.
2. Abrí Claude Code en ese repo y escribí:
   > "Carga el skill `senzai-spoke-kickoff` y arranca el proyecto del cliente de invitaciones digitales."
3. El skill te va a: cargar el kernel, INTERROGARTE, darte un PLAN, y recién ahí codear.

## Lo que trae este bundle
- `.claude/skills/senzai-spoke-kickoff/`        → el arranque guiado (empezá por aquí)
- `.claude/skills/senzai-client-bootstrap/`     → el kernel (5 docs) + template del Configuration Matrix
- `.claude/skills/cal-com-senzai-integration/`  → patrón outbox→drainer→ingest (cómo emitir al hub)
- `.claude/skills/instrumenting-conversion-tracking/` → Pixel/CAPI + GA4 (solo si hay ads)
- `CONFIGURATION_MATRIX.md`                      → la config del cliente (client.config). Tiene 3 decisiones pendientes.

## Lo que te tiene que dar el operador (NO están en este bundle — son credenciales)
- `tenant_id` del cliente en el hub
- URL del endpoint de ingest del hub
- connection key de ingestión por-tenant (para POSTear eventos)

## Reglas de oro (el skill las hace cumplir, pero recordalas)
- Conversión norte = pago del anfitrión (collected_revenue), nunca RSVPs/uploads.
- Eventos server-side, verbos aprobados, atribución en write-time.
- n8n solo comms + crons <24h; crons ≥24h → Senzai jobs.
