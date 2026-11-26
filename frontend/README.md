# Blackhound Frontend

Aplicación web del sistema de gestión de citas Blackhound, construida con React, TypeScript, Vite y Tailwind CSS.

## Requisitos

- Node.js 20+
- Backend Laravel disponible en `http://127.0.0.1:8000`

## Desarrollo

```bash
npm install
npm run dev
```

La aplicación queda disponible en `http://127.0.0.1:5173`.

Vite redirige las solicitudes `/api` al backend local mediante proxy. Si el backend usa otra dirección, configura `VITE_API_PROXY_TARGET` en un archivo `.env`.

Los precios se muestran en bolivianos (`Bs`) y los celulares con el prefijo `+591`; los formularios aceptan formatos como `+591 78138207`, `59178138207` o `78138207` y guardan 8 dígitos.

## Scripts

```bash
npm run dev
npm run build
npm run typecheck
npm run lint
npm run preview
```

## Accesos demo

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | `admin@blackhound.test` | `secret123` |
| Barbero | `barbero@blackhound.test` | `secret123` |
| Cliente | `cliente@blackhound.test` | `secret123` |

## Estructura

```text
src/
  app/          Router y composición de la aplicación
  features/     Módulos por dominio: auth, dashboard, agenda, citas, clientes, catálogo, empleados y portal
  shared/       Componentes UI, layout, API client, hooks, tipos y utilidades
```

## Funcionalidades MVP

- Catálogo público de servicios y barberos con precios en `Bs` y fotos demo.
- Reserva pública con verificación por WhatsApp, consentimiento y página `/reserva/confirmada`.
- Login y registro de clientes con celular boliviano validado.
- Panel administrativo con métricas.
- Agenda diaria y semanal con acciones sobre citas.
- Listado y creación de citas.
- Gestión de clientes con consentimiento.
- Gestión de empleados por el admin: alta/edición, servicios, estado activo y foto.
- Perfil del barbero en `/app/perfil` con carga y eliminación de su propia foto.
- Portal del cliente con sus citas y cancelación.
