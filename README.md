# Vive Chip · Next.js + Tailwind + Supabase

Sitio completo de Vive Chip en un solo proyecto:

- **`/` → la landing de marketing** (hero, catálogo con botón COMPRAR a WhatsApp, cómo funciona, usos, historias, preguntas y contacto). Vive en `public/landing.html` y sus imágenes en `public/landing/`; `next.config.ts` la sirve en la ruta principal.
- **La plataforma** (perfiles médicos de emergencia vinculados a chips NFC y QR): cada chip abre `/p/<FOLIO>`, más `/login`, `/dashboard` y `/admin`.

Para cambiar textos de la landing edita `public/landing.html`. Si cambias una foto, pon el archivo nuevo en `public/landing/` y actualiza su ruta en ese HTML.

**Stack:** Next.js 15 (App Router, Server Actions) · React 19 · Tailwind CSS 3 · Supabase (PostgreSQL + Auth + Storage) · TypeScript.

## Despliegue en 4 pasos (GitHub → Vercel)

### 1. Supabase
1. Crea un proyecto en https://supabase.com.
2. *SQL Editor* → pega y ejecuta **`supabase/schema.sql`** (se puede re-ejecutar sin perder datos).
3. *Authentication → Providers → Email*: para empezar, desactiva «Confirm email» (la activación del chip es inmediata). Si lo dejas activo, el formulario avisa de que hay que confirmar el correo.
4. Copia *Project Settings → API*: **Project URL** y **anon public key**.

### 2. GitHub
Descomprime el zip en una carpeta vacía (los archivos quedan en la raíz; hay archivos ocultos como `.gitignore`) y:
```bash
git init && git add -A && git commit -m "Vive Chip"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/TU-REPO.git
git push -u origin main
```
**La raíz del repositorio debe contener directamente** `package.json`, `tailwind.config.ts` y las carpetas `app/`, `components/` y `lib/` (con `app/layout.tsx` y `app/page.tsx`). Si al descomprimir se creó una carpeta contenedora, sube el *contenido* de esa carpeta, no la carpeta. Si ya lo subiste dentro de una subcarpeta, en Vercel → *Settings → General → Root Directory* escribe el nombre de esa subcarpeta.

### 3. Vercel
*Add New → Project → importa el repo*. Vercel detecta Next.js solo (`vercel.json` ya fija `"framework": "nextjs"`; no cambies *Build Command* ni *Output Directory*). Antes de pulsar **Deploy**, en *Environment Variables* define:

| Variable | Obligatoria | Valor |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Sí | URL del proyecto (`https://xxxx.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sí | clave `anon public` |
| `NEXT_PUBLIC_DEFAULT_COUNTRY_CODE` | No (58) | código de país para teléfonos sin «+» |
| `NEXT_PUBLIC_EMERGENCY_NUMBER` | No (911) | número de emergencias de tu país |
| `ALERT_WEBHOOK_URL` | No | webhook (n8n/Make/Zapier) que recibe cada alerta |

> Las `NEXT_PUBLIC_*` se incrustan **al compilar**: si las cambias, vuelve a desplegar (*Deployments → Redeploy*).

Comprueba el despliegue en `https://TU-DOMINIO/api/health` → `{"ok":true,"supabaseConfigured":true}`.

### 4. Volver a Supabase con tu dominio
*Authentication → URL Configuration*: **Site URL** = `https://TU-DOMINIO` y en **Redirect URLs** añade `https://TU-DOMINIO/auth/callback` (confirmación de correo y recuperación de contraseña).

### Primeros pasos
1. Regístrate y hazte administrador (SQL Editor): `insert into public.admins(user_id) select id from auth.users where email = 'tu@correo.com';`
2. Entra en `/admin`, genera un lote de folios y descarga el CSV o la hoja de QR.
3. Abre `/p/<FOLIO>` desde el móvil: verás «Activa tu dispositivo».

## Desarrollo local
```bash
cp .env.example .env.local     # rellena las variables
npm install
npm run dev                    # http://localhost:3000
npm run lint && npm run typecheck && npm run build
```
Requiere Node 18.18 o superior. El GPS del navegador exige HTTPS (en `localhost` funciona).

## Estructura
```
public/landing.html       La landing (se sirve en «/»)
public/landing/           Imágenes de la landing
app/                      Rutas (App Router)
  layout.tsx · page.tsx   Diseño raíz y página de respaldo de «/» (la ruta principal la sirve la landing)
  cuenta-eliminada/       Pantalla final tras borrar la cuenta
  p/[id]/                 Vista pública: activación (chip libre) o ficha de emergencia (chip activo) + GPS/WhatsApp
  login/ forgot/ reset-password/ auth/callback/   Acceso, recuperación y confirmación de correo
  dashboard/ dashboard/[id]/   Panel del usuario: ficha, foto, 3 contactos, QR, alertas, borrar cuenta
  admin/                  Generar lotes de folios, CSV, hoja de QR, estadísticas
  api/health/             Comprobación de despliegue
components/               Componentes de interfaz
lib/                      supabase/{env,server,middleware} · validators · whatsapp · safe-redirect · types
middleware.ts             Refresca la sesión de Supabase (excluye /p/* para que cargue más rápido)
supabase/schema.sql       Tablas, funciones, RLS y Storage
tailwind.config.ts · postcss.config.mjs · next.config.ts · tsconfig.json · .eslintrc.json · vercel.json
```

## Seguridad
- Los visitantes anónimos **no leen ninguna tabla**: solo ejecutan `public_device(id)` (un registro, solo si el chip está activo) y `log_emergency_event`. Todo lo demás está protegido con RLS.
- Folios aleatorios (`ID-3F9A1C07BE`) por defecto. Los secuenciales (`ID-1001…`) permiten recorrer los números y ver fichas ajenas: úsalos solo si lo aceptas.
- Cabeceras de seguridad (HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`), páginas con datos médicos sin caché ni indexación, redirecciones solo a rutas internas, fotos validadas por contenido (JPG/PNG/WebP ≤ 2 MB).
- Al borrar una cuenta se elimina todo (ficha, contactos, fotos, alertas) y el chip queda libre.
- Recomendado al publicar: límite de peticiones a `/p/*` (Vercel Firewall o Cloudflare). No se incluye en el código porque un contador en memoria no funciona en serverless.

## Problemas frecuentes
- **404 «NOT_FOUND» en la raíz del sitio**: casi siempre es *Root Directory* mal puesto (el `package.json` no está en la raíz que Vercel ve) o *Framework Preset* en «Other». Corrige uno de los dos en *Settings → General* y redespliega.
- **500 en `/p/...` o `/dashboard`**: faltan las variables de Supabase (mira `/api/health`) → defínelas y redespliega.
- **El correo de confirmación/recuperación no vuelve a la app**: falta `https://TU-DOMINIO/auth/callback` en *Redirect URLs* de Supabase.
- **`delete_my_account()` da error de permisos**: bórrala con la clave `service_role` desde una función de servidor (`supabase.auth.admin.deleteUser`).
