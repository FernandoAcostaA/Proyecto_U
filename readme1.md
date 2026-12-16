# Blackhound — Sistema web para la gestión de una barbería

Proyecto de Grado de Ingeniería de Sistemas de la Universidad Privada Domingo Savio.
Autor: **Fernando Acosta Algarañaz**. Tutor: **Ing. David Serrudo**.
Santa Cruz de la Sierra, Bolivia — 2026.

## Descripción del proyecto

El proyecto propone el desarrollo de un **sistema web para la gestión operativa y administrativa de citas, servicios y cobros en la barbería Blackhound**. El negocio gestiona actualmente sus citas, cobros y comisiones de forma manual (cuadernos y mensajes), lo que genera errores en el cálculo de comisiones, demoras en el registro de cobros e inasistencias por falta de recordatorios.

El sistema integra:

- Agendamiento con selección de barbero y **disponibilidad en tiempo real**, sin citas duplicadas.
- **Catálogo multimedia** de cortes y servicios con valoraciones por estrellas.
- Registro de **cobros en efectivo y con QR**, con cálculo automático de comisiones (85 % barbero / 15 % barbería).
- **Recordatorios automáticos** y confirmación de citas.
- **Base de datos relacional** centralizada y reportes para el propietario.

**Tecnologías:** React (frontend), Laravel 12 sobre PHP 8.2 (backend, API REST) y PostgreSQL 17 (base de datos).
**Metodología:** Scrum complementado con prácticas de Programación Extrema (XP).
**Validación:** entorno local con datos simulados, pruebas funcionales, de desempeño y de usabilidad con quince usuarios piloto.
**Alcance:** una sola sucursal; no incluye la puesta en producción.

El desarrollo se documenta en `docs/02-documento/proyecto-grado-acosta.docx` y en `docs/02-documento/Capitulo_IV_Propuesta.docx`.

## Estructura del repositorio

```text
Proyecto_U/
├── backend/        # API REST en Laravel 12 + PostgreSQL 17
├── frontend/       # Interfaz web adaptable en React
├── docs/           # Documentación del Proyecto de Grado
│   ├── 01-perfil-y-cartas/
│   ├── 02-documento/          # proyecto-grado-acosta.docx y Capitulo_IV_Propuesta.docx
│   ├── 03-diagnostico/
│   ├── 04-requisitos/
│   ├── 05-diseno/
│   ├── 06-desarrollo-sprints/
│   ├── 07-pruebas/
│   ├── 08-manuales/
│   └── 09-defensa/
├── tutoria/        # Observaciones y notas del tutor
└── readme1.md      # Este archivo
```

- **`backend/`**: código del servidor, migraciones, pruebas y documentación técnica de la API.
- **`frontend/`**: aplicación React que consume la API (catálogo, reserva, panel administrativo y portal del cliente).
- **`docs/`**: evidencias y entregables del proyecto, organizados por etapa.
- **`tutoria/`**: revisiones del tutor y notas de formato, con archivos fechados.

## Horario de tutoría / sesión

| Actividad | Día | Hora | Zona horaria |
| --- | --- | --- | --- |
| Sesión de tutoría | Sábado | 18:00 (6:00 p. m.) | America/La_Paz (UTC-4) |
| Entrega de avances | Jueves | 18:00 (48 horas antes) | America/La_Paz (UTC-4) |

- **Días y horas de sesión:** sábados a las 18:00 (6:00 p. m.).
- **Zona horaria:** America/La_Paz (UTC-4).
- **Disponibilidad de revisión:** durante la sesión del sábado y por el canal acordado con el tutor.
- **Entrega de avances:** 48 horas antes de la sesión semanal, según `tutoria/README.md`.

## Confirmación de formato APA 7

**Declaración:** el documento del Proyecto de Grado sigue las normas de la **7.ª edición del Manual de Publicaciones de la American Psychological Association (APA 7)**, en lo referido a la **citación en el texto**, la **lista de referencias**, y la presentación de **tablas y figuras**. Asimismo, se atiende el Manual de Formato de Trabajo Final de Grado 2026 (versión 1.2) en las disposiciones propias de la universidad.

Criterios aplicados:

- **Citación:** citas narrativas y parentéticas con autor y año; correspondencia entre cada cita del texto y su entrada en las referencias.
- **Referencias:** lista única en orden alfabético, con sangría francesa y sin entradas que no estén citadas en el texto.
- **Tablas y figuras:** numeradas, con título y nota de fuente; las figuras incluyen su descripción cuando corresponde.
- **Formato del texto:** alineación a la izquierda (sin justificar), márgenes de 2,54 cm, interlineado doble, sangría de 1,27 cm y una sola fuente en todo el documento.
- **Paginación y encabezado:** número de página arriba a la derecha desde el Capítulo I; encabezado con titulillo en mayúsculas (máximo 50 caracteres).
- **Estructura:** cinco capítulos (I. Marco Introductorio, II. Marco Teórico-Conceptual, III. Diagnóstico, IV. Propuesta, V. Conclusiones y Recomendaciones), seguidos de Referencias y Anexos.

> Referencia oficial de formato: <https://apastyle.apa.org>.
