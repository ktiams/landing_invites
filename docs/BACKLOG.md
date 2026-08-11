# Backlog de ideas — Senzai Digital Invitations

> Ideas de features fuera del plan maestro ([PLAN.md](./PLAN.md)) que queremos
> atender más adelante. Cada entrada es autocontenida: describe qué es, dónde
> encaja y qué decisiones quedan abiertas, para poder retomarla sin re-explicar.
>
> Estados: `idea` · `en análisis` · `listo para implementar` · `hecho` · `descartado`

---

## 1. Preview en mockup de celular (scrolleable) + QR para abrir en el teléfono

- **Estado:** idea
- **Prioridad:** a definir
- **Fuente:** referencia enviada por el usuario el **2026-07-11** (mockup de una invitación de XV años "Florencia" dentro de un celular, con hint "Scrolleá!" y un QR "Escaneá el QR y míralo en tu celu").

### Qué es
La invitación digital se muestra **dentro de un mockup realista de celular** y se puede **hacer scroll dentro del teléfono** para recorrerla. Un badge animado ("Scrolleá!" con chevrons hacia abajo) invita a desplazarse. Debajo, un **código QR** con el texto "Escaneá el QR y míralo en tu celu" abre la invitación real en el teléfono de quien escanea.

### Dos piezas
1. **Mockup de celular scrolleable** que renderiza la invitación **real** (no una imagen estática), con indicador de scroll (badge "Scrolleá!" + chevrons animados que se atenúan al empezar a desplazarse).
2. **QR** que codifica la **URL pública** de la invitación (`/e/[slug]`) para abrirla en el móvil; idealmente **descargable** (PNG/SVG) para imprimir o compartir.

### Dónde encaja en este proyecto
- **Landing de marketing:** evolucionar el hero `InvitePreview` hacia un mockup con la invitación real y scrolleable (demo interactiva en vez de la escena decorativa actual).
- **Dashboard del evento** (`/dashboard/events/[id]`): una sección **"Compartir invitación"** con el preview en mockup + el QR descargable. Encaja con la nota del plan *"QR del evento"* (PLAN.md, Fase 8/13) y con el flujo de compartir enlace público que ya existe.

### Aprovecha lo que ya hay
- Componente **`InvitePreview`** ([components/marketing/invite-preview.tsx](../components/marketing/invite-preview.tsx)) — ya monta una escena de teléfono en el hero.
- Librería **`qrcode`** — ya se usa para los pases de check-in (Fase 13), genera SVG server-side.
- Ruta pública **`/e/[slug]`** — destino natural del QR.

### Preguntas / decisiones abiertas
- ¿El QR apunta a la landing pública del evento (`/e/[slug]`) o a una vista "solo invitación" sin el resto de la página?
- ¿El preview usa un `iframe` de la ruta real, o re-renderiza el componente de invitación? (iframe = fiel pero más pesado; re-render = liviano pero hay que mantener paridad).
- ¿Scroll interno real (overflow dentro del marco) o navegación por secciones con snap?
- ¿El QR se genera server-side y se ofrece para **descargar** (para imprimir en físico)?
- ¿Este preview también sirve como paso final del wizard de creación de evento ("así se verá tu invitación")?
