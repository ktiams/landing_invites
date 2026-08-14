# Handoff — Senzai Digital Invitations Spoke

> Estado del proyecto al **2026-07-12**. Documento de traspaso para desarrollo,
> stakeholders o para retomar el trabajo en otra sesión.
> Plan maestro completo y progreso detallado: [docs/PLAN.md](./PLAN.md).

---

## 1. Resumen ejecutivo

Plataforma de **invitaciones digitales** (SaaS de pago único por evento), spoke del hub Senzai.
El recorrido completo del producto **ya funciona de punta a punta y está verificado**:

> Marketing → registro → crear evento → invitar → RSVP público → check-in con QR → métricas → costos → equipo.

**10 de 22 fases** del plan construidas, verificadas en navegador contra la base de datos real, y commiteadas en 5 commits limpios (build + typecheck + ESLint en verde en cada uno).

Lo que falta son mayormente fases que **dependen de credenciales externas** (Stripe para cobrar, Resend para emails) o de **decisiones de negocio pendientes** (nombre de marca, precios). El código no está bloqueado; espera esas piezas.

---

## 2. Stack técnico

| Capa | Tecnología |
|---|---|
| Framework | **Next.js 16.2** (App Router, Turbopack, React 19.2, `typedRoutes`) |
| Lenguaje | TypeScript estricto |
| Estilos | **Tailwind CSS v4** (config CSS-first con `@theme`) + `class-variance-authority` |
| Base de datos | **Supabase** (Postgres + RLS + Auth + Storage) |
| Auth | Supabase Auth (email/contraseña, magic link, Google-ready) vía `@supabase/ssr` |
| Validación | Zod en todos los server actions y rutas API |
| Iconos | lucide-react · **QR**: `qrcode` (SVG server-side) |
| i18n | Diccionarios tipados es/en propios (cookie `senzai_locale`, es por defecto) |
| Pagos | Stripe (base ya presente, checkout pendiente de precios) |
| Emails | Resend (base presente, plantillas pendientes) |

**Arquitectura clave:** protección de rutas con `proxy.ts` (sucesor de middleware en Next 16), que refresca la sesión y protege `/dashboard/**`, `/admin/**` y `/onboarding`.

---

## 3. Qué está construido (por fase)

| Fase | Descripción | Estado |
|---|---|---|
| **2** | Design system Tailwind v4 desde el moodboard + primitivas UI | ✅ |
| **3** | Auth completa (login, signup, magic link, Google-ready, recovery), onboarding, middleware | ✅ |
| **4** | Sitio comercial (landing, contacto) + SEO + captura de atribución | ✅ |
| **5** | Settings + equipo (invitar/revocar colaboradores, aceptación por token) | ✅ * |
| **6.1** | Wizard de creación de eventos + lista + detalle | ✅ |
| **8** | Landing pública `/e/[slug]` + RSVP público (3 modos) | ✅ |
| **9** | Gestión de invitados (alta, CSV import/export, tokens) + vista de RSVPs | ✅ |
| **10** | Dashboard del evento con 13 métricas desde datos fuente | ✅ |
| **11** | Módulo de costos (por confirmado / por asistente real) con gating Luxe | ✅ |
| **13** | Check-in QR (pase del invitado, escáner, API anti-doble, reversión) | ✅ |

\* Fase 5 requiere aplicar la migración `0003` (ver §7).

### Rutas implementadas (29)

**Público / marketing**
```
/                         Landing comercial (hero, features, casos, paquetes, FAQ)
/contact                  Página de contacto
/e/[slug]                 Invitación pública del evento
/e/[slug]/rsvp            Formulario RSVP (open / guest_list / unique_token)
/e/[slug]/check-in/[token]  Pase de entrada del invitado con QR
```

**Auth**
```
/login  /signup  /forgot-password  /reset-password
/onboarding                 Captura de nombre tras el primer registro
/auth/callback              OAuth / magic link / confirmación de email
```

**Dashboard (protegido)**
```
/dashboard                          Panel con estado vacío / lista de eventos
/dashboard/events                   Lista de eventos con badges de estado
/dashboard/events/new               Wizard de 6 pasos
/dashboard/events/[id]              Resumen con métricas + enlace público
/dashboard/events/[id]/guests       Gestión de invitados + CSV + tokens
/dashboard/events/[id]/rsvps        Confirmaciones + estadísticas
/dashboard/events/[id]/check-in     Consola de check-in (escáner + búsqueda)
/dashboard/events/[id]/costs        Costos (solo Luxe; Simple ve upsell)
/dashboard/team                     Miembros + invitaciones de colaboradores
/dashboard/team/invitations/[token] Aceptación de invitación
/dashboard/settings                 Perfil, idioma, nombre del host
```

**API**
```
POST /api/events/[id]/rsvp           RSVP público (verificado)
POST /api/events/[id]/check-in       Check-in (member-only, anti-doble)
GET  /api/events/[id]/guests/export  Export CSV (member-only)
     /api/stripe/checkout            (base) — pendiente de precios
     /api/webhooks/stripe            (base) — pago autoritativo
     /api/cron/senzai-drain          (base) — drainer del hub (dark mode)
```

---

## 4. Modelo de datos (Supabase)

22 tablas con **RLS activada en todas**, más funciones `security definer` para pagos.
Migraciones en `supabase/migrations/`:

- `0001_initial_schema.sql` — esquema completo, RLS, triggers, bucket privado ✅ aplicada
- `0002_payment_functions.sql` — `record_payment_succeeded` idempotente ✅ aplicada
- `0003_host_invitations.sql` — invitaciones de colaboradores ⚠️ **PENDIENTE de aplicar**

Paquetes seed: `simple` y `luxe` (precios en `null` intencionalmente hasta confirmarlos).

**Modelo de seguridad (verificado):**
- Toda query del dashboard corre bajo el cliente RLS del usuario → los no-miembros hacen match con 0 filas.
- Datos privilegiados (perfiles de otros, escritura de `audit_logs`) usan el service role **solo tras probar la membresía**.
- La landing pública usa una proyección de campos server-side que **nunca expone PII de invitados**.
- Tokens (invitados, pases, invitaciones) se guardan **solo como hash SHA-256**; el texto plano se muestra una vez.
- Doble check-in imposible por constraint único en BD → devuelve 409 con la hora original.

---

## 5. Design system

Derivado de `moodboard_1.png`. Todo en [app/globals.css](../app/globals.css) (`@theme`):

- **Paleta:** sage (verde marca), gold (acento/CTA), cream/parchment/sand (neutros), blush/lavender (apoyo), ink (#243126).
- **Tipografía:** Playfair Display (títulos) + Poppins (cuerpo).
- **Firma visual:** botones "embossed" 3D (`.emboss`), texturas orgánicas de fondo, emblema botánico SVG.
- **Primitivas** en `components/ui/`: Button (7 variantes), Card, Badge, Container/Section, Input/Textarea/Label.
- Accesibilidad: focus visible, `prefers-reduced-motion`, roles ARIA en formularios.

**Marca placeholder:** todo usa "Senzai Invitations" centralizado en [lib/brand.ts](../lib/brand.ts) — un solo archivo para renombrar cuando se cierre la decisión.

### 5.1 Sistema de movimiento y efectos de la landing — sesión 2026-07-11

Se portaron a la marca los efectos/funciones de un diseño de referencia (no un clon), sobre el stack propio (Next.js + Tailwind v4). Todo **sin commitear** aún (ver §9).

**Hooks reutilizables** — [lib/marketing-motion.ts](../lib/marketing-motion.ts) (client):
- `useInViewOnce(threshold)` — dispara una vez al entrar en viewport (IntersectionObserver); respeta `prefers-reduced-motion` y degrada si no hay IO.
- `useStaggeredReveal(threshold)` — devuelve `{ containerRef, getAnimStyle(i) }` para revelar hijos con delay escalonado.
- `useIsMobile(query)` — media query (breakpoint 767px); disponible para uso futuro.
- `useImageNaturalSize(src)` — carga una imagen y devuelve su tamaño natural (base de la técnica de masked cards).

**Efectos montados:**
- **Splash de entrada** — [components/marketing/splash-screen.tsx](../components/marketing/splash-screen.tsx): overlay cream a pantalla completa que cuenta 0→100 (~2 s) con barra gold, luego hace fade-out y se auto-remueve. Se reproduce en cada carga completa pero **se salta en navegación SPA** dentro de la misma sesión (flag a nivel de módulo, SSR-consistente, **sin** tocar `<html>` ni `sessionStorage` → sin mismatch de hidratación). Montado en [app/page.tsx](../app/page.tsx).
- **Reveal on-scroll** — [components/marketing/reveal.tsx](../components/marketing/reveal.tsx): wrapper `<Reveal index=… />` (fade + `translateY`, easing `cubic-bezier(.16,1,.3,1)`, stagger `index·120 ms`). Aplicado en Features, How-It-Works, el mosaico, Packages, FAQ y Final CTA.
- **Navbar animado** — [components/marketing/site-header.tsx](../components/marketing/site-header.tsx): hamburguesa que se transforma en X, panel deslizante desde la derecha (85 % / `max-w-sm`), links con entrada escalonada, backdrop con blur, bloqueo de scroll del `body`. Solo móvil (`lg:hidden`); el desktop no cambió.
- **Masked cards con aspect-ratio** — [components/marketing/celebration-mosaic.tsx](../components/marketing/celebration-mosaic.tsx): la imagen se escala en modo *cover* (preserva proporción, sin estirar) y cada tarjeta revela su ventana; usa `useImageNaturalSize` + `useInViewOnce`. Evolucionado con **11 categorías** que llevan `headline`/`subheadline`/`tone`, estilos por tono (`.tone-*` en `globals.css`, algunos fuerzan `contain`) e imágenes por categoría (`/brand/categories/*`, con fallback al moodboard). El mosaico ocupa ahora el ancla `#use-cases` (la sección UseCases anterior se retiró de la landing).

Paleta y tipografía sin cambios (sage/gold/cream, Playfair + Poppins); todo en utilidades Tailwind + tokens del design system. `typecheck` y `lint` en verde.

### 5.2 Hero rediseñado — carrusel inmersivo de invitaciones — sesión 2026-07-12

Se reemplazó la escena estática del hero (`InvitePreview`) por un **carrusel inmersivo de mini-celulares** que muestran invitaciones reales: la vitrina de la marca ("lo que vende"). Se tomó la *mecánica* de un diseño de referencia (no un clon), sobre el stack propio.

**Componente** — [components/marketing/hero.tsx](../components/marketing/hero.tsx) (reescrito como client component):
- **Takeover a pantalla completa** (`100svh`) con `margin-top: -4rem` para quedar bajo el header sticky (`h-16`) → el fondo tintado corre detrás del navbar translúcido, sin costura.
- **4 celulares** en roles centro/izquierda/derecha/atrás; el central grande muestra la invitación activa (Boda, Cumpleaños, Baby shower, Quinceañera), los laterales y el de atrás más chicos y con blur.
- **Fondo por evento con crossfade** de 700 ms (champán / sage / arena / blush) + glow radial + grano de película.
- **Texto fantasma gigante** (Playfair) por slide: `BODAS / CUMPLEAÑOS / BABY SHOWER / QUINCE`.
- **Copy de conversión conservado** desde `dict.hero` (eyebrow, título, CTA "Crear mi evento" → `/signup`, "Ver cómo funciona" → `#how-it-works`, trust). Bilingüe: se pasó `locale` al Hero desde [app/page.tsx](../app/page.tsx).
- **Controles**: flechas ‹/›, dots (tabs) para saltar a cualquier evento y nombre del evento actual. **Autoplay** cada 5.2 s, se pausa en hover/focus y respeta `prefers-reduced-motion`.
- **Marco de celular** con bisel, notch y caption ("Estás invitado · [evento] · fecha") legible solo en el celular activo.
- **Responsive**: en móvil (`isMobile` vía `matchMedia`) el copy sube al centro-arriba, los celulares se achican y bajan, y se oculta la línea de trust.

**Imágenes** — las 4 invitaciones placeholder de la raíz se copiaron a `public/brand/invitations/{boda,cumple,babyshower,quince}.png` y se sirven con `next/image` optimizado + `loading="eager"` (rotación instantánea, sin celulares en blanco).

**Decisiones con el usuario:** dirección **"takeover inmersivo"** + **"elegante on-brand"** (tonos suaves de la marca, no colores saturados tipo referencia).

**Pendientes de esta pista:**
- Las fotos actuales son **placeholders horizontales** recortadas con `object-cover`; se decidió **regenerar imágenes verticales optimizadas (1024×1792)** para la pantalla del celular (prompt de generación ya entregado al usuario). Al integrarlas, **subir el `sizes` de `next/image`** (hoy sirve ~384 px) para nitidez en retina.
- `InvitePreview` ([components/marketing/invite-preview.tsx](../components/marketing/invite-preview.tsx)) quedó **sin uso** (el hero ya no lo importa); evaluar si se retira, junto con las clases `.editorial-hero`/`.hero-*`/`.invite-phone` de `globals.css`.
- Los `placeholder_*.png` siguen **duplicados en la raíz** (se copiaron, no se movieron).

`typecheck` y `lint` en verde (el único warning de lint es preexistente en `app/dashboard/page.tsx`). Sin commitear (ver §9).

---

## 6. Cómo correr localmente

```bash
npm install
# Copiar .env.example a .env.local y rellenar las 3 variables de Supabase
#   + NEXT_PUBLIC_APP_URL y CRON_SECRET (ya generado)
npm run dev          # http://localhost:3000
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run build        # producción
```

**Variables configuradas en `.env.local`:** las 3 de Supabase, `NEXT_PUBLIC_APP_URL`, `CRON_SECRET`.

**Datos de prueba en Supabase:**
- Usuario: `prueba@senzai.test` / `Prueba-Senzai-2026!` (perfil "Katia Prueba", owner).
- Evento "Cumple de Emma" (`cumple-de-emma-prueba-f2fob`): **publicado, Luxe**, con invitados (Sofía con RSVP + acompañante Leo + check-in; Marco), 2 partidas de costos ($500.50).

---

## 7. Acciones pendientes del lado del operador

### 🔴 Bloqueantes inmediatos

1. **Aplicar migración `0003`** — Supabase → SQL Editor → pegar `supabase/migrations/0003_host_invitations.sql` → Run. Sin esto no se pueden crear invitaciones de colaboradores (el resto de `/dashboard/team` funciona).
2. **URLs de Auth** (si aún no) — Authentication → URL Configuration → Site URL `http://localhost:3000` + Redirect `http://localhost:3000/auth/callback`.

### 🟡 Para desbloquear las siguientes fases

| Fase | Necesita |
|---|---|
| **7 — Stripe / cobrar** | Llaves test (`sk_test_`, `pk_test_`, `whsec_`) + **decidir precios Simple/Luxe + regla de upgrade** |
| **12 — Emails** | Cuenta Resend + dominio verificado (SPF/DKIM/DMARC) |
| **3 — Google login** | Client ID/Secret de Google Cloud (se pegan en Supabase, no en `.env`) |
| **16 — Tracking** | GA4, GTM, Meta Pixel + CAPI |
| **18 — Senzai hub** | `tenant_id`, ingest URL, connection key/secret |

### Decisiones de negocio pendientes (bloquean producción, no desarrollo)
Nombre de marca · dominio · slogan · logo · **precio Simple** · **precio Luxe** · regla de upgrade · tarifa horaria (Time Saved) · límite de fotos por invitado · textos legales + revisión legal.

---

## 8. Roadmap sugerido (orden del plan)

1. **Fase 7 — Stripe + publicación de eventos pagados** ← enciende ingresos (necesita precios + llaves)
2. **Fase 14 — Photo dump Luxe** (moderación de fotos) ← no necesita credenciales, se puede avanzar ya
3. **Fase 12 — Emails y recordatorios** (Resend + jobs por timezone)
4. **Fase 10+ — Métricas avanzadas** (filtros, búsqueda, actividad reciente)
5. **Fase 17 — Panel de administración** de plataforma
6. **Fase 15/16 — Consentimiento, privacidad, eliminación y tracking**
7. **Fases 19-22 — Seguridad, pruebas, rendimiento, CI/CD y go-live**

> Las ideas fuera del plan maestro se acumulan en [docs/BACKLOG.md](./BACKLOG.md) (creado esta sesión). Pendiente #1: preview de la invitación en un mockup de celular scrolleable + QR para abrirla en el teléfono.

---

## 9. Notas técnicas / gotchas

- **Windows + OneDrive:** OneDrive bloquea ocasionalmente la carpeta `.next` durante `next build` (`EPERM unlink`). Solución: detener el dev server y `rm -rf .next` antes de compilar.
- **Next 16 `typedRoutes`:** los `<Link href>` a rutas dinámicas requieren cast (`as "/dashboard"`); tras crear rutas nuevas correr `npx next typegen`.
- **Preview del navegador integrado:** en esta máquina los clics nativos del panel no disparan submits de React; para pruebas se usó `javascript_tool` (`requestSubmit()`/`click()` vía JS). Además la pestaña corre como `visibilityState: hidden`, lo que **suspende `requestAnimationFrame`, `IntersectionObserver` y `ResizeObserver`** y hace que los **screenshots cuelguen** (el websocket de HMR mantiene la red ocupada). Por eso los efectos de scroll/medición (reveal, medición del mosaico) no se ven en el preview aunque el código sea correcto → verificar por DOM (`getBoundingClientRect` sí funciona oculto) o en un navegador real. Con la pestaña oculta, además, **las transiciones CSS quedan congeladas** (leer el *target* en `element.style`, no en `getComputedStyle`) y **`matchMedia` no reconoce los presets de tamaño del panel** (la ruta móvil no se activa) → esos casos se verifican en el navegador real. Nada de esto afecta a usuarios reales.
- **Buffer de consola del preview:** `read_console_messages` acumula historial entre recargas y no se limpia, así que reaparecen errores *stale* de ediciones intermedias. Para el estado real del servidor, verificar el HTML SSR (`fetch('/')`) o `typecheck`/`lint`.
- **Cambios locales sin commitear:** además del *dashboard shell* con sidebar (`components/dashboard/`, reescritura de `app/dashboard/layout.tsx`, clases `.dashboard-*`), hay una **revamp de la landing de marketing** (hero rediseñado como carrusel inmersivo de celulares §5.2, mosaico de celebraciones, navbar animado, splash y el sistema de movimiento de §5.1, más imágenes en `public/brand/categories/` y `public/brand/invitations/`, y `placeholder_*.png` sueltos/duplicados en la raíz) que **no forma parte de los 5 commits** de este handoff. `typecheck`/`lint` en verde; revisar y commitear en bloques coherentes.

---

## 10. Historial de commits

```
77500f0  Add QR check-in flow and team management with collaborator invitations
3d46fe3  Add event overview metrics dashboard and Luxe cost tracking
e44e806  Add dashboard guest management and RSVP overview
125112b  Add public event landing and guest RSVP flow
c2b439b  Add design system, bilingual i18n, marketing landing, auth flow and event wizard
a035804  Bootstrap Senzai digital invitations spoke  (base preexistente)
```

Repo: https://github.com/ktiams/senzai-digital-invitations-spoke
