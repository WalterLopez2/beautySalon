# Despliegue

El salón está publicado en **https://beautysalon-ihkb.onrender.com**.

| Dirección | Qué es |
|---|---|
| [`/`](https://beautysalon-ihkb.onrender.com/) | Página pública de la clienta |
| [`/panel`](https://beautysalon-ihkb.onrender.com/panel) | Panel de la dueña (pide usuario y contraseña) |
| [`/api/salud`](https://beautysalon-ihkb.onrender.com/api/salud) | Chequeo de salud: `200 {"estado":"ok"}` si la base responde; `503 {"estado":"sin-base-de-datos"}` si no responde en 5 s |

## Cómo está armado

```mermaid
flowchart LR
  persona["Clienta / Dueña"] -- HTTPS --> render["Proxy de Render<br/>(certificado, HTTP a HTTPS)"]
  render --> contenedor["Contenedor único<br/>backend/Dockerfile"]
  contenedor -- "/api/*" --> api["API (Express)"]
  contenedor -- "lo demás" --> pagina["Página (build de Vite)"]
  api -- "SSL, certificado verificado" --> neon[("Neon<br/>PostgreSQL")]
```

- **Un solo servicio:** la API también sirve la página. Así hay **un solo proxy** delante (`PROXIES_DE_CONFIANZA=1`) y la IP real de cada persona llega bien a los límites de intentos. La página y la API comparten dominio, como pide la cookie de sesión ([ADR-002](adr/ADR-002-auth.md)).
- **Base de datos en Neon**, en la misma región que Render (us-east-1). Neon no vence en el plan gratis, a diferencia de la base gratis de Render, que se borra a los 30 días.
- **Migraciones al arrancar:** el contenedor corre el Migrador (solo aplica lo que falta) y, **solo si sale bien**, levanta la API. Si una migración falla, la API no arranca y Render sigue con la versión anterior.

## Cuándo se despliega

```
push a main → CI de GitHub Actions → todos los checks en verde → Render construye la imagen → chequeo de /api/salud → Live
```

Lo define [`render.yaml`](../render.yaml) con `autoDeployTrigger: checksPass`: **nada que falle en el CI llega a producción**. Antes de desplegar, el CI ya levantó la misma imagen en modo producción y comprobó que sirve la página, que las migraciones corren y que sin HTTPS no responde datos.

## Observabilidad

- **Salud de verdad:** `/api/salud` hace `SELECT 1` en Neon. Si la base no responde en 5 segundos contesta **503**, sin decir el motivo (podría mostrar datos de la conexión). Render ve el 503: no da por bueno un deploy nuevo y reinicia el servicio si queda así. El Docker `HEALTHCHECK` y el CI usan la misma ruta.
- **Una línea por pedido** en *Logs* de Render, en JSON, para filtrar errores (`"codigo":500`) o pedidos lentos:

  ```json
  {"metodo":"GET","ruta":"/api/citas/agenda","codigo":200,"duracionMs":38}
  ```

  A propósito **no guarda datos personales**: ni el cuerpo (teléfonos, nombres, contraseñas), ni la query, ni las cookies, ni la IP. La ruta se recorta a 200 caracteres y las revisiones de salud que salen bien no se registran (Render las hace a cada rato).
- Los errores inesperados (500) dejan **una línea JSON** en los mismos Logs, sin datos de las clientas. A la persona solo se le muestra un mensaje genérico:
  ```
  {"nivel":"error","metodo":"POST","ruta":"/api/citas","tipo":"DatabaseError","codigo":"23505","restriccion":"clientes_telefono_unico","tabla":"clientes"}
  ```
  De un error de PostgreSQL se guarda solo el código, la restricción y la tabla: su mensaje y su `detail` pueden traer el valor que falló (por ejemplo, un teléfono). De un error del código se guardan el tipo, el mensaje (hasta 300 caracteres) y hasta 5 líneas de dónde pasó.

## Secretos

Ninguno está en el repositorio:

| Variable | Dónde vive |
|---|---|
| `DB_HOST`, `DB_NAME` | Se pegaron a mano en Render (`sync: false`) desde Neon |
| `DB_USER`, `DB_PASSWORD` | El usuario de la API (`api_del_salon`). La contraseña la inventó `pnpm crear-usuario-api` y se pegó en Render |
| `MIGRACIONES_DB_USER`, `MIGRACIONES_DB_PASSWORD` | El dueño de las tablas (`neondb_owner`), solo para las migraciones |
| `TOKEN_SECRETO` | Lo generó Render (`generateValue`): nadie lo llegó a ver |
| `SOLO_HTTPS`, `DB_SSL` | En `render.yaml`: no son secretos |

Si un secreto se filtra, se cambia en su origen y se vuelve a desplegar:
- `neondb_owner`: Neon → *Reset password*, y se pega en `MIGRACIONES_DB_PASSWORD`.
- `api_del_salon`: se corre otra vez `pnpm crear-usuario-api api_del_salon` (le da una contraseña nueva) y se pega en `DB_PASSWORD`.
- `TOKEN_SECRETO`: Render → *Environment* → *Generate*. Cierra todas las sesiones de la dueña.

## Dos usuarios en la base

La API **no** entra con el dueño de las tablas. En Neon, `neondb_owner` tiene `BYPASSRLS`: con él, las políticas RLS existirían pero no frenarían nada (lo mostró `pnpm exportar-esquema`). Por eso hay dos usuarios:

| | `neondb_owner` (migraciones) | `api_del_salon` (la API) |
|---|---|---|
| Variables en Render | `MIGRACIONES_DB_USER`, `MIGRACIONES_DB_PASSWORD` | `DB_USER`, `DB_PASSWORD` |
| Cuándo entra | Al arrancar, para aplicar las migraciones que falten | Siempre, para atender cada pedido |
| Crear, cambiar o borrar tablas | Sí | No |
| Saltarse RLS | Sí (`BYPASSRLS`) | No |
| Borrar citas o cuentas | — | No: no tiene permiso de `DELETE` y además RLS lo impide |
| Borrar bloqueos, preguntas, horario, logo | — | Sí, la dueña los quita desde el panel |

Los permisos de la API viven en el grupo `salon_api` (migración `013_usuario_de_la_api.sql`), que no tiene contraseña. `api_del_salon` solo pertenece a ese grupo. Lo prueba el CI contra un PostgreSQL de verdad (`backend/test/sql/usuario-de-la-api.sql`), y la imagen de producción del CI arranca igual que en Render: migraciones con el dueño y API con su usuario.

**Crear el usuario (o darle una contraseña nueva).** En una ventana nueva de CMD, entrando con el dueño:

```
set DB_HOST=el-host-de-neon
set DB_NAME=neondb
set DB_USER=neondb_owner
set DB_PASSWORD=la-contrasena-de-neondb_owner
set DB_SSL=true
pnpm crear-usuario-api api_del_salon
```

La contraseña nueva aparece una sola vez: se pega en `DB_PASSWORD` de Render y se cierra la ventana. El script se niega a tocar al usuario con el que se entró y, al final, comprueba que el usuario nuevo no se salta RLS.

**Comprobarlo.** Con `DB_USER=api_del_salon` y su contraseña, `pnpm exportar-esquema` debe decir: `RLS se le aplica a api_del_salon: las politicas lo frenan.`

**Volver atrás.** Si algo falla, en Render se pone `DB_USER` = `neondb_owner` con su contraseña y se guarda: todo vuelve a funcionar como antes, sin la protección extra.

## Crear o cambiar la cuenta de la dueña en producción

Render gratis no tiene consola: la cuenta se crea desde una computadora con el proyecto. En una ventana **nueva** de CMD, dentro de la carpeta `beautySalon` (las variables de `set` tienen prioridad sobre `backend/.env` y desaparecen al cerrar la ventana):

```
set DB_HOST=el-host-de-neon
set DB_NAME=neondb
set DB_USER=neondb_owner
set DB_PASSWORD=la-contrasena-de-neon
set DB_SSL=true
set DUENA_CONTRASENA=una-contrasena-de-10-o-mas
pnpm crear-duena usuario Nombre
```

Sin `<` ni `>`, sin comillas y sin espacios alrededor del `=`. Al terminar, cerrar la ventana.

## Plan gratis: qué tener en cuenta

- El servicio **se duerme tras 15 minutos sin visitas**: la primera visita después tarda entre 30 y 50 segundos. Para el salón real convendría el plan pago.
- Neon también apaga la base cuando no se usa y la enciende sola en el siguiente pedido (unos segundos).

## Probarlo en tu computadora igual que en producción

Con Docker:

```bash
cp .env.example .env      # y completar las claves
docker compose up --build # http://localhost:8080
```

El CI hace lo mismo en cada pull request.
