# Blackhound — Backend API REST para Barbería

Proyecto de grado. Backend en **Laravel 12** con **PostgreSQL 17** para la gestión integral de
**Blackhound**, una barbería única: empleados, servicios, tipos de corte, clientes,
citas, comisiones, pagos, notificaciones, QR de cobro, cierre de caja, calificaciones y reservas
públicas con verificación.

## Tecnologías

- Laravel 12 (PHP 8.2+)
- PostgreSQL 17 (pivotes `pdo_pgsql`, `pgsql`)
- Laravel Sanctum (tokens de API)
- Colas `database` + `queue:work` para notificaciones
- `bacon/bacon-qr-code` para generar los QR de cobro en SVG

## Requisitos

- PHP 8.2 o superior con extensiones `pdo_pgsql` y `pgsql` habilitadas en `php.ini`
- Composer 2.x
- PostgreSQL 17 corriendo como servicio

## Puesta en marcha

```bash
# 1. Instalar dependencias
composer install

# 2. Crear la base de datos y el usuario (como superusuario postgres)
psql -U postgres -c "CREATE ROLE blackhound LOGIN PASSWORD 'blackhound_secret';"
psql -U postgres -c "CREATE DATABASE blackhound OWNER blackhound;"

# 3. Configurar el entorno
cp .env.example .env
#   Editar .env:
#   APP_NAME=Blackhound
#   DB_CONNECTION=pgsql
#   DB_HOST=127.0.0.1
#   DB_PORT=5432
#   DB_DATABASE=blackhound
#   DB_USERNAME=blackhound
#   DB_PASSWORD=blackhound_secret
#   QUEUE_CONNECTION=database
#   APP_TIMEZONE=America/La_Paz
#   APP_LOCALE=es
#   FRONTEND_URL=http://127.0.0.1:5173
#   NOTIFICACION_CANAL_DEFAULT=email
#   WHATSAPP_DRIVER=log          # cloud para WhatsApp Business API
#   WHATSAPP_PHONE_NUMBER_ID=
#   WHATSAPP_TOKEN=
#   WHATSAPP_API_VERSION=v23.0
#   WHATSAPP_DEFAULT_COUNTRY_CODE=591
#   WHATSAPP_TEMPLATE_CONFIRMACION=   # plantilla aprobada (opcional)
#   WHATSAPP_TEMPLATE_IDIOMA=es
#   COMISION_BARBERO_PORCENTAJE=85
#   QR_VIGENCIA_MINUTOS=15

# 4. Clave de la aplicación, tablas y datos demo
php artisan key:generate
php artisan migrate --seed

# 5. Enlazar el disco público (fotos e imágenes de servicios/tipos de corte)
php artisan storage:link

# 6. Arrancar el servidor de desarrollo
php artisan serve            # http://127.0.0.1:8000

# 7. Procesar la cola y el scheduler de reservas (en otras terminales)
php artisan queue:work
php artisan schedule:work   # reservas:expirar y notificaciones:procesar cada minuto
```

> El control de solapamiento de citas usa una restricción `EXCLUDE` con GIST. La migración habilita
> automáticamente la extensión `btree_gist`.

## Frontend (React)

El frontend se encuentra en `D:\Proyecto de grado\frontend` y consume la API mediante el proxy local
de Vite. Incluye catálogo público, reserva con verificación y confirmación por WhatsApp, login,
panel administrativo, agenda, citas, clientes, gestión de empleados, perfil con foto del barbero,
portal del cliente y página pública de confirmación de reserva. Los precios se muestran en
bolivianos (`Bs`) y los celulares con prefijo `+591`.

```bash
cd "D:\Proyecto de grado\frontend"
npm install
npm run dev            # http://127.0.0.1:5173
```

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | `admin@blackhound.test` | `secret123` |
| Barbero (Carlos Rojas) | `barbero@blackhound.test` | `secret123` |
| Cliente | `cliente@blackhound.test` | `secret123` |

Los demás barberos tienen cuentas `nombre.apellido@blackhound.test` con la misma contraseña; el
detalle está en [Datos de prueba](#datos-de-prueba).

## Tests automáticos (PHPUnit)

Los tests corren sobre una base PostgreSQL dedicada `blackhound_test`
(la restricción `EXCLUDE`/GIST no existe en SQLite) y usan `DatabaseTransactions`, así que no
borran ni alteran la base de desarrollo `blackhound`.

```bash
# 1. Crear la base de pruebas (una sola vez, como superusuario)
psql -U postgres -c "CREATE DATABASE blackhound_test OWNER blackhound;"

# 2. Migrar la base de pruebas
#    bash:
DB_DATABASE=blackhound_test DB_SEARCH_PATH=public php artisan migrate --force
#    PowerShell:
$env:DB_DATABASE = 'blackhound_test'; $env:DB_SEARCH_PATH = 'public'; php artisan migrate --force

# 3. Ejecutar los tests
php artisan test
```

Los tests usan la zona horaria `America/La_Paz`, teléfonos bolivianos de 8 dígitos y una base
PostgreSQL dedicada. La suite completa debe pasar antes de cerrar cambios.

## Registro y autenticación

El registro público crea un **cliente final** (rol `cliente`) junto con su ficha en `clientes`.
El campo `consentimiento` es obligatorio y debe ser `true`; se guarda la fecha y la versión aceptada
(`Cliente::CONSENTIMIENTO_VERSION`) en la ficha del cliente.
Los usuarios `admin` y `trabajador` se crean desde el seeder o directamente en la base de datos.
Cada barbero demo tiene una cuenta `trabajador` vinculada a su ficha de empleado.

Los teléfonos se normalizan y almacenan como celulares bolivianos de 8 dígitos (`^[67]\d{7}$`).
Acepta formatos como `+591 78138207`, `59178138207` o `78138207`; la API y el frontend los muestran
como `+591 XXXXXXXX`. Un barbero con `empleados.activo = false` no puede iniciar sesión y sus tokens
se revocan al desactivarlo.

```bash
# Registrar un cliente (devuelve token)
POST /api/v1/auth/register
{
  "nombre": "Ana Perez",
  "telefono": "71110001",
  "email": "ana@test.com",
  "password": "secret123",
  "password_confirmation": "secret123",
  "consentimiento": true
}

# Iniciar sesión (token + usuario)
POST /api/v1/auth/login
{
  "email": "admin@blackhound.test",
  "password": "secret123"
}

# Cerrar sesión y ver el usuario actual (protegidos)
POST /api/v1/auth/logout
GET  /api/v1/me
```

Todas las rutas salvo las públicas (`register`, `login`, `/publico/*` y
`/calificaciones/publica/*`) exigen el header:

```
Authorization: Bearer <token>
```

## Endpoints (`/api/v1`)

| Método  | Endpoint                          | Descripción                                          |
|--------|-----------------------------------|------------------------------------------------------|
| POST   | `/auth/register`                  | Registro de cliente final (público)                  |
| POST   | `/auth/login`                     | Inicio de sesión (público)                           |
| POST   | `/auth/logout`                    | Cierre de sesión                                     |
| GET    | `/me`                             | Usuario autenticado (incluye `rol` y `rol_id`)       |
| GET    | `/roles`                          | Lista de roles (solo admin)                          |
| GET    | `/disponibilidad`                 | Empleados + turnos libres (`servicio_id`, `fecha`)   |
| GET    | `/mi-perfil`                      | Perfil del barbero autenticado                       |
| POST   | `/mi-perfil/foto`                 | Sube/reemplaza la foto propia (multipart)            |
| DELETE | `/mi-perfil/foto`                 | Elimina la foto propia                               |
| CRUD   | `/empleados`                      | Empleados (+ `servicios`, `horarios`, `foto`, `activo`) |
| POST   | `/empleados/{id}/foto`            | Sube/reemplaza la foto del barbero (solo admin)      |
| DELETE | `/empleados/{id}/foto`            | Elimina la foto del barbero (solo admin)             |
| CRUD   | `/servicios`                      | Servicios (+ `descripcion`, `imagen`, `empleados`)   |
| CRUD   | `/tipos-corte`                    | Catálogo de tipos de corte (+ `imagen`)              |
| CRUD   | `/clientes`                       | Clientes (`consentimiento=true` obligatorio en alta, solo admin) |
| GET    | `/clientes/opciones`              | Clientes mínimos para el alta de citas (`admin` y `trabajador`) |
| GET/POST/PATCH/DELETE | `/citas`            | Citas (`estado`, `completar`, `tipo_corte_id`); el trabajador solo crea para sí mismo |
| GET    | `/agenda`                         | Agenda diaria/semanal (`fecha`, `desde`, `hasta`, `empleado_id`) |
| PATCH  | `/citas/{cita}/reprogramar`       | Reprograma una cita validando disponibilidad          |
| POST   | `/citas/{cita}/qr`                | Genera un QR de cobro para la cita (solo admin)       |
| GET    | `/qr-cobros/{qrCobro}/imagen`     | Devuelve la imagen SVG del QR (solo admin)            |
| GET/POST | `/pagos`                          | Pagos de citas (`GET`, `POST`, `GET/{pago}`, `PATCH /estado`, solo admin) |
| GET/POST | `/calificaciones`                | Calificaciones del panel (`cita_id`, `estrellas`, `comentario`) |
| GET    | `/calificaciones/publica/{token}` | Datos de la cita para calificar (público)            |
| POST   | `/calificaciones/publica/{token}` | Calificación enviada por el cliente (público)        |
| GET    | `/publico/catalogo`               | Catálogo completo de Blackhound (público)            |
| GET    | `/publico/tipos-corte`            | Tipos de corte activos (público)                     |
| GET    | `/publico/servicios`              | Servicios con promedio de estrellas (público)        |
| GET    | `/publico/barberos`               | Barberos con foto y promedio (público)               |
| GET    | `/publico/disponibilidad`         | Turnos libres para reservar sin login (público)      |
| POST   | `/publico/citas`                  | Reserva pública pendiente de verificación            |
| GET    | `/publico/citas/confirmar/{token}`| Confirma la reserva mediante enlace (público)        |
| GET    | `/publico/citas/notificacion/{token}` | Datos de la cita para confirmar/cancelar (público) |
| POST   | `/publico/citas/notificacion/{token}/responder` | Responde confirmar/cancelar (público) |
| GET    | `/publico/citas/notificacion/{token}/{accion}` | Enlace directo para confirmar/cancelar (público) |
| POST   | `/publico/qr/{referencia}/confirmar` | Confirma el cobro simulado de un QR (público)     |
| GET    | `/mis-citas`                      | Citas del cliente autenticado                        |
| POST   | `/mis-citas/{cita}/cancelar`      | Cancela una cita propia (cliente autenticado)        |
| PATCH  | `/mis-citas/{cita}/reprogramar`   | Reprograma una cita propia (cliente autenticado)     |
| GET    | `/notificaciones`                 | Historial de notificaciones (solo admin)             |
| GET    | `/notificaciones/{notificacion}`  | Detalle de una notificación (solo admin)             |
| GET    | `/caja/resumen`                   | Resumen de caja del día (solo admin)                 |
| GET/POST | `/caja/cierres`                 | Lista y crea cierres de caja diarios (solo admin)    |
| GET    | `/caja/cierres/{cierre}`          | Detalle de un cierre de caja (solo admin)            |
| GET    | `/reportes/ventas`                | Ventas imputadas y cobradas por día y método                   |
| GET    | `/reportes/comisiones`            | Comisiones acumuladas por empleado (pendiente/pagado)          |
| GET    | `/reportes/servicios-mas-solicitados` | Ranking de servicios con % e ingresos                     |
| GET    | `/reportes/clientes-frecuentes`   | Clientes con más visitas, última visita y gasto acumulado      |
| GET    | `/reportes/citas`                 | Citas, inasistencias, cancelaciones y ocupación por barbero    |
| GET    | `/reportes/ocupacion`             | Horas ocupadas vs. capacidad de los turnos por empleado        |
| GET    | `/reportes/dashboard`             | KPIs: citas, ventas, comisiones y clientes                     |

### Roles y permisos

Los roles viven en la tabla `roles` (`admin`, `trabajador`, `cliente`) y cada usuario apunta a uno
mediante `usuarios.rol_id`. El middleware `role` restringe las rutas por rol.

| Rol          | Acceso                                                                 |
|--------------|------------------------------------------------------------------------|
| `admin`      | Todo el sistema: gestión, empleados, reportes y catálogos               |
| `trabajador` | Agenda y citas propias (crear/consultar/actualizar), disponibilidad, servicios y tipos de corte (lectura), calificaciones, opciones de clientes y su foto propia |
| `cliente`    | Consulta, cancelación y reprogramación de sus citas (`/mis-citas`)     |

La escritura de empleados, servicios y tipos de corte, los reportes, las notificaciones y la caja
requieren rol `admin`. El admin puede activar/desactivar barberos y editar sus datos, servicios y
foto. El trabajador no puede editar empleados; solo consulta y actualiza su propia foto mediante
`/mi-perfil/foto`. Las rutas de agenda, citas, disponibilidad y calificaciones aceptan `admin` y
`trabajador`. El trabajador puede crear citas únicamente para su propio empleado y usa
`/clientes/opciones` para elegir al cliente; el CRUD de clientes, los pagos, el QR, los reportes, las
notificaciones y la caja son exclusivos de `admin`. El portal del cliente (`/mis-citas`) es exclusivo
del rol `cliente`.

## Reglas de negocio de citas

`POST /api/v1/citas` valida, además del formato, las siguientes reglas:

1. El empleado **está capacitado** para el servicio (`servicio_empleado`).
2. La fecha cae dentro de un **turno laboral** del empleado (`horarios_disponibilidad`).
3. El rango **no se solapa** con otra cita pendiente, pendiente_verificacion o confirmada del
   mismo empleado (restricción `EXCLUDE` GIST en `citas`).
4. Si el usuario autenticado es `trabajador`, `empleado_id` debe ser su propio empleado; crear una
   cita para otro barbero devuelve 403.

`POST /citas/{id}/completar` genera la **comisión** del empleado (precio × % del servicio), descuenta
y registra el **pago**
automático del total (tabla `pagos`). También genera el `calificacion_token` para la calificación
pública. La comisión guarda el split completo: `monto` (barbero), `monto_barberia`, y ambos
porcentajes. El porcentaje por defecto es 85/15 y puede sobrescribirse por servicio.

`PATCH /citas/{id}/estado` → `confirmada` programa una **notificación de confirmación** y un
**recordatorio** 24 h antes (`recordatorio_horas_antes` en `config/blackhound.php`). Al reprogramar
se cancelan las notificaciones pendientes y se programa el nuevo recordatorio.

## Notificaciones

Las notificaciones se guardan en `recordatorios` con `tipo` (`confirmacion`, `recordatorio`,
`verificacion`), canal, destino, estado, costo estimado y proveedor. La confirmaci��n de la cita se
env��a preferentemente por WhatsApp y hace fallback a email; el recordatorio usa el canal por
defecto configurado. El env��o se procesa con `php artisan queue:work`.

`php artisan notificaciones:procesar` se ejecuta automáticamente cada minuto desde el scheduler y
también sirve como comando manual de reintento. Los envíos fallidos se reintentan con espera
progresiva antes de quedar en estado `error`.

```bash
# Procesar notificaciones pendientes manualmente
php artisan notificaciones:procesar

# Historial (admin)
GET /api/v1/notificaciones
GET /api/v1/notificaciones/{notificacion}
```

El recordatorio incluye enlaces públicos para confirmar o cancelar la cita. Al confirmar una
reserva se envía de inmediato el WhatsApp de confirmación; el mensaje incluye servicio, barbero,
fecha y total en bolivianos. En desarrollo WhatsApp se simula con `WHATSAPP_DRIVER=log`. Para usar la
API oficial de WhatsApp Business se configura `WHATSAPP_DRIVER=cloud`, `WHATSAPP_TOKEN`,
`WHATSAPP_PHONE_NUMBER_ID` y opcionalmente `WHATSAPP_API_VERSION`; el destino se normaliza con
`WHATSAPP_DEFAULT_COUNTRY_CODE=591`. Fuera de la ventana de 24 h se requiere una plantilla aprobada
en `WHATSAPP_TEMPLATE_CONFIRMACION` con 5 parámetros: nombre, servicio, barbero, fecha y total.
`WHATSAPP_TEMPLATE_IDIOMA` define el idioma (default `es`). Los costos se ajustan con
`NOTIFICACION_COSTO_EMAIL` y `NOTIFICACION_COSTO_WHATSAPP`.

### Gmail SMTP

El canal por defecto es email (`NOTIFICACION_CANAL_DEFAULT=email`). Para enviar recordatorios con
Gmail, completa en `.env`:

```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_SCHEME=null
MAIL_USERNAME="tu_correo@gmail.com"
MAIL_PASSWORD="tu_app_password"
MAIL_FROM_ADDRESS="${MAIL_USERNAME}"
```

Usa una **App Password** de Google, no la contraseña normal de la cuenta. Requiere activar la
verificación en dos pasos. Después de editar `.env` ejecuta `php artisan config:clear`. Gmail envía
el recordatorio al email del cliente registrado; si el cliente no tiene email, el sistema usa su
WhatsApp.

## Cobro con QR y cierre de caja

`POST /api/v1/citas/{cita}/qr` genera un `qr_cobro` con payload EMVCo y referencia única. La imagen
SVG se obtiene con `GET /api/v1/qr-cobros/{qrCobro}/imagen`. La confirmación pública
`POST /api/v1/publico/qr/{referencia}/confirmar` marca el QR como confirmado si sigue vigente
(`QR_VIGENCIA_MINUTOS`, default 15), asocia el pago de la cita y deja el pago en estado `pagado`
con método `qr`.

El cierre de caja diario consolida pagos cobrados, comisiones generadas, parte de la barbería y
comisiones pendientes:

```bash
GET  /api/v1/caja/resumen
GET  /api/v1/caja/cierres
POST /api/v1/caja/cierres
GET  /api/v1/caja/cierres/{cierre}
```

Una cita solo admite un pago. Los pagos se gestionan además manualmente (`POST /pagos` para una cita
completada, `PATCH /pagos/{id}/estado` para marcar pagado o reembolsado).

## Reserva pública y portal del cliente

El cliente final puede reservar sin iniciar sesión mediante un flujo de **doble opt-in**:

1. `POST /publico/citas` exige `consentimiento: true`, valida disponibilidad y crea la cita en estado
   `pendiente_verificacion` con un `verificacion_token` y una expiración de 30 minutos
   (`config/blackhound.php`).
2. El enlace de confirmación se envía como notificación `verificacion` (email/WhatsApp), se registra
   en el **log** de Laravel y se devuelve en la respuesta para facilitar las pruebas.
3. `GET /publico/citas/confirmar/{token}` confirma la cita, envía la confirmación por WhatsApp y
   programa su recordatorio. En navegador redirige a
   `${FRONTEND_URL}/reserva/confirmada?estado=confirmada|ya_confirmada|expirada|invalida`; para
   clientes JSON conserva la respuesta estructurada.
4. `php artisan reservas:expirar` (programado cada minuto) cancela las reservas vencidas y libera
   el cupo. Cada correo o teléfono puede tener **solo una reserva activa**; si ya existe una, la API
   responde `422` con un mensaje que el formulario muestra como alerta.

El cliente registrado puede consultar, cancelar y reprogramar sus citas:

```bash
GET   /api/v1/mis-citas
POST  /api/v1/mis-citas/{cita}/cancelar
PATCH /api/v1/mis-citas/{cita}/reprogramar
```

La cancelación y la reprogramación exigen al menos 2 horas de anticipación
(`cancelacion_horas_minimas` y `reprogramacion_horas_minimas`).

## Reportes

Todos los reportes son `GET /api/v1/reportes/*` y están protegidos con token. Aceptan como query:

| Parámetro     | Descripción                                              | Default        |
|---------------|----------------------------------------------------------|----------------|
| `desde`       | Fecha inicial (`Y-m-d`) del rango                        | 29 días atrás  |
| `hasta`       | Fecha final del rango                                    | hoy            |
| `empleado_id` | Filtra por empleado (reportes de ventas, comisiones, servicios, clientes, ocupación) | -   |
| `servicio_id` | Filtra por servicio (ventas, comisiones, servicios, clientes)                        | -   |

Criterios clave:

- **Ventas**: muestra *ambos* enfoques: `total_imputado` (citas completadas, precio del servicio o el pago
  registrado) y `total_cobrado` (pagos en estado `pagado` según `pagado_en`), con desglose por día y método.
- **Comisiones**: acumulado por empleado (`monto_total`, `pendiente`, `pagado`) de las citas completadas,
  junto con `monto_barberia` y los porcentajes del split.
- **Citas**: volumen por estado, inasistencias, cancelaciones y ocupación por barbero en el rango.
- **Ocupación**: horas de citas vigentes / horas de turno disponibles por empleado en el rango.

Ejemplos:

```
GET /api/v1/reportes/ventas?desde=2026-09-01&hasta=2026-09-30
GET /api/v1/reportes/dashboard
GET /api/v1/reportes/ocupacion?empleado_id=6
```

## Catálogo público y calificaciones

El cliente final puede consultar el catálogo de Blackhound **sin iniciar sesión**:

```
GET /api/v1/publico/catalogo
```

Devuelve `negocio`, `tipos_corte` activos (con `imagen`), `servicios` (con `descripcion` e `imagen`)
y `barberos` activos (con `foto`, `calificacion_promedio` y `total_calificaciones`). Los barberos
inactivos se excluyen del catálogo y de la disponibilidad pública. El cliente selecciona un tipo de
corte y un servicio; el panel puede registrar la cita enviando `tipo_corte_id` en `POST /citas`.

Al completar una cita (`POST /citas/{id}/completar`) se genera un `calificacion_token` único y el
campo `enlace_calificacion` en la respuesta de la cita. Con ese enlace, el cliente califica la cita
sin login:

```
GET  /api/v1/calificaciones/publica/{token}
POST /api/v1/calificaciones/publica/{token}
{ "estrellas": 5, "comentario": "Excelente servicio" }
```

Reglas:

- Solo se califican citas en estado `completada`.
- Una cita admite **una sola** calificación, sin importar el origen (`panel` o `cliente`).
- `estrellas` es un entero entre 1 y 5.
- Los promedios (`calificacion_promedio`, `total_calificaciones`) se calculan al vuelo en
  `/empleados` y `/servicios` (y en el catálogo público); no se almacenan.

## Estructura de capas

```
app/
├── Http/
│   ├── Controllers/Api/V1/     # controladores delgados
│   ├── Requests/Api/V1/        # validación (Form Requests)
│   └── Resources/V1/           # formato JSON de respuesta
├── Models/                     # modelos Eloquent
├── Services/                   # lógica de negocio
│   ├── Auth/AuthService
│   ├── Caja/CierreCajaService
│   ├── Calificaciones/CalificacionService
│   ├── Citas/CitaService, DisponibilidadService
│   ├── Notificaciones/NotificacionService, Canales/*
│   ├── Pagos/PagoService
│   ├── Qr/QrCobroService
│   ├── Reportes/ReporteService
│   ├── Recordatorios/RecordatorioService  # wrapper de compatibilidad
│   └── Reservas/ReservaPublicaService
├── Console/Commands/ExpirarReservasPendientes.php, ProcesarNotificacionesPendientes.php
└── Jobs/EnviarNotificacionJob, EnviarRecordatorioJob  # este último por compatibilidad
```

La aplicación es **single-tenant**: no existe tabla `tenants` ni columnas `tenant_id`; todos los
datos pertenecen a Blackhound.

## Datos de prueba

El seeder (`php artisan migrate --seed`) crea los datos demo de Blackhound:

| Concepto         | Valor                        |
|------------------|------------------------------|
| Usuario admin    | `admin@blackhound.test` / `secret123`   |
| Usuario barbero (Carlos Rojas) | `barbero@blackhound.test` / `secret123` |
| Usuario cliente  | `cliente@blackhound.test` / `secret123` |
| Roles            | 3 (`admin`, `trabajador`, `cliente`) |
| Negocio          | Blackhound                   |
| Barberos         | 7, todos con cuenta de usuario y fotos demo desde `img/` (Marco Diaz = id 7) |
| Servicios        | 4: Corte clasico Bs 40, Corte con diseno Bs 50, Corte + barba Bs 80, Tinte completo Bs 80 |
| Tipos de corte   | 4                            |

Cada barbero tiene su propia cuenta con contraseña `secret123`: `barbero@blackhound.test` (Carlos
Rojas), `luis.fernandez@blackhound.test`, `andres.salazar@blackhound.test`,
`diego.vargas@blackhound.test`, `santiago.mendoza@blackhound.test`,
`jorge.castro@blackhound.test` y `marco.diaz@blackhound.test`. Los perfiles antes llamados
Andrea Salazar y Sofia Mendoza ahora son **Andrés Salazar** y **Santiago Mendoza**.

La carpeta `docs/ejemplos` contiene peticiones curl (`.bat` + cuerpos `.json`) usadas en las
capturas de la documentación (`docs/Blackhound_Documentacion.docx`).

## Código de estilo

```bash
vendor/bin/pint
```
