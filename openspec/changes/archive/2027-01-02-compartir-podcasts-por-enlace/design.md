# Design

## Context

Motivación y alcance en `proposal.md`; comportamiento exigido en `specs/`. Lo que condiciona el diseño:

- El catálogo (`podcasts`, `podcast_episodes`) es global, y cualquier usuario con sesión ya puede consultar cualquier podcast por su id. Compartir no amplía lo que puede ver quien comparte.
- El audio pasa por `proxyEpisodeAudio` (`routes/podcasts.ts`), con firmas HMAC ligadas a un usuario y 6 h de vida, que no se pueden revocar una a una.
- `PodcastSummary` incluye `feedUrl` y `link`: no sirve tal cual como vista pública.
- El reproductor de la web (`stores/player.ts`) publica cola, progreso y episodio actual con la sesión del usuario.
- El HTML lo entrega `serveFrontend` (`app.ts`), igual para todas las rutas, y el Service Worker responde las navegaciones desde caché.
- No hay limitación de peticiones ni `trust proxy` en la API.
- El proyecto usa SQLite (better-sqlite3) con migraciones Drizzle sin marcha atrás; la reversión se documenta a mano.

### Cómo lo hacen otras aplicaciones

| Aplicación | Enlace | Caducidad | Control y seguridad |
|---|---|---|---|
| [Pocket Casts](https://support.pocketcasts.com/knowledge-base/sharing-podcasts-and-episodes/) | `pca.st/` y cadena aleatoria; se escucha sin la app; `?t=` para el momento | No documentada | No permite compartir podcasts privados |
| [Spotify](https://www.engadget.com/spotify-podcasts-timestamp-sharing-142008057.html) | Enlace al episodio, con opción de momento actual | No documentada en lo consultado | Catálogo público |
| [Navidrome](https://www.navidrome.org/docs/usage/features/sharing/) (autoalojado) | `/share/<id>`, sin cuenta y con vista previa en chats | 1 año por defecto, configurable | Cada usuario gestiona los suyos; interruptor global |
| [Audiobookshelf](https://audiobookshelf.org/guides/media-item-shares) (autoalojado) | `/share/<slug>`, sin cuenta y con `?t=` | Se elige al crear | Solo administradores; no guarda el progreso en el servidor |

Las plataformas comerciales enlazan contenido ya público. TolochaRadio se parece a las autoalojadas: el enlace abre una puerta a un servidor personal, así que necesita caducidad, retirada e interruptor. Las [recomendaciones del W3C TAG](https://www.w3.org/2001/tag/doc/capability-urls) para URLs que dan acceso por sí mismas piden HTTPS, al menos 120 bits de aleatoriedad, caducidad, revocación individual y evitar fugas por `Referer`.

## Goals / Non-Goals

**Goals:**

- Que la retirada surta efecto en la siguiente petición.
- Un único mecanismo para la web, la PWA, el escritorio y la app Android.
- No tocar los tokens de reproducción ni el reproductor actuales.

**Non-Goals:**

- Impedir que el receptor reenvíe el enlace o grabe el audio.
- Abrir los enlaces directamente en la app Android: cada servidor tiene su dominio y eso se decide en el proyecto de la app.
- Limitación general de peticiones en la API.

## Decisions

### 1. Token aleatorio en base de datos, no una firma

Se reutilizan `generateToken()` (48 bytes) y `hashToken()` (SHA-256) de `lib/token.ts`, como en los tokens de refresco.

Tabla `podcast_shares`: `id`, `user_id` (FK, borrado en cascada), `kind` (`episode` | `podcast`), `podcast_id` (FK, cascada), `episode_id` (FK, cascada, nulo en enlaces de podcast), `token_hash` (único), `expires_at`, `created_at`. Índices por usuario, por episodio y por caducidad. `podcast_id` se rellena siempre.

- *Alternativa: URL firmada como las de reproducción.* No necesita tabla, pero no se puede retirar ni listar, y cambiar el secreto JWT rompería todos los enlaces.
- *Alternativa: guardar el token en claro para volver a copiarlo.* Una copia de la base de datos daría acceso a todos los enlaces. A cambio, el enlace solo se ve al crearlo; si se pierde, se crea otro.

### 2. Retirar borra la fila

No hace falta conservar un estado «retirado», y facilita la respuesta uniforme `404`. Las filas caducadas se ignoran siempre al leer y se eliminan al crear un enlace, sin otro temporizador. El límite de 100 se comprueba en la misma transacción que la inserción.

### 3. El audio se pide con el propio token del enlace

`/api/v1/shares/:token/episodes/:episodeId/stream` valida el enlace en cada petición, incluidas las de rango.

- *Alternativa: canjear el token por una URL firmada de 6 h.* Añade un paso y deja el audio accesible horas después de retirar el enlace.

Una transmisión ya abierta termina su respuesta; lo que se corta es la siguiente petición.

La parte de `proxyEpisodeAudio` posterior a la validación se extrae a una función común que recibe el episodio y las opciones. Las rutas actuales conservan su comportamiento y sus pruebas. El enlace compartido fuerza el proxy, porque un `302` revelaría la URL original, que en feeds de pago puede llevar un secreto. También fuerza `private, no-store`, para que un proxy intermedio no siga sirviendo el audio de un enlace retirado.

El origen decide el `Content-Type`, y un feed malicioso podría apuntar a HTML. `Content-Security-Policy: sandbox` y `nosniff` evitan que se ejecute con el origen de TolochaRadio.

### 4. Rutas

- Gestión: `/api/v1/podcasts/shares`, montada **antes** de `podcastsRouter`, cuya ruta `/podcasts/:podcastId` la capturaría.
- Pública: `/api/v1/shares/:token`, separada para que sea evidente qué es anónimo. Ninguna de sus rutas usa `requireAuth`.

La vista pública se construye campo a campo con tipos propios, no quitando campos a `PodcastSummary`: así un campo nuevo no se publica por descuido.

La creación devuelve `path` y no una URL absoluta, porque el servidor no conoce su dirección pública. La web antepone `window.location.origin`, y la app, la URL del servidor que tenga configurada.

### 5. `?t=` en la URL, no en la base de datos

Es la convención de Pocket Casts y Audiobookshelf. No concede acceso, así que no necesita guardarse ni protegerse.

### 6. Página pública independiente

`/compartido/:token` queda fuera de `AppShell` y usa un `<audio controls>` propio.

- *Alternativa: reutilizar `stores/player.ts`.* Habría que condicionar todos sus envíos a si hay sesión, y un usuario que abriera un enlace ajeno alteraría su cola.

`EpisodeDetailBody` y `PodcastCover` muestran la descripción como texto y cargan imágenes sin `Referer`; se reutilizan si encajan con los tipos públicos. La página no enlaza a sitios externos.

### 7. HTML con cabeceras y vista previa

Un manejador `GET /compartido/:token`, anterior a `serveFrontend`, lee `index.html`, inserta los metadatos Open Graph con escape HTML y añade las cabeceras. Solo usa imágenes `http(s)`. En el Service Worker, `/compartido/` se añade a `navigateFallbackDenylist`; si no, quien tenga la PWA recibiría el HTML cacheado sin cabeceras.

No se añade `Disallow` en `robots.txt`: un buscador que no puede leer la página tampoco ve el `noindex`.

### 8. Compartir en dos pasos

El diálogo crea primero el enlace y después ofrece «Compartir…» (`navigator.share`) y «Copiar enlace». Los navegadores exigen un gesto reciente del usuario para abrir el menú del sistema; encadenarlo tras una petición de red puede fallar. Cerrar el menú produce `AbortError`, que se ignora.

### 9. Valores por defecto

30 días cubren «te paso esto para que lo escuches» sin dejar puertas abiertas un año. La web ofrece 1, 7, 30 y 90 días; la API admite hasta 365. Los límites son constantes en `Config`, como los de las listas. Solo `PODCAST_SHARING_ENABLED` (activada por defecto) es variable de entorno.

### 10. Límite de 10 transmisiones por enlace

Un contador en memoria por enlace acota el coste de un enlace que se difunda demasiado. Basta con memoria porque hay un solo proceso. No se limita por IP: sin `trust proxy`, tras un proxy inverso todos los visitantes comparten IP. La enumeración de tokens no es viable con 384 bits.

## Risks / Trade-offs

- [El enlace se reenvía a terceros] → Aviso en el diálogo, caducidad obligatoria y retirada individual.
- [Un usuario comparte un podcast de pago con feed privado] → Nunca se publican las URLs originales, pero el contenido sí se escucha. Pocket Casts lo bloquea; aquí no hay forma fiable de detectarlo, y la responsabilidad es de quien comparte.
- [El token queda en los registros del proxy inverso y en el historial] → La caducidad y la retirada acotan el daño. La API no registra URLs.
- [Consumo de ancho de banda anónimo] → Límite por enlace e interruptor global. Un mismo usuario con 100 enlaces aún podría superar lo razonable.
- [Servidor en `localhost`, en red local o sin HTTPS] → El enlace solo funciona donde se alcance el servidor. Se documenta en `docs/uso.md`.
- [Un cliente con varias conexiones ocupa varias plazas] → El margen de 10 lo absorbe, y las plazas se liberan al cerrar.
- [La extracción del proxy rompe la reproducción actual] → Se hace en una tarea propia, con las pruebas existentes de streaming y descarga sin cambios.

## Migration Plan

1. La migración solo añade la tabla `podcast_shares` y sus índices; se aplica al arrancar.
2. Tras desplegar, la función queda activa. Para publicarla apagada: `PODCAST_SHARING_ENABLED=false`.
3. Reversión: volver a la imagen anterior, que ignora la tabla. Para eliminarla, `DROP TABLE podcast_shares;`. Solo se pierden los enlaces.
