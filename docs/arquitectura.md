# Arquitectura de beautySalon

Sistema de reservas en línea para un salón de belleza. Tiene dos caras que nunca se mezclan:

- **La página pública**, para las clientas: ven los servicios, reservan una cita sin crear cuenta y la consultan después con su código de consulta.
- **El panel**, para la dueña: entra con usuario y contraseña, maneja la agenda, los ingresos y toda la configuración del negocio (servicios, horario, días libres, información del salón, preguntas frecuentes y logo).

El diagrama sigue el modelo [C4](https://c4model.com/) en tres niveles: contexto, contenedores y componentes.

## Nivel 1: Contexto

Quién usa el sistema y con qué sistemas externos se relaciona.

```mermaid
C4Context
  title Contexto de beautySalon

  Person(clienta, "Clienta", "Reserva y consulta sus citas desde el celular, sin crear cuenta")
  Person(duena, "Dueña del salón", "Atiende la agenda, ve sus ingresos y configura el negocio")

  System(beautySalon, "beautySalon", "Reservas en línea, agenda e ingresos del salón")

  System_Ext(calendario, "Calendario de la clienta", "Google Calendar o cualquier app que abra un archivo .ics")
  System_Ext(mapas, "Google Maps", "Muestra cómo llegar al salón")
  System_Ext(redes, "Redes sociales", "Instagram, Facebook y TikTok del salón")

  Rel(clienta, beautySalon, "Reserva y consulta su cita", "HTTPS")
  Rel(duena, beautySalon, "Maneja la agenda y la configuración", "HTTPS")
  Rel(clienta, calendario, "Agrega su cita", "Enlace o archivo .ics")
  Rel(clienta, mapas, "Abre la dirección", "Enlace")
  Rel(clienta, redes, "Visita el perfil", "Enlace")
```

El sistema **no llama a ningún servicio externo**: Google Calendar, Google Maps y las redes son solo enlaces que abre la clienta. El archivo `.ics` se arma en su navegador. No se comparten datos con terceros ni hay llaves de API que proteger.

## Nivel 2: Contenedores

```mermaid
C4Container
  title Contenedores de beautySalon

  Person(clienta, "Clienta")
  Person(duena, "Dueña del salón")

  System_Boundary(sistema, "beautySalon") {
    Container(spa, "Aplicación web", "React 19, TypeScript, Vite", "Página pública y panel de la dueña. Valida para avisar antes, pero no decide nada")
    Container(api, "API", "Node.js, Express 5, TypeScript", "Reglas del negocio, sesión de la dueña y validación final de todo lo que llega")
    ContainerDb(bd, "Base de datos", "PostgreSQL", "Servicios, horario, citas, clientas, configuración y logo. Restricciones que impiden citas cruzadas")
  }

  Rel(clienta, spa, "Usa", "HTTPS")
  Rel(duena, spa, "Usa", "HTTPS")
  Rel(spa, api, "Pide y envía datos", "JSON en /api, mismo dominio")
  Rel(api, bd, "Lee y escribe", "SQL con parámetros, TLS si está en otro servidor")
```

| Contenedor | Responsabilidad | Dónde vive |
|---|---|---|
| Aplicación web | Mostrar y avisar errores antes de enviar. Las cuentas (ingresos, horas libres, si está abierto) viven en el dominio, no en las vistas | `frontend/` |
| API | Decidir: validar, aplicar las reglas y proteger el panel | `backend/` |
| Base de datos | Guardar y ser la última línea de defensa: `CHECK`, `UNIQUE` y la exclusión de citas cruzadas | `backend/migraciones/` |

La API y la aplicación se sirven desde **el mismo dominio**: la sesión es una cookie `SameSite=Strict` y la API no habilita CORS. Ver [ADR-002](adr/ADR-002-auth.md).

## Nivel 3: Componentes de la API

El backend separa en capas **por quién lo usa** (`clienta/`, `duena/`) y deja lo común en `compartido/`. Las reglas no dependen de Express ni de PostgreSQL: los casos de uso reciben sus repositorios por interfaz y `contenedor.ts` los conecta (inversión de dependencias).

```mermaid
flowchart LR
  subgraph HTTP["Entrada HTTP"]
    rutasClienta["clienta/rutas.ts<br/>/api/salon, /api/citas"]
    rutasDuena["duena/rutas.ts<br/>/api/panel/*"]
    sesion["requiereSesion<br/>+ protegerContraCsrf"]
  end

  subgraph CasosDeUso["Casos de uso"]
    agendar["AgendarCita"]
    consultar["ConsultarSalon<br/>ConsultarAgendaDelDia"]
    estado["CambiarEstadoDeCita"]
    config["Configuración<br/>servicios, horario, logo, preguntas"]
  end

  subgraph Dominio["Dominio (sin dependencias)"]
    reglas["compartido/dominio<br/>citas, horario, fechas, límites"]
  end

  subgraph Puertos["Puertos"]
    repos["Repositorios<br/>(interfaces)"]
  end

  subgraph Adaptadores["Adaptadores"]
    pg["Repositorios con pg<br/>+ Consultor"]
  end

  bd[("PostgreSQL")]

  rutasClienta --> agendar & consultar
  rutasDuena --> sesion --> estado & config
  agendar & consultar & estado & config --> reglas
  agendar & consultar & estado & config --> repos
  pg -. implementa .-> repos
  pg --> bd
```

La frontera entre las dos caras se prueba: toda ruta de `/api/panel` responde **401** sin sesión, y una ruta del panel no existe fuera de `/panel` (**404**).

## Decisiones de arquitectura

| ADR | Decisión |
|---|---|
| [ADR-001](adr/ADR-001-persistencia.md) | Usar PostgreSQL con SQL propio y migraciones numeradas en vez de SQLite o un ORM |
| [ADR-002](adr/ADR-002-auth.md) | Sesión de la dueña con un token firmado en una cookie HttpOnly, sin cuentas para las clientas |
