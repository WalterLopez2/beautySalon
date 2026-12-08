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

## Patrones de diseño

Se usaron donde resolvían un problema concreto del salón, no por usarlos. Cada fila apunta al código.

### Patrones GoF

| Patrón | Dónde | Qué problema resuelve |
|---|---|---|
| **Adapter** | `ConsultorDeTransaccion` y `BaseDeDatosPostgres` (`backend/src/compartido/baseDeDatos/baseDeDatos.ts`) adaptan `Pool` y `PoolClient` de `pg` a la interfaz propia `Consultor`. En el frontend, `RepositorioServiciosHttp` y compañía adaptan `ClienteHttp` a las interfaces del dominio | Los repositorios funcionan igual dentro y fuera de una transacción, y las pruebas usan un doble sin PostgreSQL ni red |
| **Strategy** | Comportamiento que se inyecta como función: el reloj (`reloj: () => Date` en `AgendarCita`), `generarCodigo`, `EjecutarEnTransaccion` (`compartido/citas/agendamiento.ts`), `medir` y `registrar` en el registro de pedidos | Cambiar *cómo* se hace algo sin tocar la regla: en producción la hora real y códigos aleatorios; en las pruebas, una hora fija y un código conocido |
| **Chain of Responsibility** | La cadena de middlewares de Express en `backend/src/app.ts`: registro → cabeceras de seguridad → salud → HTTPS → JSON → rutas → `requiereSesion` y `protegerContraCsrf` → 404 → `manejadorDeErrores` | Cada eslabón decide si corta el pedido (403, 401, 413) o lo pasa al siguiente. El orden está probado: HTTPS se exige antes de leer el cuerpo |
| **Observer** | `respuesta.on('finish')` en `registroDePeticiones.ts`; `pool.on('error')` en `baseDeDatos.ts`; `visibilitychange` en `useTiempoTranscurrido.ts` | Reaccionar a algo que pasa después, sin que quien lo produce sepa quién escucha: la línea de registro se escribe cuando termina la respuesta; una conexión caída no apaga el proceso |
| **Factory Method** (como funciones fábrica) | `crearApp`, `crearDependencias`, `crearRutasDeLaPagina`, `crearRutasDeLaClienta` | Quien usa la app no sabe qué clases concretas la forman; las pruebas piden la misma app con dobles |
| **Template Method** (como composición) | `AgendarCita` (clienta) y `AgendarCitaManual` (dueña) siguen los mismos pasos de `agendamiento.ts` y cambian solo los suyos: la dueña no tiene turnos, anticipación ni máximo | Una sola versión de las reglas que deben ser iguales (horario, hora libre, teléfono) sin herencia |

**Singleton, a propósito, no.** Cada dependencia se crea una vez en `contenedor.ts` (la *composition root*) y se pasa por parámetro. Un singleton global sería imposible de reemplazar en las pruebas.

### Otros patrones (no GoF)

| Patrón | Dónde |
|---|---|
| **Repository** | `Repositorio*` en `backend/src/compartido/*/` (SQL) y `Repositorio*Http` en el frontend (API) |
| **Inyección de dependencias** + *composition root* | `backend/src/contenedor.ts`, `frontend/src/clienta/contenedor.ts` y `frontend/src/duena/contenedor.ts` |
| **Arquitectura hexagonal** (puertos y adaptadores) | Ver el nivel 3: casos de uso → interfaces ← adaptadores de `pg` |
| **Interface Segregation** con `Pick` | `Pick<Consultor, 'query'>` en `RevisarSalud`, `Pick<Storage, 'getItem' \| 'setItem'>` en el tema del panel: cada uno pide solo lo que usa |
| **Error Boundary** | `frontend/src/compartido/componentes/LimiteDeError.tsx`: si una vista falla, muestra cómo recuperarse en vez de una pantalla en blanco |

## Escalabilidad

### Hoy: un monolito modular

Es **un solo servicio** (la API también sirve la página) con una base PostgreSQL en Neon. Por dentro está separado en módulos por quién lo usa (`clienta/`, `duena/`, `compartido/`), con dependencias en una sola dirección. Para un salón es lo correcto: un deploy, un log, sin red entre módulos y sin consistencia eventual. Partirlo en microservicios hoy agregaría costo y fallas sin ganar nada.

### Qué ya está listo para crecer

| Decisión | Por qué escala |
|---|---|
| **Sesión sin estado en el servidor** | El token va firmado (HMAC) en la cookie y la versión de sesión está en la base. Cualquier instancia puede atender a la dueña: no hace falta *sticky session* ([ADR-002](adr/ADR-002-auth.md)) |
| **Reglas de concurrencia en la base, no en memoria** | Agendar bloquea el día y el teléfono con `pg_advisory_xact_lock` dentro de la transacción, y un `EXCLUDE` impide citas cruzadas. Funciona igual con 1 o con 10 instancias |
| **Tarea de vencimiento idempotente** | `vencerPendientes` es un solo `UPDATE ... WHERE estado = 'pendiente'`: si dos instancias lo corren a la vez, la segunda no encuentra nada |
| **Migraciones con candado** | El Migrador toma `pg_advisory_xact_lock('migraciones')`: varias instancias arrancando juntas no aplican dos veces la misma |
| **Caché donde es seguro** | `/assets/*` lleva un hash en el nombre: `max-age=1 año, immutable`. El logo se pide con su versión: también inmutable. El HTML va con `no-cache` (siempre la versión nueva) y las citas y el panel con `no-store` (datos personales). El *service worker* guarda la página para abrirla sin conexión, pero **nunca** `/api` |
| **Salud real** | `/api/salud` revisa la base: un balanceador saca de la rotación a la instancia que no la alcanza (503) |
| **Carga inicial liviana** | Cada vista es un *chunk* aparte (`lazy`): la clienta nunca descarga el panel |

### Qué cambiar si crece

En orden; cada paso solo cuando haga falta.

1. **Plan pago en Render.** Quita la pausa de 15 minutos sin visitas (hoy la primera visita tarda entre 30 y 50 s). Es lo primero que nota una clienta.
2. **Varias instancias detrás del balanceador de Render.** El código ya lo soporta, salvo los **límites de intentos** (`LimitadorPorIp`), que viven en la memoria de cada instancia: con 3 instancias, un atacante tendría el triple de intentos. Se mueven a una tabla de PostgreSQL o a Redis.
3. **Pooler de conexiones de Neon** (`-pooler`, PgBouncer) cuando las instancias abran más conexiones de las que Neon acepta. Los candados `pg_advisory_xact_lock` son por transacción, así que funcionan con el pooler en modo transacción.
4. **CDN** delante de `/assets` y el logo. Ya llevan las cabeceras para eso.
5. **Réplica de lectura** para el panel (agenda e ingresos) si las consultas de la dueña compiten con las reservas.

El cuello de botella natural es **agendar en el mismo día**, que se hace de a una por diseño (el candado del día). Para un salón son decenas de citas al día, lejos de cualquier límite. Para una cadena de salones, el candado pasaría a ser por día **y por salón**.

## Decisiones de arquitectura

| ADR | Decisión |
|---|---|
| [ADR-001](adr/ADR-001-persistencia.md) | Usar PostgreSQL con SQL propio y migraciones numeradas en vez de SQLite o un ORM |
| [ADR-002](adr/ADR-002-auth.md) | Sesión de la dueña con un token firmado en una cookie HttpOnly, sin cuentas para las clientas |
