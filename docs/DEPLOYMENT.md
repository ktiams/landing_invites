# Deployment en Vercel

## Stack soportado

- Node.js 24.x (runtime fijado en `package.json`)
- Next.js 16.3.1 con App Router y `proxy.ts`
- React 19.2.8
- Supabase mediante `@supabase/ssr` 0.12.4
- Tailwind CSS 4.3.3

El repositorio fija estas versiones en `package.json` y `package-lock.json`. Vercel debe usar Node.js 24.x, `npm ci` y el preset de Next.js.

## Variables requeridas

Configurar en **Vercel → Project Settings → Environment Variables** para Production y Preview:

| Variable | Requerida | Uso |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Sí | URL pública del proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sí | Autenticación y consultas sujetas a RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | Sí | Operaciones administrativas exclusivamente en servidor |
| `NEXT_PUBLIC_APP_URL` | No en Vercel | URL canónica; Vercel provee un fallback automático |
| `STRIPE_SECRET_KEY` | Para pagos | Creación de sesiones de checkout |
| `STRIPE_WEBHOOK_SECRET` | Para pagos | Validación criptográfica de webhooks |
| `RESEND_API_KEY` | Para email | Envío de correos |
| `RESEND_FROM_EMAIL` | Para email | Remitente verificado |
| `CRON_SECRET` | Para cron | Protege el endpoint de drenaje Senzai |

No guardar secretos en variables cuyo nombre comience con `NEXT_PUBLIC_`.

## Supabase

Aplicar, en orden, las migraciones de `supabase/migrations`. Las tablas tienen RLS habilitado; la service-role key solo se utiliza en módulos de servidor.

## Verificación

1. Ejecutar `npm ci`.
2. Ejecutar `npm run lint`, `npm run typecheck` y `npm run build`.
3. Comprobar `/api/health` en el deployment.
4. Esperar `200` y `status: "ok"`. Un `503` identifica qué configuración de Supabase falta sin revelar secretos.
5. Probar `/`, `/login`, `/dashboard` y un evento público `/e/{slug}`.

El landing `/` no depende de Supabase y debe continuar disponible aunque los servicios autenticados estén degradados.
