# AGENTS.md — Ajal de Raíz

Guía técnica y operativa para agentes trabajando en **Ajal de Raíz** (e-commerce de vivero y jardinería). Toda decisión de código debe respetar el stack real del repositorio.

## 1. Stack y Entorno

- **Framework:** Next.js `15.5.x` (App Router) + React `19` + TypeScript (`strict: true`).
- **Gestor de paquetes y runtime:** **pnpm `11.x`** y **Node.js `>=22`** (fijados en `package.json`).
- **UI y Estilos:** Tailwind CSS v3 (`darkMode: ['class']`), shadcn/ui (`src/components/ui/` sobre Radix UI), `lucide-react`, `next-themes`, `cn()` en `src/lib/utils.ts`.
- **Base de datos:** Driver nativo `mongodb` v6 (sin Mongoose), singleton en `src/lib/mongodb.ts`.
- **Autenticación:** NextAuth.js v5 beta (`src/auth.ts`, `CredentialsProvider` + `bcryptjs`, JWT).
- **Integraciones:** Cloudinary (firmado en servidor vía `/api/sign-cloudinary-params`), MercadoPago (`src/lib/mercadopago-service.ts` + `/api/webhooks/mercadopago`), Maileroo (`src/lib/email-service.ts`), Google reCAPTCHA, Vercel Analytics.
- **Formularios y Fechas:** `react-hook-form` + `zod` + `date-fns`.

### Reglas de Tooling (pnpm 11)

- Usar exclusivamente `pnpm` (`pnpm install`, `pnpm add`, `pnpm run ...`). Prohibido generar `package-lock.json` o `yarn.lock`.
- En pnpm 11, `overrides`, `patchedDependencies` y `allowBuilds` se definen únicamente en `pnpm-workspace.yaml` (pnpm 11 ignora configuración en `package.json`).
- Mantener `allowBuilds` bajo principio de mínimo privilegio (habilitar solo paquetes con binarios nativos necesarios como `esbuild`, `sharp`, `unrs-resolver`).
- Comandos principales: `pnpm run dev` (puerto `9002`), `pnpm run typecheck`, `pnpm run build`, `pnpm run lint`, `pnpm run seed`.
- Prohibido reactivar `typescript.ignoreBuildErrors: true` en `next.config.ts`.

## 2. Arquitectura y Código Limpio (KISS / DRY / SRP)

- **Regla de Tres para DRY:** Primera vez se escribe, segunda se duplica (KISS), tercera se abstrae. Evitar abstracciones prematuras: si un componente o helper acumula demasiados props condicionales para casos de borde, dividirlo.
- **Server vs. Client Components:**
  - Server Components por defecto.
  - Agregar `'use client'` únicamente en componentes hoja interactivos o providers (`src/contexts/`).
  - Separar lógica compleja de estado/efectos en hooks (`src/hooks/`) o servicios de servidor (`src/lib/*-service.ts`).
- **APIs Asíncronas de Next.js 15 (Obligatorio):**
  - `params`, `searchParams`, `cookies()` y `headers()` son Promises y **siempre** deben resolverse con `await`.
  - Tipar props de páginas, layouts y `generateMetadata` como `Promise<{ ... }>`.
- **Fechas:** Reutilizar `date-fns` y los formateadores de `src/lib/utils.ts` (`formatDate`). No agregar `dayjs` ni `moment`.

## 3. Capa de Datos y Persistencia (MongoDB)

- **Aislamiento:** Prohibido consultar MongoDB directamente desde componentes UI.
  - Lecturas: `src/lib/*-service.ts` (`product-service.ts`, `order-service.ts`, `user-service.ts`, `service-service.ts`, `slide-service.ts`).
  - Mutaciones: Server Actions en `src/lib/actions.ts` (o módulos dedicados por dominio al refactorizar).
  - Errores críticos de servidor: registrar vía `src/lib/log-service.ts`.
- **Conexión Singleton:** Importar siempre `clientPromise` desde `src/lib/mongodb.ts` (o `getDb()`). Nunca instanciar `new MongoClient()` ad-hoc.
- **Tipado Estricto de Colecciones:** Usar genéricos `db.collection<T>('nombre')` para que `Filter<T>` y las proyecciones validen en compilación.
- **Serialización Server → Client:**
  - Convertir siempre `ObjectId` (`_id.toString()`) y `Date` a `string` antes de pasar datos a Client Components.
  - Nunca exponer `password`, `passwordResetToken` ni `passwordResetExpires` en respuestas o props al cliente.

## 4. Autenticación y Seguridad (NextAuth.js v5)

- **Sesión en Servidor:** Usar siempre `const session = await auth()` importado desde `@/auth` en Server Components, Route Handlers y Server Actions (no `getServerSession`, que corresponde a v4).
- **Autorización Obligatoria en Servidor:**
  - Proteger rutas `/admin` y toda Server Action o Route Handler administrativo/sensible validando `session?.user` y `session.user.isAdmin` en el servidor. Nunca depender solo de ocultar elementos en el cliente.
  - Verificar propiedad del recurso (`order.userId === session.user.id`) en acciones de usuario (cancelar pedido, subir comprobante, editar perfil).
- **Minimización del Token JWT:** Mantener en `token`/`session.user` únicamente `id`, `email`, `name`, `image` e `isAdmin`.
- **Secretos y Endpoints:** Nunca exponer claves privadas en variables `NEXT_PUBLIC_*`. Cualquier carga firmada a Cloudinary debe pasar por `/api/sign-cloudinary-params` validando sesión cuando corresponda.

## 5. UI/UX, Responsividad y Temas (Tailwind + shadcn/ui)

- **Mobile-First:** Definir estilos base para móvil y escalar con `sm:`, `md:`, `lg:`, `xl:`. Componer clases condicionales con `cn()` (`@/lib/utils`).
- **Componentes y Accesibilidad:** Priorizar primitivos de `src/components/ui/` (Radix/shadcn) e íconos de `lucide-react`. Mantener áreas táctiles móviles >= 44×44px en controles interactivos y adaptar tablas densas a tarjetas o scroll controlado en móvil.
- **Dual Theme (Light & Dark):**
  - Usar exclusivamente tokens semánticos CSS/Tailwind definidos en `src/app/globals.css` y `tailwind.config.ts` (`bg-background`, `text-foreground`, `bg-card`, `text-muted-foreground`, `bg-primary`, `border-border`, `destructive`).
  - Prohibido hardcodear colores hexadecimales sin soporte explícito para `.dark`.
- **Imágenes:**
  - Usar `<Image>` de `next/image` con `sizes` y `fill` o `width`/`height` explícitos. Prohibido usar `<img>` nativo salvo casos técnicos justificados.
  - Respetar los dominios permitidos en `next.config.ts` (`res.cloudinary.com`, `placehold.co`) y convertir miniaturas de video (`.mp4`/`.webm`) a `.jpg` cuando aplique en Cloudinary.

## 6. Internacionalización (`es`, `en`, `pt`)

- **Fuente única de traducciones:** `src/lib/translations.ts` (idiomas soportados: `es`, `en`, `pt`).
- **Consumo:**
  - Client Components: `const { t, language } = useLanguage()` desde `@/hooks/use-language`.
  - Server Components: `const lang = await getLanguage()` desde `@/lib/utils-server` (lee cookie `language`).
- **Cero texto hardcodeado en código nuevo:** Toda etiqueta, mensaje o toast visible para el usuario debe agregarse simultáneamente en los **3 idiomas** (`es`, `en`, `pt`) en `src/lib/translations.ts`.
- **Formateo local:** Usar `formatPrice` y `formatDate` de `@/lib/utils` pasando `language`.

## 7. Verificación Obligatoria

Antes de dar por terminada cualquier tarea que modifique código o configuración:

1. Ejecutar `pnpm run typecheck` y confirmar **0 errores**.
2. Ejecutar `pnpm run build` cuando se modifiquen rutas, layouts, Server Actions, dependencias o archivos de configuración.
