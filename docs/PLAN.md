# Plan completo de trabajo — Senzai Digital Invitations Spoke

> Documento maestro de ejecución. Marcar cada fase al completarla.
> Última actualización: 2026-07-10

## Estado actual (base ya construida)

- [x] Next.js + TypeScript estricto.
- [x] Estilo visual inicial basado en el moodboard.
- [x] Esquema inicial de Supabase (`supabase/migrations/`).
- [x] RLS y bucket privado para fotos.
- [x] Tablas de hosts, eventos, invitados, RSVP, acompañantes, costos, jobs, pagos y outbox.
- [x] Stripe Checkout y webhook de pago.
- [x] Endpoint RSVP (3 modos: abierto, lista precargada, token).
- [x] Subida firmada y moderación de fotos.
- [x] Drainer de eventos hacia Senzai (dark mode hasta tener credenciales).
- [x] Build, TypeScript y ESLint funcionando.
- [x] Auditoría npm sin vulnerabilidades conocidas.

---

## Fase 1 — Configuración e infraestructura

### 1.1 Supabase
- [ ] Crear proyectos de Supabase para desarrollo y producción.
- [ ] Aplicar las migraciones existentes.
- [ ] Generar tipos TypeScript desde el esquema.
- [ ] Configurar Auth: email/contraseña, magic link, Google OAuth.
- [ ] Configurar URLs de redirección locales y de producción.
- [ ] Crear el primer `platform_admin`.
- [ ] Configurar límites de Storage.
- [ ] Probar RLS con usuarios reales.
- [ ] Configurar backups y Point-in-Time Recovery según el plan contratado.

### 1.2 Variables de entorno
- [ ] `.env.local` para desarrollo.
- [ ] Variables Preview y Production en Vercel.
- [ ] Credenciales separadas para Supabase, Stripe, Resend, Google y Meta.
- [ ] `CRON_SECRET`.
- [ ] Credenciales del hub Senzai cuando estén disponibles.
- [ ] Verificar que ningún secreto use prefijo `NEXT_PUBLIC_`.

### 1.3 Ambientes
- [ ] Desarrollo local / Preview por deployment / Producción, con datos y credenciales separados.
- [ ] Definir dominio y subdominios.
- [ ] Configurar DNS, SSL y dominio de emails.

**Criterio de aceptación:** la aplicación se conecta a Supabase localmente y en Preview, ejecuta migraciones y autentica un usuario de prueba.

---

## Fase 2 — Sistema de diseño y navegación

### 2.1 Identidad pendiente
- [ ] Nombre comercial. — **DECISIÓN PENDIENTE**
- [ ] Confirmar slogan. — **DECISIÓN PENDIENTE**
- [ ] Logo. — **DECISIÓN PENDIENTE**
- [ ] Favicon.
- [ ] Dominio. — **DECISIÓN PENDIENTE**
- [ ] Precios Simple y Luxe. — **DECISIÓN PENDIENTE**
- [ ] Regla de precio para upgrade. — **DECISIÓN PENDIENTE**
- [ ] Textos legales finales. — **DECISIÓN PENDIENTE**

### 2.2 Design system (desde el moodboard)
- [x] Colores, tipografías, espaciado (Tailwind v4 `@theme` en globals.css).
- [x] Botones (7 variantes emboss 3D), inputs, cards, badges. Pendientes: tablas, diálogos, toasts, skeletons.
- [x] Estados vacíos (dashboard) y notices de error (auth). Ampliar según fases.
- [x] Navegación móvil (menú hamburguesa en header).

### 2.3 Estructura global
- [x] Header comercial y footer.
- [x] Topbar del dashboard con cuenta y signout. Pendiente: sidebar administrativa.
- [x] Selector de idioma es/en (cookie). Pendientes: selector de evento, menú de cuenta completo.

**Criterio de aceptación:** landing, auth, dashboard y admin comparten componentes consistentes y son completamente responsivos.

---

## Fase 3 — Autenticación y onboarding

### 3.1 Rutas
- [x] `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/callback`, `/onboarding`

### 3.2 Funcionalidad
- [x] Registro con email y contraseña + verificación de email.
- [x] Magic link y Google OAuth (código listo; Google requiere activar provider en Supabase).
- [x] Recuperación de contraseña, cierre de sesión, refresh seguro de sesión (proxy).
- [x] Creación automática de `profile`, `host` y membresía `owner` (idempotente, bajo RLS).
- [ ] Manejo de cuentas suspendidas y redirección según rol.

### 3.3 Middleware de autorización
- [x] Proteger `/dashboard/**` y `/admin/**` (+ `/onboarding`) vía `proxy.ts`.
- [x] Impedir acceso cruzado entre hosts (RLS en cada query).
- [ ] Impedir que colaboradores entren a facturación o eliminación.
- [x] Evitar loops de autenticación (usuarios logueados rebotan fuera de /login y /signup).

**Criterio de aceptación:** un usuario nuevo se registra, completa su perfil y entra a un dashboard vacío; sin sesión no hay acceso a rutas privadas.

---

## Fase 4 — Sitio comercial

- [x] Rutas `/` y `/contact` (packages/how-it-works viven como secciones de la landing; legales pendientes de textos).
- [x] Landing completa basada en el moodboard.
- [x] Comparación Simple/Luxe + FAQs.
- [x] Casos de uso: cumpleaños, bodas, graduaciones, eventos corporativos.
- [x] CTAs hacia registro y compra.
- [x] SEO metadata + Open Graph + JSON-LD (sitemap y robots pendientes).
- [x] Captura de adquisición al entrar (first/last-touch: UTM, gclid, fbclid → cookie 90 días).
- [ ] Consentimiento de cookies (Fase 15).

**Criterio de aceptación:** un visitante comprende el producto, compara paquetes y llega a registro o checkout desde móvil y escritorio.

---

## Fase 5 — Hosts y colaboradores

- [x] Perfil del host, nombre del negocio (solo owner) y preferencia de idioma en `/dashboard/settings`.
- [x] Invitar hasta 2 colaboradores (enlace con token hasheado, expira 7 días, límite owner+trigger BD); aceptar con verificación de email; revocar. **Requiere aplicar migración 0003_host_invitations.sql.**
- [x] Restricciones: revocación/invitación owner-only por RLS; UI de facturación/eliminación aún no existe (aplicar el check de rol al construirlas en Fases 7/15).
- [x] Auditoría: `team.invitation_created/revoked/accepted`, `team.collaborator_removed`.
- [x] Rutas: `/dashboard/settings`, `/dashboard/team`, `/dashboard/team/invitations/[token]` + nav del dashboard.

**Criterio de aceptación:** el host invita exactamente dos colaboradores que operan eventos sin acceder a áreas restringidas.

---

## Fase 6 — Creación y gestión de eventos

### 6.1 Wizard de creación
- [x] Pasos: tipo → nombre → fecha/hora/timezone → ubicación → idioma → método RSVP → paquete (crea borrador; verificado end-to-end).
- [ ] Pasos pendientes: diseño (Fase 8), pago (Fase 7), publicación (Fase 7/8).

### 6.2 Edición
- [ ] Fecha/timezone, ubicación, contenido, lista de invitados, configuración RSVP, diseño, estado de publicación.
- [ ] Cambio de slug controlado.
- [ ] Upgrade Simple → Luxe.
- [ ] Cancelación mediante soporte o administrador.

- [x] Rutas: `/dashboard/events`, `/dashboard/events/new`, `/dashboard/events/[eventId]`. Pendientes: `.../design`, `.../settings`.

**Criterio de aceptación:** el host crea, paga, configura y publica un evento sin intervención administrativa.

---

## Fase 7 — Stripe Connect y facturación

### 7.1 Configuración
- [ ] Cuenta Stripe Connect de la plataforma.
- [ ] Productos/precios (Simple y Luxe) desde Stripe o Supabase.
- [ ] Apple Pay y Google Pay si aplican.
- [ ] Portal o historial de pagos.

### 7.2 Webhooks adicionales
- [ ] `checkout.session.completed`, `checkout.session.expired`, `payment_intent.payment_failed`, `charge.refunded`, `refund.updated`, disputas.

### 7.3 Reembolsos
- [ ] Solicitud desde administración con confirmación manual; total o parcial.
- [ ] Registro financiero append-only + email al host + evento `payment.refunded`.
- [ ] Reconciliación Stripe–Supabase.

### 7.4 Upgrades
- [ ] Simple → Luxe: diferencia de precio, momento de habilitación, comportamiento ante fallo de pago, sin downgrade automático.

**Criterio de aceptación:** un pago real de prueba se refleja exactamente una vez, activa el paquete correcto y se reconcilia con Stripe.

---

## Fase 8 — Landing pública por evento

- [x] Ruta `/e/[slug]` (acceso público vía service role con proyección de campos segura, sin PII de invitados).
- [x] Detalles, fecha localizada por timezone, ubicación con link a Google Maps, dress code/agenda/notas desde `event_content`, botón "añadir a calendario".
- [x] CTA RSVP → `/e/[slug]/rsvp` funcional.
- [x] Estados: borrador invisible al público (con vista previa para miembros del host), publicado, cancelado, finalizado.
- [x] Open Graph por evento + noindex (privacidad). Pendientes: imagen OG, QR del evento (Fase 13), diseño personalizado por plantilla.

**Criterio de aceptación:** solo eventos publicados son visibles y nunca se expone información privada de invitados.

---

## Fase 9 — Invitados y RSVP

### 9.1 Gestión de invitados
- [x] Alta manual, importación CSV (upsert por email, filas inválidas omitidas), eliminación con confirmación, exportación CSV con estado RSVP. Pendiente: edición inline.
- [x] Cupo individual de acompañantes y generación de enlaces token (hash-only, se muestran una vez). Pendiente: invitación por email (Fase 12).

### 9.2 Tres modos RSVP
- [x] Registro abierto / validación contra lista / token único (API + formulario público verificados; sin token → 401).

### 9.3 Formulario
- [x] Nombre, email, teléfono, asistencia, acompañantes dinámicos, restricciones alimentarias, mensaje al host (verificado end-to-end con persistencia en BD).

### 9.4 Seguridad
- [ ] Rate limiting, captcha/Turnstile si aparece abuso, token hasheado, validación server-side, prevención de duplicados, auditoría.

- [x] Rutas: `/e/[slug]/rsvp`, `/dashboard/events/[eventId]/guests`, `/dashboard/events/[eventId]/rsvps` (+tabs de navegación del evento)

**Criterio de aceptación:** los tres modos funcionan, se respetan los cupos y el dashboard refleja las respuestas en tiempo real.

---

## Fase 10 — Dashboard del evento

- [x] Métricas: convocados, confirmados, rechazados, pendientes, asistencia esperada, response rate, recordatorios, fotos pendientes/aprobadas (solo Luxe), asistencia real, costo total, costo por confirmado, costo por asistente real (`lib/event-metrics.ts`, verificadas contra BD).
- [x] Estados vacíos, acciones rápidas, enlace público con copiar. Pendientes: filtros, búsqueda, alertas, actividad reciente.

**Criterio de aceptación:** las métricas coinciden con consultas directas a Supabase. ✓ verificado

---

## Fase 11 — Costos

- [x] Partidas con 8 categorías; alta y eliminación con confirmación; historial en `audit_logs` (cost.created/cost.deleted). Pendientes: edición inline, exportación.
- [x] Total del evento, costo por confirmado (÷ asistencia esperada) y costo por asistente real (÷ check-ins), con división por cero → "—". Verificado: $500.50 / $250.25 / $500.50.
- [x] Ruta `/dashboard/events/[eventId]/costs` con gating Luxe (Simple ve upsell; `features.cost_metrics`).

**Criterio de aceptación:** los dos costos por persona se muestran por separado y cambian correctamente con RSVP y check-ins. ✓ verificado

---

## Fase 12 — Emails y reminders

### 12.1 Resend
- [ ] Dominio verificado, SPF, DKIM, DMARC, webhook firmado, registro de entregas/rebotes/quejas.

### 12.2 Plantillas bilingües
- [ ] Invitación inicial, RSVP confirmado/rechazado, 30d/7d/24h/2h antes, evento modificado, evento cancelado, apertura photo dump, aviso de eliminación de fotos, aviso de eliminación de datos, reembolso.

### 12.3 Jobs
- [ ] Jobs según timezone; reprogramar al cambiar fecha; cancelar al cancelar evento.
- [ ] Reintentos con backoff, dead-letter, retry manual desde admin.
- [ ] Idempotencia por destinatario+evento+plantilla.
- [ ] n8n limitado a comunicaciones y triggers < 24 horas.

- [ ] Rutas: `/dashboard/events/[eventId]/reminders`, `/admin/email`, `/admin/jobs`, `/api/jobs/dispatch`, `/api/webhooks/resend`

**Criterio de aceptación:** mover la fecha cancela y regenera todos los recordatorios pendientes sin duplicados.

---

## Fase 13 — Check-in QR

- [x] QR individual por invitado (pase `/e/[slug]/check-in/[token]` con SVG server-side; acompañantes se registran manualmente bajo su invitado).
- [x] Escáner desde móvil (BarcodeDetector nativo con degradación a búsqueda manual) con confirmación visual.
- [x] Doble check-in imposible (constraint único → 409 con hora original); corrección manual; reversión auditada (`checkin.reverted`).
- [x] Búsqueda manual por nombre (invitados y acompañantes).
- [ ] Modo offline/conectividad inestable robusto (cola local pendiente).
- [x] Rutas: `/dashboard/events/[eventId]/check-in`, `/e/[slug]/check-in/[token]`, `/api/events/[eventId]/check-in`

**Criterio de aceptación:** escanear dos veces el mismo QR no duplica asistencia; un operador puede corregir errores. ✓ verificado (409 already_checked_in + undo)

---

## Fase 14 — Photo dump Luxe

### 14.1 Invitados
- [ ] Token + aceptación de términos + subida directa firmada.
- [ ] JPG, PNG, HEIC, WebP; máx. 20 MB; límite configurable por invitado.
- [ ] Progreso, manejo de errores, galería solo de fotos aprobadas.

### 14.2 Host
- [ ] Cola de moderación: aprobar, rechazar, eliminar, selección múltiple.
- [ ] Descarga individual y ZIP; ver reportes.

### 14.3 Seguridad y privacidad
- [ ] Bucket privado, URLs firmadas cortas, validar existencia real del objeto post-subida.
- [ ] Limpieza de uploads incompletos, EXIF si se decide, reporte y retirada, auditoría.
- [ ] Eliminación automática a los 90 días.

- [ ] Rutas: `/e/[slug]/photos`, `/e/[slug]/photos/upload`, `/dashboard/events/[eventId]/photos`

**Criterio de aceptación:** un invitado de otro evento no puede descubrir, subir ni ver fotos fuera de su evento.

---

## Fase 15 — Consentimiento, privacidad y eliminación

### Consentimiento
- [ ] Banner granular: esenciales / analítica / publicidad.
- [ ] Google Consent Mode v2; Global Privacy Control; centro de preferencias; historial de consentimiento.

### Eliminación
- [ ] Retención de fotos: 90 días. Retención de evento/RSVP/invitados: 90 días.
- [ ] Borrado lógico inmediato al solicitarlo + notificación de 15 días + ventana de recuperación + eliminación física.
- [ ] Excepciones legales para pagos y auditoría; jobs idempotentes; registro sin PII innecesaria.

**Criterio de aceptación:** un evento eliminado desaparece inmediatamente de las superficies del usuario y se purga al vencer la ventana.

---

## Fase 16 — Tracking y publicidad

### Atribución
- [ ] First-touch, last-touch, UTM, GCLID, GBRAID/WBRAID, FBCLID, `_fbc`, `_fbp`, referrer, landing path, snapshot al crear la orden.

### Google
- [ ] GA4, GTM, Consent Mode v2, Google Ads↔GA4, conversiones importadas, auto-tagging, Purchase con valor real.

### Meta
- [ ] Pixel + CAPI (browser + server, mismo `event_id`), PII normalizada y hasheada, deduplicación, dominio verificado, Test Events.

### Conversiones
- [ ] `PageView` browser; `InitiateCheckout` al crear checkout válido; `Purchase` autoritativo desde webhook.
- [ ] RSVP, clicks y fotos NUNCA son conversiones norte.

**Criterio de aceptación:** una compra real aparece una sola vez en Meta, GA4 y la base de datos, con importe y atribución correctos.

---

## Fase 17 — Administración de plataforma

- [ ] Rutas: `/admin`, `/admin/hosts`, `/admin/events`, `/admin/packages`, `/admin/payments`, `/admin/refunds`, `/admin/jobs`, `/admin/email`, `/admin/audit`, `/admin/system-health`
- [ ] Gestionar hosts, suspender cuentas, consultar eventos, configurar precios, procesar reembolsos, reintentar jobs, consultar errores, revisar auditoría.
- [ ] Estado de Supabase, Stripe, Resend y Senzai.
- [ ] Acciones destructivas con confirmación reforzada.

**Criterio de aceptación:** un host nunca puede entrar al panel administrativo, ni manipulando URL o llamadas API.

---

## Fase 18 — Integración con Senzai

### Outbox
- [ ] `payment.succeeded` y `payment.refunded` con idempotencia, atribución en write-time, reintentos, dead-letter, replay manual y observabilidad.

### Agregados internos (definir con el hub antes de emitir)
- [ ] RSVP procesados, recordatorios enviados, tareas automatizadas, fotos recolectadas, ahorro estimado de tiempo.

### Credenciales pendientes
- [ ] `tenant_id`, ingest URL, connection key, connection secret. — **PENDIENTE DEL HUB**

**Criterio de aceptación:** una compra llega al hub una sola vez; una caída del hub no afecta el pago ni pierde el evento.

---

## Fase 19 — Observabilidad y seguridad

### Seguridad
- [ ] Rate limiting, validación Zod, headers de seguridad, CSP compatible con Stripe/Google/Meta.
- [ ] CSRF donde corresponda, verificación de webhooks, prevención de enumeración de invitados.
- [ ] Rotación de secretos, service role solo en servidor, logs sin PII sensible, escaneo de dependencias.

### Observabilidad
- [ ] Error tracking, logs estructurados, identificadores de correlación.
- [ ] Alertas de jobs fallidos y pagos sin reconciliar; métricas de webhooks; estado del drainer Senzai.

**Criterio de aceptación:** los fallos operativos se diagnostican desde el panel o los logs.

---

## Fase 20 — Pruebas

- [ ] **Unitarias:** costos, timezones, idempotencia, normalización de atribución, hashing, validaciones RSVP, límites de acompañantes.
- [ ] **Integración:** RLS entre dos hosts, Stripe webhook, Resend webhook, jobs, Storage, Senzai drainer, eliminación física.
- [ ] **E2E:** registro/login, crear evento, comprar, publicar, RSVP, recordatorios, check-in, fotos, reembolso, eliminación.
- [ ] **Accesibilidad:** teclado, focus visible, contraste, labels, screen reader, reduced motion.

**Criterio de aceptación:** todos los flujos críticos pasan en CI + una compra real de bajo valor validada manualmente.

---

## Fase 21 — Rendimiento y SEO

- [ ] Optimización de imágenes, lazy loading, Core Web Vitals.
- [ ] Caché de landings públicas con invalidación al publicar cambios.
- [ ] Índices SQL, análisis de queries lentas, paginación.
- [ ] Sitemap comercial; eventos privados fuera del índice; Open Graph por evento.
- [ ] Objetivos: LCP < 2.5 s, CLS < 0.1, INP < 200 ms, sin datos privados en cachés públicas.

---

## Fase 22 — CI/CD y go-live

### CI
- [ ] Typecheck, ESLint, tests, build, auditoría, validación de migraciones, preview deployment.

### Go-live
- [ ] Dominio, DNS, SSL, variables Vercel, Supabase Production.
- [ ] Webhooks Stripe/Resend, OAuth callbacks, dominio Resend, GA4/GTM, Meta domain verification.
- [ ] Cron/jobs, backup.
- [ ] Pruebas: compra, email, RSVP, fotos, Senzai.
- [ ] Runbook de incidentes.

---

## Orden recomendado de ejecución

1. Supabase real y variables de entorno.
2. Auth y onboarding.
3. Layout y dashboard básico.
4. Creación y publicación de eventos.
5. Paquetes, precios y Stripe.
6. Invitados y RSVP.
7. Dashboard y costos.
8. Resend y jobs.
9. Check-in QR.
10. Photo dump completo.
11. Administración.
12. Consentimiento y tracking.
13. Integración final con Senzai.
14. Retención y eliminación.
15. Seguridad, pruebas y observabilidad.
16. Go-live.

## Decisiones pendientes (bloquean producción, no desarrollo)

- Nombre de marca, dominio, slogan, logo final.
- Precio Simple, precio Luxe, regla de upgrade.
- Tarifa horaria para Time Saved.
- Límite de fotos por invitado.
- Textos legales + revisión legal (privacidad, fotos, cookies, reembolsos).
- Credenciales de todas las integraciones.
- Credenciales del hub Senzai.
