# beautySalon 💇‍♀️

Sistema web de gestión de citas y clientas para un salón de belleza en Chamelecón, San Pedro Sula, Honduras.

**Código de verificación:** `LEARN-CAP-64CE7E9E`

**En producción:** https://beautysalon-ihkb.onrender.com · panel de la dueña en [`/panel`](https://beautysalon-ihkb.onrender.com/panel) · salud de la API en [`/api/salud`](https://beautysalon-ihkb.onrender.com/api/salud). Cómo se despliega: [`docs/despliegue.md`](docs/despliegue.md).

## El problema

El salón llevaba todo (citas, clientas, cobros) en Excel y hojas sueltas. No había un orden único: las citas se cruzaban, era difícil saber cuánto se vendió en la semana y el negocio no tenía presencia pública para que nuevas clientas pudieran agendar.

## La solución

Una aplicación web con dos vistas:

1. **Vista de la clienta (pública)**: ve los servicios y precios, y agenda su cita eligiendo servicio, fecha y una hora disponible. Al agendar recibe un **código de consulta** para ver esa cita después.
2. **Vista de la dueña (`/panel`, con login)**: administra todo el salón: agenda, clientas, servicios, horario, días libres e ingresos.

## Funcionalidades

**Para la clienta**
- Catálogo de servicios con precios y duración
- Agenda en línea que solo ofrece horas realmente libres, con la anticipación que define la dueña
- Calendario del mes que apaga los días cerrados, los días libres de la dueña y los que están fuera del plazo
- Avisos de carga, error (con reintento) y salón cerrado, y página adaptada a celular
- "Mis citas" con teléfono + código de consulta (cada cita tiene su propio código)
- Guardar la cita en su calendario: "Agregar a Google Calendar" (con su propia cuenta, sin que el salón necesite nada de Google) o un archivo `.ics` para iPhone, Outlook y los demás, con un recordatorio 2 horas antes. La cita sale a la hora real del salón aunque su celular esté en otra zona horaria
- Logo del salón en el encabezado (si la dueña no sube uno, sale el nombre corto)
- "Nuestra esencia": quiénes son, contado por la dueña
- Preguntas frecuentes en un acordeón que funciona también con el teclado
- Pie con WhatsApp, dirección con enlace a Google Maps y los íconos de Instagram, Facebook y TikTok
- Cada sección opcional aparece solo si la dueña la llenó

**Para la dueña**
- Agenda por día o por mes: en el día, confirmar, cancelar y marcar citas como atendidas; en el mes, cuántas citas tiene cada día y dónde hay alguna por confirmar
- Estados de cita: pendiente → confirmada → atendida (o cancelada). Una pendiente que no se confirma en el plazo que define la dueña queda vencida y libera su hora
- Lista de solicitudes por confirmar de todos los días, con aviso de teléfono sin verificar
- Catálogo de servicios: crear, editar y pausar
- Mi salón: logo, nombre, nombre corto, eslogan, descripción, "Nuestra esencia", WhatsApp, dirección y redes sociales, con una vista previa de la página
- Preguntas frecuentes: agregar, editar, borrar y ordenar (subir y bajar)
- Horario semanal, intervalo entre turnos, zona horaria y reglas de reserva: máximo de citas por clienta, días de anticipación, horas para confirmar y citas por conexión al día
- Días libres y horas bloqueadas, con aviso de las citas afectadas
- Historial por clienta y resumen de ingresos por día y por semana

**El salón lo configura la dueña:** nombre, textos, contacto, horarios, servicios, precios y reglas de reserva salen del panel. En el código solo quedan las protecciones técnicas (intentos de login, tamaños máximos, tiempos de espera) y el país (lempiras y teléfonos de Honduras). Mientras no configure su horario, el salón aparece cerrado.

## Estado actual

| Parte | Estado |
|---|---|
| Backend (API, reglas, seguridad, base de datos) | ✅ Completo y probado |
| Frontend: lógica de las dos vistas (dominio, casos de uso, hooks) | ✅ Listo y probado |
| Página de la clienta (portada, carta, calendario, horario, esencia, preguntas, logo, pie con contacto y redes, modo oscuro) | ✅ Lista |
| Panel: login, agenda, clientas, servicios, horario, días libres, ingresos, Mi salón y preguntas | ✅ Listo |
| Panel: cita agendada a mano (clienta que llamó por teléfono) | ✅ Lista |
| Panel: pantalla de inicio | 🚧 Próximo |
| Instalable como app (PWA) y abre sin internet | ✅ Listo |
| Pruebas automáticas (unitarias, integración, componentes y E2E) | ✅ En el CI |
| Docker y docker compose, probados en el CI | ✅ Listo |
| Publicado en Render + Neon, con deploy solo si el CI está en verde | ✅ [En producción](https://beautysalon-ihkb.onrender.com) |

## Seguridad

- Contraseñas cifradas con scrypt y sesiones con tokens firmados (HMAC), guardados en una cookie `HttpOnly`, `SameSite=Strict`, solo para `/api/panel`. Las acciones del panel exigen además un encabezado propio contra CSRF.
- Cerrar sesión o cambiar la contraseña invalida todos los tokens anteriores.
- Límite de intentos de login y de citas por IP (responde 429), también con peticiones simultáneas.
- Con `SOLO_HTTPS=true`, la API rechaza lo que llegue por HTTP plano, menos `/api/salud`.
- `/api/salud` revisa la base (503 si no responde) y cada pedido deja una línea de registro sin datos personales ([observabilidad](docs/despliegue.md#observabilidad)).
- Ver una cita requiere teléfono **y** código, y cada código muestra solo su cita; en la base solo se guarda el hash del código.
- Las citas, las cuentas de la dueña y el historial de migraciones **no se pueden borrar**: lo impide la base con seguridad por filas (RLS forzado, sin política de `DELETE`), así que ni un error ni una inyección SQL pueden hacerlo. Lo prueba el CI contra un PostgreSQL real.
- La API entra a la base con **su propio usuario** (`api_del_salon`): no es dueño de las tablas, no puede saltarse RLS y no tiene permiso para borrar citas ni cuentas. Las migraciones usan otro usuario ([dos usuarios en la base](docs/despliegue.md#dos-usuarios-en-la-base)).
- Dos clientas no pueden tomar la misma hora: agendar es una transacción con el día bloqueado y, además, la base rechaza citas que se crucen.
- Un teléfono es una sola clienta (8 dígitos de Honduras, con o sin +504) y su máximo de citas se respeta también con peticiones simultáneas.
- Encabezados de seguridad en todas las respuestas y sin caché en el panel ni en las citas.
- De las redes sociales se guarda **solo el usuario**, nunca un enlace: la página arma el enlace con el dominio fijo de cada red (`instagram.com`, `facebook.com`, `tiktok.com`). Así nadie puede mandar a las clientas a un sitio falso ni guardar un `javascript:`. La regla (letras, números, punto y guion bajo) se revisa en la API, otra vez en la base con un `CHECK` y una tercera vez en la página.
- El enlace de Google Calendar y el archivo `.ics` **no llevan el código de consulta**: un calendario se comparte y se sincroniza con otros equipos, y ese código es la llave para ver la cita. Lo que escribe la dueña (nombre, dirección) se escapa al armar el `.ics`, así no puede agregarle campos. El archivo se arma en el navegador: no se sube a ningún servidor.
- El orden de las preguntas frecuentes se guarda en una sola sentencia SQL y solo si trae exactamente las mismas preguntas: nunca queda a medias ni con una pregunta perdida.
- La página compilada trae una `Content-Security-Policy` estricta: solo carga scripts, estilos e imágenes del propio sitio y solo habla con su API. Dificulta que un script inyectado se ejecute o mande datos a otro servidor, pero es una capa más, no una garantía. Se arma en `frontend/seguridad/politicaDeContenido.ts`.

### Recibir archivos: el logo

Recibir archivos de afuera es una de las puertas más usadas para atacar una aplicación. El logo es el único archivo que entra, y pasa por estas capas:

| Riesgo | Protección |
|---|---|
| Un SVG con JavaScript adentro | Solo PNG, JPEG o WebP; nunca SVG |
| Un archivo disfrazado (un `.html` renombrado a `.png`) | El tipo sale de los primeros bytes del archivo (su firma), no del nombre ni de lo que diga el navegador (`backend/src/compartido/dominio/logoDelSalon.ts`) |
| Datos ocultos en una foto (la ubicación GPS, el modelo del celular) | El panel redibuja la imagen en un lienzo y sube solo el dibujo: máximo 512 px, en WebP |
| Archivos enormes | Máximo 300 KB: la API corta con 413 antes de juntar el archivo, y la base lo vuelve a revisar con un `CHECK` |
| Que el navegador "adivine" otro tipo | Se sirve con el tipo que salió de la firma, `nosniff` y la CSP `default-src 'none'` de la API |
| Cambiar el logo sin sesión | Subir y quitar viven dentro de `/panel`; solo ver la imagen es público |

La imagen está en su propia tabla: `GET /salon` solo dice qué versión hay, y el navegador pide la imagen aparte, con la versión en la dirección (`/api/salon/logo?v=...`). Así cada versión se guarda en caché para siempre sin mostrar nunca una vieja.

## Tecnologías

- **Frontend:** React + TypeScript (Vite)
- **Backend:** Node.js + Express + TypeScript
- **Base de datos:** PostgreSQL 18
- **Pruebas:** Vitest, Testing Library + jsdom (componentes) y Playwright (E2E)
- **Gestor de paquetes:** pnpm (workspace con `frontend/` y `backend/`)
- **CI:** GitHub Actions
- **Contenedores:** Docker y docker compose
- **Producción:** Render (un servicio Docker) y Neon (PostgreSQL)

## Estructura del proyecto

Cada parte está separada en lo que es de la clienta, lo que es de la dueña y lo que comparten.

```
beautySalon/
├── frontend/              # Aplicación React
│   ├── src/
│   │   ├── clienta/       # Vista pública
│   │   ├── duena/         # Panel de la dueña (/panel)
│   │   └── compartido/    # Dominio, HTTP, tipos y utilidades comunes
│   ├── test/              # Pruebas unitarias y de componentes (misma estructura que src)
│   └── e2e/               # Pruebas de punta a punta con Playwright
├── backend/               # API en Node.js
│   ├── administracion/    # SQL que corre quien administra PostgreSQL, una vez
│   ├── migraciones/       # Cambios de la base, numerados
│   ├── src/
│   │   ├── clienta/       # Rutas públicas y casos de uso de la clienta
│   │   ├── duena/         # Login, panel y configuración del salón
│   │   ├── compartido/    # Base de datos, reglas del negocio y seguridad
│   │   └── scripts/       # db:preparar y crear-duena
│   └── test/              # Pruebas automáticas
└── .github/workflows/ci.yml
```

## Diseño del código (SOLID)

| Principio | Dónde se ve |
|---|---|
| **S**: responsabilidad única | `CalendarioDelMes` decide qué días se pueden elegir y `SelectorDeFechaDeCita` solo los dibuja. `BorradorDeServicio` valida el formulario y `GuardarServicio` lo guarda. |
| **O**: abierto/cerrado | Los cambios de estado de una cita salen de la tabla `TRANSICIONES_PERMITIDAS` (`Cita.ts`): un estado nuevo es una fila más, sin tocar los `if` de los botones. |
| **L**: sustitución de Liskov | Cada repositorio tiene una interfaz (`RepositorioAgenda`) y una implementación HTTP o SQL. En las pruebas, un doble ocupa su lugar y el caso de uso funciona igual. Se prefiere composición a herencia: `CitaDelPanel` contiene una `Cita`. |
| **I**: segregación de interfaces | Cada caso de uso pide solo lo que usa. `ConsultarSalon` recibe `bloqueos.entre()`, no el repositorio completo. |
| **D**: inversión de dependencias | Los hooks y casos de uso reciben sus repositorios (y hasta el reloj) por parámetro; `contenedor.ts` es el único lugar que decide las implementaciones reales. |

Además, cada regla vive en un solo lugar (DRY): la cuadrícula del mes (`semanasDelMes`, en `compartido`) la usan el calendario de la clienta y la agenda de la dueña, y "una cita cancelada o vencida ya no ocupa lugar" está solo en `Cita.ocupaLugar()`.

## Cómo correrlo

**Con Docker** (lo más rápido): copiá `.env.example` a `.env`, completá las claves y corré `docker compose up --build`. Queda en http://localhost:8080, con su propia base de datos.

**Sin Docker**, paso a paso:

Requisitos: Node.js 22 o superior, pnpm y PostgreSQL 18.

```bash
git clone https://github.com/WalterLopez2/beautySalon.git
cd beautySalon
pnpm install
```

### 1. Configurar el backend

Copiá `backend/.env.example` a `backend/.env` y completá tus datos de PostgreSQL y un `TOKEN_SECRETO` (mínimo 32 caracteres). Para generar uno:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

El archivo `.env` no se sube al repositorio. Nunca pongas datos reales en `backend/.env.example`: es una plantilla pública y el CI falla si alguna variable sensible (usuario, contraseña, secretos) trae un valor. Podés revisarlo antes de subir cambios con `pnpm verificar:secretos`.

Si alguna vez se sube un secreto real por error, hay que cambiarlo (contraseña de la base de datos, `TOKEN_SECRETO`): borrarlo del archivo no lo saca del historial de git.

### 2. Crear o actualizar las tablas

Con la base de datos y el usuario ya creados en PostgreSQL:

```bash
pnpm db:preparar
```

Aplica las migraciones que falten y no carga datos. Se puede correr las veces que haga falta, y **hay que correrlo cada vez que bajes cambios con archivos nuevos en `backend/migraciones/`**.

Una migración es un archivo SQL con un cambio de la base. Para crear una:

1. Creá `backend/migraciones/NNN_que_cambia.sql` con el número siguiente.
2. Corré `pnpm db:preparar`.

Nunca edites una que ya se aplicó: el comando se detiene y lo avisa. Si algo quedó mal, se corrige con una migración nueva.

Además, una sola vez y con el usuario `postgres`, conviene correr `backend/administracion/asegurar-postgres.sql` (el comando está dentro del archivo): cierra PostgreSQL a la red y le pone tiempos máximos.

### 3. Crear la cuenta de la dueña

La contraseña va en una variable de entorno, no como argumento, para que no quede en el historial de la terminal (mínimo 10 caracteres):

```bash
# Windows (CMD)
set DUENA_CONTRASENA=una-clave-segura
pnpm crear-duena delmy "Delmy"
set DUENA_CONTRASENA=

# macOS / Linux
DUENA_CONTRASENA="una-clave-segura" pnpm crear-duena delmy "Delmy"
```

Correrlo de nuevo con el mismo usuario cambia la contraseña y cierra todas las sesiones abiertas.

### 4. Levantar el proyecto

En dos terminales:

```bash
pnpm dev:backend    # API en http://localhost:3000/api
pnpm dev:frontend   # Web en http://localhost:5173
```

- Vista de la clienta: http://localhost:5173
- Panel de la dueña: http://localhost:5173/panel

En desarrollo, Vite reenvía `/api` al backend, así que el frontend no necesita saber su dirección.

## Pruebas

```bash
pnpm test                          # backend y frontend (Vitest)
pnpm --filter frontend test:e2e    # E2E en Chromium (la primera vez: pnpm --filter frontend exec playwright install chromium)
```

Ninguna prueba necesita PostgreSQL ni el backend encendido: usan dobles de prueba.

### La pirámide del proyecto

```
                 ▲   2 E2E (Playwright, en escritorio y celular)
                ▲▲▲   8 de componentes (Testing Library + jsdom)
             ▲▲▲▲▲▲▲   197 de integración de la API (rutas HTTP reales)
      ▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲   403 unitarias (255 del backend + 148 del frontend)
```

| Tipo | Dónde | Qué prueba |
|---|---|---|
| Unitarias | `backend/test/`, `frontend/test/` | Reglas del negocio: horarios, cruces de citas, estados, plazo, calendario, ingresos, validaciones, redes sociales, orden de las preguntas, firma de los archivos, medidas del logo, zonas horarias, el archivo `.ics` y la agenda del mes |
| Integración | `backend/test/app.test.ts` | Cada ruta de la API con sus permisos, errores y encabezados de seguridad; también que ninguna ruta del panel responda sin sesión ni exista fuera de `/panel` |
| Componentes | `frontend/test/**/*.test.tsx` | Qué pantalla ve la dueña según su sesión; qué días puede tocar la clienta en el calendario |
| E2E | `frontend/e2e/` | Una clienta reserva de principio a fin, recibe su código y guarda la cita en Google Calendar o baja el `.ics` |

Cada prueba sigue **Arrange / Act / Assert** (preparar, ejecutar, comprobar).

### Dobles de prueba

| Doble | Ejemplo |
|---|---|
| **Stub** (devuelve datos fijos) | `fetch` en `VistaDuena.test.tsx`; el reloj fijo en `ConsultarSalon.test.ts` |
| **Spy** (registra cómo lo llamaron) | `alElegir = vi.fn()` en `SelectorDeFechaDeCita.test.tsx`; la base de datos en `repositorioPreguntas.test.ts`, que comprueba que los textos van como parámetros y no pegados al SQL |
| **Stub + spy** | El repositorio de bloqueos en `ConsultarSalon.test.ts`: devuelve bloqueos y comprueba que se consultó solo el plazo |
| **Fake** (implementación simple que funciona) | Repositorios en memoria en `app.test.ts`; la API falsa con `page.route` en la prueba E2E |

Los datos de prueba del frontend se arman con un **Test Data Builder** (`test/compartido/datosDePrueba.ts`): cada prueba cambia solo el dato que le importa.

### TDD

Los días libres en el calendario se hicieron con **Red → Green → Refactor** ([PR #2](https://github.com/WalterLopez2/beautySalon/pull/2)): primero las pruebas fallando, después el código mínimo y al final la limpieza, con un commit por paso.

Cada funcionalidad del backend que vino después siguió el mismo orden, y se ve en el historial como un commit `test:` (🔴) seguido de uno `feat:` (🟢):

| Funcionalidad | PR | Lo que las pruebas exigieron antes del código |
|---|---|---|
| Nuestra esencia | [#5](https://github.com/WalterLopez2/beautySalon/pull/5) | Máximo 1500 letras; vacía se guarda como `null` |
| Dirección y redes | [#6](https://github.com/WalterLopez2/beautySalon/pull/6) | Quitar el `@`; rechazar enlaces y `javascript:` |
| Preguntas frecuentes | [#7](https://github.com/WalterLopez2/beautySalon/pull/7) | Máximo 30; un orden incompleto no se guarda |
| Logo | [#8](https://github.com/WalterLopez2/beautySalon/pull/8) | Reconocer el tipo por su firma; rechazar SVG, HTML disfrazado y más de 300 KB |
| Google Calendar | [#10](https://github.com/WalterLopez2/beautySalon/pull/10) | `GET /salon` publica la zona horaria del salón |
| Agenda del mes | [#11](https://github.com/WalterLopez2/beautySalon/pull/11) | Contar las citas de cada día sin las canceladas ni vencidas; el resumen del mes no suma los días de relleno |

### ¿Las pruebas detectan errores de verdad?

Después de cada 🟢 se rompe el código a propósito (un `>=` por `>`, una condición borrada) y se comprueba que alguna prueba falle. Si ninguna falla, puede pasar una de dos cosas:

- **Falta una prueba:** se agrega. Pasó en `instanteEnZona` (`frontend/src/compartido/utils/zonaHoraria.ts`): la segunda corrección de la zona horaria se podía borrar sin que nada fallara, porque solo importa el día en que una zona cambia al horario de verano. Se agregó una prueba con ese día real (8 de marzo de 2026 en Nueva York) y desde entonces borrarla la hace fallar.
- **La línea sobraba:** es un *mutante equivalente*, un cambio que no altera el resultado. Pasó en `validarOrden` (`backend/src/compartido/dominio/preguntasFrecuentes.ts`): revisar que no hubiera preguntas repetidas no hacía falta, porque si las dos listas tienen el mismo largo y están todas las preguntas, no puede sobrar ni repetirse ninguna. Se borró esa línea y el código quedó más simple.

### Por qué importa: el caso Knight Capital

En 2012, Knight Capital perdió 440 millones de dólares en 45 minutos: un servidor quedó con código viejo sin usar que se reactivó con una bandera reutilizada, y no había pruebas ni un proceso que lo detectara. En este proyecto:

- **No se deja código muerto:** se borra lo que nadie usa (YAGNI), así no hay nada viejo que pueda reactivarse.
- **Una regla vive en un solo lugar:** por ejemplo, el plazo de reserva solo está en `PlazoDeReserva`; si existieran dos copias, una podría quedar desactualizada.
- **El CI bloquea lo que falla:** en cada push y pull request corren la revisión de secretos, las pruebas del backend y del frontend, el lint, el build y la prueba E2E. Nada roto llega a `main`.
- **Las pruebas se comprobaron rompiendo el código a propósito:** si un cambio no hace fallar ninguna prueba, falta una prueba.

## En producción

Todo el detalle está en [`docs/despliegue.md`](docs/despliegue.md). Lo esencial:

- **Un solo servicio en Render:** la API también sirve la página, así comparten dominio (lo pide la cookie de sesión) y hay un solo proxy delante (`PROXIES_DE_CONFIANZA=1`), para que los límites por IP vean la IP real.
- **Solo HTTPS:** HTTP redirige a HTTPS, la API exige `SOLO_HTTPS=true` en producción (sin eso no arranca) y manda HSTS.
- **Base en Neon con SSL** y el certificado verificado (`DB_SSL=true`): los datos de las clientas viajan cifrados.
- **Migraciones al arrancar:** si una falla, la API no arranca y queda la versión anterior.
- **Deploy solo con el CI en verde** (`autoDeployTrigger: checksPass` en `render.yaml`).
- **Secretos fuera del repo:** los de Neon se cargan a mano en Render y `TOKEN_SECRETO` lo genera Render.
- **La página:** CSP en `index.html` y `panel.html`, `frame-ancestors 'none'` y `X-Frame-Options: DENY` desde el servidor, 404 real para lo que no existe, `robots.txt` que no indexa `/panel` ni `/api/`, y un service worker que **nunca** guarda nada de `/api`.

## Autor

Walter López, estudiante de Ingeniería en Software, CEUTEC.
