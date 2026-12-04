<p align="center">
  <img src="https://res.cloudinary.com/dqh1coa3c/image/upload/v1754490326/ajal-de-raiz/logo-min_ycwot1.png" alt="Ajal de Raiz Logo" width="150">
</p>

<h1 align="center">Ajal de Raíz - Vivero & Jardinería E-commerce</h1>

<p align="center">
  <strong>Un toque verde para la vida moderna.</strong>
</p>

## Descripción

**Ajal de Raíz** es una aplicación web full-stack de e-commerce construida con Next.js 15 (App Router), React 19 y TypeScript para un vivero ubicado en Bernal (Quilmes, Buenos Aires). Permite explorar un catálogo de plantas y suministros de jardinería, cotizar envíos por zonas y peso real, elegir retiro sin cargo en Bernal y comprar con Efectivo, Transferencia Bancaria o MercadoPago.

La interfaz es mobile-first, multi-idioma (Español, Inglés y Portugués) y cuenta con temas claro y oscuro sincronizados con tokens semánticos.

## Funcionalidades Clave

### Para Usuarios
- **Catálogo de Productos con Carga Infinita**: Navegación fluida con búsqueda por texto, filtrado por categoría y ordenamiento sincronizado en la URL.
- **Detalle de Producto Enriquecido**: Galería de imágenes/videos y sección de **"Cuidados Esenciales"** con viñetas visuales.
- **Sistema de Envíos y Zonas Dinámicas**:
  - Visualización en vivo en Home y Footer de zonas, tarifas, umbrales de envío gratis y **Retiro en punto de encuentro en Bernal ($0)**.
  - Verificador rápido de código postal (soporta formato numérico y CPA argentino como `1876`, `B1876`, `C1425ABC`).
- **Carrito y Checkout con Recálculo Seguro en Servidor**:
  - Selección de modalidad: **Envío a domicilio** o **Retiro en punto de encuentro (Bernal)**.
  - Cotización reactiva en servidor según zona, peso total real, límites de caja y bonificación de envío gratis.
  - Derivación directa a WhatsApp con detalle prellenado si el pedido supera el peso o dimensiones máximas de la zona.
  - Múltiples métodos de pago: **Efectivo, Transferencia Bancaria y MercadoPago** (con el costo de envío discriminado como ítem explícito en el detalle de MercadoPago).
- **Dirección de Envío Estructurada (Argentina)**:
  - Obligatoria para envíos a domicilio (para retiro en Bernal solo se solicita nombre y teléfono/WhatsApp).
  - Autocompletado inteligente desde el **Código Postal** → Provincia y localidades sugeridas.
  - Selectores filtrables para País (Argentina), las 24 jurisdicciones (23 provincias + CABA), localidades filtradas por provincia y los 48 barrios oficiales de CABA, además de calle, altura, piso/depto, **entre calles**, **barrio** e indicaciones.
- **Gestión de Pedidos del Usuario**:
  - Historial con desglose completo (**Subtotal, Envío, Total**, modalidad y dirección snapshot).
  - Subida de comprobante para transferencias bancarias y reintento/detalle de pagos con MercadoPago.
- **Perfiles, Internacionalización y Accesibilidad**: Edición de perfil con foto, soporte `es` / `en` / `pt` y modo claro/oscuro.

### Para Administradores (Panel `/admin`)
- **Gestión de Productos (CRUD) con Logística**:
  - Creación, edición y desactivación de productos con carga multimedia en Cloudinary (hasta 5 imágenes/videos) y editor de cuidados (`*`, `-`, `+`).
  - Campos obligatorios de **peso (gramos)** y **dimensiones (largo × ancho × alto en cm)** con aviso visual en la tabla para productos legados incompletos.
- **Gestión de Envíos y Zonas (`/admin/shipping`)**:
  - Persistencia en MongoDB (`shipping_zones` y `shipping_settings`) con inicialización automática (auto-seed) si las colecciones están vacías.
  - Configuración global del **Retiro en punto de encuentro (Bernal)** y verificador rápido de códigos postales.
  - Edición por zona (Zonas 1 a 4): modalidad de tarifa (**fija** para reparto propio o **por kg** para flete/correo), monto mínimo de compra, bonificación de envío gratis activable/desactivable, peso mínimo/máximo, política de sobrepeso (*derivar a WhatsApp / dividir compra* o *cobrar kg adicional*) y dimensiones máximas de caja.
  - Gestor de códigos postales por zona con validación de rango argentino (`1000–9431`), detección de conflictos y movimiento atómico entre zonas.
- **Gestión de Órdenes (`/admin/orders`)**: Visualización, filtrado, verificación de comprobantes, actualización de estado, desglose Subtotal/Envío/Total y tarjeta con el snapshot inmutable de dirección de envío.
- **Gestión de Usuarios, Slides, Servicios y Logs**: Administración completa de usuarios (incluyendo dirección estructurada), carrusel principal, servicios ofrecidos y centro de logs de errores.

## Stack Tecnológico

- **Framework**: [Next.js 15](https://nextjs.org/) (App Router) + [React 19](https://react.dev/)
- **Lenguaje**: [TypeScript](https://www.typescriptlang.org/) (`strict: true`)
- **Gestor de paquetes y Runtime**: **pnpm 11.x** y **Node.js `>=22`**
- **UI y Estilos**: [Tailwind CSS v3](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/) (Radix UI), [Lucide React](https://lucide.dev/), `next-themes`
- **Autenticación**: [NextAuth.js v5](https://authjs.dev/) (`CredentialsProvider` + `bcryptjs`, JWT)
- **Base de Datos**: [MongoDB](https://www.mongodb.com/) con driver nativo `mongodb` v6 (sin Mongoose)
- **Integraciones**: [Cloudinary](https://cloudinary.com/), [MercadoPago SDK](https://www.mercadopago.com.ar/developers/es/docs), [Maileroo](https://maileroo.com/), Google reCAPTCHA y [Vercel Analytics](https://vercel.com/analytics)
- **Formularios y Fechas**: [React Hook Form](https://react-hook-form.com/), [Zod](https://zod.dev/) y [date-fns](https://date-fns.org/)

## Arquitectura de Envíos y Geografía

- **Colecciones MongoDB de envíos**:
  - `shipping_zones`: configuración editable de las 4 zonas de cobertura y sus códigos postales (auto-seedeada desde `src/lib/shipping-zones.ts` en el primer acceso si está vacía).
  - `shipping_settings`: configuración global del punto de encuentro en Bernal.
- **Endpoints internos de geografía argentina**:
  - `GET /api/geo/postal-code?cp=<cp>`: normaliza el código postal y sugiere Provincia y Ciudad/Localidad sin depender de APIs externas en checkout.
  - `GET /api/geo/localities?province=<provincia>`: devuelve las localidades de la provincia seleccionada (o los 48 barrios oficiales en el caso de CABA).
- **Seguridad en Checkout**: `createOrder` siempre recalcula el costo de envío en servidor leyendo el carrito real y las zonas desde MongoDB, ignorando cualquier total proveniente del cliente.

## Instalación y Desarrollo Local

### 1. Prerrequisitos

- [Node.js](https://nodejs.org/en/) **versión 22 o superior**.
- [pnpm](https://pnpm.io/) **versión 11.x** (el proyecto bloquea `npm` y `yarn` mediante `preinstall`).
- Una base de datos MongoDB (local o en [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)).
- Cuentas en [Cloudinary](https://cloudinary.com/), [MercadoPago](https://mercadopago.com.ar) y [Maileroo](https://maileroo.com/).

### 2. Clonar el Repositorio

```bash
git clone https://github.com/tu-usuario/ajal-de-raiz.git
cd ajal-de-raiz
```

### 3. Instalar Dependencias

```bash
pnpm install
```

### 4. Configurar Variables de Entorno

Crea un archivo `.env.local` en la raíz del proyecto copiando `.env.example`:

```bash
cp .env.example .env.local
```

Completa tus credenciales. Para generar `AUTH_SECRET`:

```bash
openssl rand -base64 32
```

### 5. (Opcional) Cargar Datos de Prueba

Para poblar la base de datos con productos de prueba (incluyendo peso y dimensiones):

```bash
pnpm run seed
```

> Las colecciones `shipping_zones` y `shipping_settings` se inicializan automáticamente al visitar la app o `/admin/shipping`.

### 6. Comandos Principales

```bash
pnpm run dev        # Servidor de desarrollo en http://localhost:9002
pnpm run typecheck  # Verificación estricta de TypeScript (tsc --noEmit)
pnpm run build      # Compilación de producción
pnpm run start      # Iniciar build de producción
```

### 7. Configurar Webhook de MercadoPago

Para confirmar pagos automáticamente, configura el Webhook en tu [Panel de Desarrollador de MercadoPago](https://www.mercadopago.com.ar/developers/panel):

- **URL del Webhook**: `https://<tu-dominio-de-produccion>/api/webhooks/mercadopago`
- **Eventos**: `payment`

En desarrollo local puedes usar [ngrok](https://ngrok.com/) o similar para exponer `http://localhost:9002`.

## Licencia

Este proyecto está licenciado bajo la **Apache License 2.0** de Clancig FullstackWeb (2026). Consulta el archivo `LICENSE` para más detalles.
