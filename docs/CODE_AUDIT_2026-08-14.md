# Auditoría de código — 2026-08-14

## Alcance

Next.js/Vercel, límites server/client, configuración de entorno, Supabase SSR y RLS, rutas de autenticación, Stripe, dependencias y manejo de errores.

## Hallazgos corregidos

### 1. Proxy global dependiente de Supabase — crítico

El matcher ejecutaba Supabase para todas las páginas, incluido el landing. Sin variables de Supabase, cada request fallaba antes del render. El proxy ahora se limita a rutas autenticadas y páginas de acceso.

### 2. Configuración de entorno acoplada — alta

El cliente Supabase de usuario validaba indirectamente secretos administrativos y proveedores opcionales. Los clientes públicos, de usuario y administrativos ahora validan únicamente sus propias dependencias y producen errores explícitos.

### 3. Dependencias de producción vulnerables — alta

Next.js 16.2.10 y dependencias transitivas tenían avisos conocidos. El stack se actualizó y fijó a versiones compatibles. `npm audit --omit=dev` y `npm audit` terminan con cero vulnerabilidades conocidas.

### 4. Redirect de login inconsistente — media

El callback rechazaba URLs externas, pero el login por contraseña solo comprobaba que el valor comenzara con `/`. Ambos flujos usan ahora una validación same-origin común.

### 5. Diagnóstico de producción insuficiente — media

Se añadió `/api/health`, errores de aplicación controlados, headers defensivos y documentación de deployment.

## Controles verificados

- Secretos locales no están rastreados por Git; solo `.env.example` está versionado.
- Las tablas de datos tienen RLS habilitado en las migraciones.
- Las acciones de dashboard usan el cliente del usuario y RLS para autorización.
- Las rutas administrativas validan sesión/membresía antes de usar service role.
- El webhook de Stripe valida la firma antes de procesar el evento.
- Los tokens de invitados se almacenan como SHA-256 y se comparan en tiempo constante.
- El callback de autenticación restringe redirects al mismo origen.

## Riesgos restantes

1. Los endpoints públicos de RSVP, check-in y uploads no tienen rate limiting distribuido. Antes de tráfico abierto debe añadirse un proveedor compartido compatible con funciones serverless.
2. La aceptación de invitaciones de equipo modifica estado desde una navegación GET. Debe migrarse a una acción POST para evitar activación por prefetchers.
3. No existe una suite automatizada de integración/E2E. Los flujos de auth, RLS, pagos y RSVP deben cubrirse antes de habilitar pagos reales.
4. Stripe, Resend y Senzai son opcionales en el código; cada función debe habilitarse únicamente después de configurar y probar sus secretos/webhooks.

Estos riesgos no impiden servir el landing, pero sí condicionan el lanzamiento completo de funciones autenticadas y pagos.
