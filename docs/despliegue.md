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
- Los errores inesperados (500) se registran completos solo en el servidor; a la persona se le muestra un mensaje genérico.

## Secretos

Ninguno está en el repositorio:

| Variable | Dónde vive |
|---|---|
| `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Se pegaron a mano en Render (`sync: false`) desde Neon |
| `TOKEN_SECRETO` | Lo generó Render (`generateValue`): nadie lo llegó a ver |
| `SOLO_HTTPS`, `DB_SSL` | En `render.yaml`: no son secretos |

Si un secreto se filtra, se cambia en su origen (Neon: *Reset password*; Render: *Environment*) y se vuelve a desplegar.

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
