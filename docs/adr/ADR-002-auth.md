# ADR-002: Sesión de la dueña con un token firmado en una cookie HttpOnly, sin cuentas para las clientas

- **Estado:** Aceptada
- **Fecha:** 2026-11
- **Relacionada:** [Arquitectura](../arquitectura.md), [ADR-001](ADR-001-persistencia.md)

## Contexto

El sistema tiene dos tipos de personas con necesidades opuestas:

- **La dueña** ve todo: los nombres y teléfonos de sus clientas, la agenda, los ingresos y la configuración del negocio. Si alguien entra a su panel, ve datos personales y puede cancelar citas o cambiar precios.
- **Las clientas** solo quieren reservar rápido desde el celular. Pedirles crear una cuenta con contraseña haría que muchas no terminen la reserva y llamen por teléfono, que es justo lo que el sistema quiere evitar.

Además, la aplicación es una página de React. Si guarda el token en `localStorage`, cualquier script que logre ejecutarse en la página (por ejemplo, por una dependencia comprometida) lo puede leer y mandar a otro servidor.

Opciones evaluadas:

| Opción | A favor | En contra |
|---|---|---|
| **JWT en `localStorage`** + encabezado `Authorization` | Muy común, fácil de usar desde React | Cualquier script de la página puede leer el token. Revocarlo antes de que venza exige una lista negra |
| **Proveedor externo** (Auth0, Firebase Auth) | No se escribe código de contraseñas | Depende de un tercero y de su cuenta. Es demasiado para **una sola usuaria** |
| **Token firmado en cookie HttpOnly** + versión de sesión en la base | El JavaScript de la página no puede leerlo. Se revoca subiendo un número | Hay que escribirlo con cuidado. API y página deben estar en el mismo dominio |

## Decisión

**La dueña inicia sesión con usuario y contraseña. La sesión es un token firmado con HMAC-SHA256 que viaja en una cookie `HttpOnly`, `Secure` y `SameSite=Strict`, limitada a la ruta del panel. Las clientas no tienen cuenta: al reservar reciben un código de consulta.**

Del lado de la dueña:

- **Contraseña con `scrypt`** (incluido en Node, sin dependencias). Se guarda `scrypt$<sal>$<hash>`, nunca la contraseña, y se compara con `timingSafeEqual`.
- **Token `<contenido>.<firma>`**: lleva el id, la versión de sesión y el vencimiento (12 horas por defecto, configurable). Sin la clave del servidor nadie puede fabricar uno ni alargar el vencimiento.
- **Cerrar sesión o cambiar la contraseña sube `version_sesion`** en la base, y todos los tokens viejos dejan de servir al instante, sin lista negra.
- **Toda ruta del panel está detrás de `requiereSesion`** (401 sin sesión) y de `protegerContraCsrf`: los pedidos que cambian algo deben traer el encabezado `X-Salon-Peticion`, que otro sitio no puede agregar porque la API no habilita CORS.
- **Contra fuerza bruta**: 5 intentos por usuario e IP y 20 por IP cada 15 minutos. El mensaje y el tiempo de respuesta son iguales si el usuario no existe o si la contraseña está mal, así nadie averigua qué usuarios existen.

Del lado de la clienta:

- **Código de consulta** de 10 caracteres (31¹⁰ ≈ 8 × 10¹⁴ combinaciones, sin letras que se confundan al dictarlas). Con su teléfono más ese código ve **solo esa cita**. En la base se guarda el hash SHA-256, no el código.
- El código **nunca** va en el enlace de Google Calendar ni en el archivo `.ics`, porque los calendarios se comparten y se sincronizan.

## Consecuencias

**Positivas**

- Un script inyectado en la página **no puede leer la sesión**: la cookie es `HttpOnly`.
- Revocar es inmediato y barato: subir un número en la base.
- Las clientas reservan en segundos, sin crear cuenta ni recordar contraseñas.
- La frontera entre las dos caras está probada: sin sesión, toda ruta de `/api/panel` responde 401, y una ruta del panel no existe fuera de `/panel` (404).
- Sin dependencias externas de autenticación: nada que pagar, configurar ni que deje de funcionar si un tercero cambia sus condiciones.

**Negativas (lo que sacrificamos)**

- **Mismo dominio obligatorio**: la página y la API deben servirse juntas (la API bajo `/api`, con un proxy). No se puede poner la API en otro dominio sin cambiar esta decisión.
- **Código de seguridad propio**: firmar, verificar y limitar intentos lo escribimos nosotros, así que necesita pruebas y revisión cuidadosas.
- **Sin recuperar la contraseña por correo**: si la dueña la olvida, se restablece desde el servidor con `pnpm crear-duena`.
- **La clienta que pierde su código** no puede ver su cita en línea: tiene que llamar al salón.
- Cada pedido del panel consulta la versión de sesión en la base: es un poco más de trabajo que un JWT que se verifica solo, a cambio de poder revocarlo.
