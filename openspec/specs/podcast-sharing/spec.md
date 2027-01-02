# podcast-sharing Specification

## Purpose

Permitir que un usuario comparta un episodio o un podcast mediante un enlace que caduca y se puede retirar, y que quien lo reciba lo escuche sin cuenta y sin acceder a nada más del servidor.

## Requirements

### Requirement: Creación de enlaces compartidos
`POST /api/v1/podcasts/shares` SHALL crear, para un usuario autenticado, un enlace a un episodio (`episodeId`) o a un podcast (`podcastId`), exactamente uno de los dos. SHALL responder `201` con los datos del enlace, su `token` y su ruta relativa `path` (`/compartido/<token>`), con `Cache-Control: no-store`. Cada petición SHALL crear un enlace distinto.

#### Scenario: Compartir un episodio
- **WHEN** un usuario autenticado envía `{ "episodeId": 42 }` y el episodio existe
- **THEN** recibe `201` con `share.kind: "episode"`, `share.expiresAt`, `token` y `path: "/compartido/<token>"`

#### Scenario: Compartir un podcast
- **WHEN** un usuario autenticado envía `{ "podcastId": 7 }` y el podcast existe
- **THEN** recibe `201` con `share.kind: "podcast"`

#### Scenario: Dos enlaces al mismo contenido
- **WHEN** el usuario comparte dos veces el mismo episodio
- **THEN** obtiene dos enlaces con tokens distintos, que se pueden retirar por separado

#### Scenario: Destino ausente o ambiguo
- **WHEN** la petición no indica destino o indica `episodeId` y `podcastId` a la vez
- **THEN** recibe `422` con código `VALIDATION_ERROR` y no se crea ningún enlace

#### Scenario: Contenido inexistente
- **WHEN** el episodio o el podcast no existe
- **THEN** recibe `404` con código `EPISODE_NOT_FOUND` o `PODCAST_NOT_FOUND`

#### Scenario: Sin sesión
- **WHEN** se intenta crear un enlace sin autenticación
- **THEN** recibe `401` y no se crea ningún enlace

### Requirement: Caducidad obligatoria
Todo enlace SHALL caducar. La creación SHALL aceptar `expiresInDays`, entero entre 1 y 365, y SHALL usar 30 días si no se indica. NO SHALL existir una opción sin caducidad.

#### Scenario: Caducidad por defecto
- **WHEN** se crea un enlace sin `expiresInDays`
- **THEN** `expiresAt` corresponde a 30 días después de la creación

#### Scenario: Caducidad elegida
- **WHEN** se crea un enlace con `expiresInDays: 7`
- **THEN** `expiresAt` corresponde a 7 días después de la creación

#### Scenario: Caducidad fuera de rango
- **WHEN** se envía `expiresInDays` con `0`, `366` o `null`
- **THEN** recibe `422` con código `VALIDATION_ERROR`

### Requirement: Límite de enlaces activos
Cada usuario SHALL poder tener como máximo 100 enlaces vigentes. Los caducados NO SHALL contar para el límite.

#### Scenario: Límite alcanzado
- **WHEN** un usuario con 100 enlaces vigentes crea otro
- **THEN** recibe `409` con código `SHARE_LIMIT_REACHED`

#### Scenario: Hueco liberado por caducidad
- **WHEN** uno de esos 100 enlaces ya ha caducado
- **THEN** la creación de uno nuevo responde `201`

### Requirement: Secreto del enlace
El token SHALL generarse con un generador criptográfico y al menos 128 bits de entropía, sin contener identificadores de usuario ni de contenido. El servidor SHALL guardar solo un resumen criptográfico del token y SHALL entregarlo únicamente en la respuesta de creación.

#### Scenario: Almacenamiento
- **WHEN** se crea un enlace
- **THEN** la base de datos contiene el resumen del token y no el token

#### Scenario: Listado sin secretos
- **WHEN** el usuario consulta sus enlaces
- **THEN** la respuesta no incluye el token ni su resumen

### Requirement: Gestión de los enlaces propios
`GET /api/v1/podcasts/shares` SHALL devolver los enlaces vigentes del usuario, del más reciente al más antiguo, con tipo, títulos, fecha de creación y caducidad. `DELETE /api/v1/podcasts/shares/:shareId` SHALL retirar un enlace propio de forma definitiva.

#### Scenario: Consulta de enlaces propios
- **WHEN** un usuario con enlaces vigentes y caducados consulta el listado
- **THEN** recibe solo los suyos vigentes, primero el más reciente

#### Scenario: Retirar un enlace
- **WHEN** el usuario retira uno de sus enlaces
- **THEN** recibe `200`, el enlace desaparece del listado y las peticiones posteriores con su token responden `404`

#### Scenario: Enlace de otro usuario
- **WHEN** un usuario intenta retirar un enlace que no es suyo
- **THEN** recibe `404` con código `SHARE_NOT_FOUND` y el enlace sigue funcionando

#### Scenario: Cuenta eliminada
- **WHEN** se elimina el usuario que creó un enlace
- **THEN** el enlace deja de funcionar

### Requirement: Consulta pública del contenido compartido
`GET /api/v1/shares/:token` SHALL devolver sin autenticación el tipo de enlace, su caducidad, la ficha pública del podcast y, en enlaces de episodio, la del episodio. En enlaces de podcast, `GET /api/v1/shares/:token/episodes` SHALL devolver sus episodios activos, del más reciente al más antiguo, paginados con `offset` y `limit`.

#### Scenario: Abrir un enlace de episodio
- **WHEN** alguien sin cuenta consulta un token de episodio vigente
- **THEN** recibe `200` con `kind: "episode"`, el episodio y el podcast al que pertenece

#### Scenario: Abrir un enlace de podcast
- **WHEN** alguien sin cuenta consulta los episodios de un token de podcast vigente
- **THEN** recibe `200` con los episodios activos y `{ offset, limit, hasMore }`

#### Scenario: Episodio publicado después de compartir
- **WHEN** el podcast compartido incorpora un episodio nuevo
- **THEN** el episodio aparece en el enlace ya existente

#### Scenario: Listado desde un enlace de episodio
- **WHEN** se piden los episodios con un token de episodio
- **THEN** recibe `404` con código `SHARE_NOT_FOUND`

### Requirement: Alcance limitado del enlace
Un token SHALL dar acceso de solo lectura exclusivamente a su episodio o a los episodios activos de su podcast. NO SHALL servir como credencial en ningún otro endpoint.

#### Scenario: Otro episodio con un enlace de episodio
- **WHEN** se pide el audio de otro episodio del mismo podcast con un token de episodio
- **THEN** recibe `404` con código `SHARE_NOT_FOUND` sin conexión al origen

#### Scenario: Episodio de otro podcast
- **WHEN** se pide el audio de un episodio ajeno al podcast compartido
- **THEN** recibe `404` con código `SHARE_NOT_FOUND` sin conexión al origen

#### Scenario: Token usado como credencial
- **WHEN** se envía el token como `Bearer` a un endpoint autenticado
- **THEN** recibe `401`

### Requirement: Privacidad de las respuestas públicas
Las respuestas públicas NO SHALL incluir datos de quien comparte, ni progreso o favoritos, ni la URL del feed, la del audio original o la del sitio web del podcast. Usar un enlace NO SHALL modificar el progreso, el historial, la cola ni las estadísticas de ningún usuario.

#### Scenario: Ficha pública sin datos reservados
- **WHEN** se consulta un enlace de un podcast cuyo feed lleva un secreto en la URL
- **THEN** ninguna respuesta pública contiene la URL del feed, la del audio original, la del sitio web ni datos del usuario

#### Scenario: Escucha anónima
- **WHEN** alguien escucha un episodio desde un enlace
- **THEN** el progreso y las estadísticas de quien lo compartió no cambian

### Requirement: Audio a través del enlace
`GET` y `HEAD /api/v1/shares/:token/episodes/:episodeId/stream` SHALL servir el audio sin autenticación y con soporte de `Range`. SHALL usar siempre el proxy de la API, aunque `PODCAST_STREAM_MODE=redirect`, y responder con `Cache-Control: private, no-store`. SHALL comprobar la vigencia del enlace en cada petición.

#### Scenario: Reproducción con rango
- **WHEN** se pide el audio compartido con `Range: bytes=0-1023`
- **THEN** recibe `206` con `Content-Range` y `Cache-Control: private, no-store`

#### Scenario: Servidor en modo redirect
- **WHEN** el servidor usa `PODCAST_STREAM_MODE=redirect`
- **THEN** el audio compartido se sirve por el proxy, sin un `302` que revele la URL original

#### Scenario: Enlace retirado durante la escucha
- **WHEN** el enlace se retira y el reproductor pide otro rango
- **THEN** recibe `404` con código `SHARE_NOT_FOUND`

#### Scenario: Origen que responde HTML
- **WHEN** el origen del audio responde con una página HTML
- **THEN** la respuesta lleva `Content-Security-Policy: sandbox` y `X-Content-Type-Options: nosniff`, de modo que no ejecuta código en el dominio de TolochaRadio

#### Scenario: Origen no disponible
- **WHEN** el servidor de origen falla
- **THEN** recibe `503` con código `STREAM_UNAVAILABLE`

### Requirement: Respuesta uniforme ante enlaces no válidos
Los endpoints públicos SHALL responder igual, `404` con código `SHARE_NOT_FOUND`, cuando el token sea desconocido, esté mal formado, haya caducado o se haya retirado.

#### Scenario: Token caducado o desconocido
- **WHEN** se consulta un token caducado y otro que nunca existió
- **THEN** ambas respuestas tienen el mismo estado, código y mensaje

### Requirement: Contención del uso anónimo
El servidor SHALL limitar a 10 las transmisiones de audio simultáneas de cada enlace y SHALL liberar la plaza cuando la transmisión termine o se interrumpa.

#### Scenario: Enlace con demasiadas transmisiones
- **WHEN** un enlace tiene 10 transmisiones abiertas y llega otra
- **THEN** esta recibe `429` con código `SHARE_BUSY` y `Retry-After`, sin conexión al origen

#### Scenario: Plaza liberada
- **WHEN** una de esas transmisiones se cierra
- **THEN** la siguiente petición se atiende

### Requirement: Desactivación por el administrador
Con `PODCAST_SHARING_ENABLED=false`, los endpoints de gestión y los públicos SHALL responder `403` con código `SHARING_DISABLED`, y la web NO SHALL mostrar acciones de compartir. Con los podcasts deshabilitados SHALL responder `403` con código `PODCASTS_DISABLED`.

#### Scenario: Función desactivada con enlaces existentes
- **WHEN** el administrador desactiva la función y alguien abre un enlace vigente
- **THEN** recibe `403` con código `SHARING_DISABLED`

#### Scenario: Función reactivada
- **WHEN** el administrador vuelve a activarla
- **THEN** los enlaces no caducados funcionan de nuevo

#### Scenario: Podcasts deshabilitados
- **WHEN** el servidor tiene `PODCASTS_ENABLED=false`
- **THEN** los endpoints de enlaces responden `403` con código `PODCASTS_DISABLED`

### Requirement: Página pública del enlace
La web SHALL mostrar `/compartido/:token` sin sesión y sin la navegación de la aplicación: portada, título, descripción y reproductor y, en enlaces de podcast, sus episodios paginados. Con sesión iniciada SHALL ofrecer además abrir el podcast en la aplicación.

#### Scenario: Visitante sin cuenta
- **WHEN** alguien sin sesión abre un enlace de episodio vigente
- **THEN** ve el episodio y puede reproducirlo sin que se le pida iniciar sesión

#### Scenario: Enlace de podcast
- **WHEN** alguien abre un enlace de podcast
- **THEN** ve sus episodios, puede reproducir cualquiera y cargar más

#### Scenario: Visitante con sesión
- **WHEN** un usuario con sesión abre un enlace
- **THEN** ve además «Abrir en TolochaRadio», que lleva a la ficha del podcast

#### Scenario: Enlace no disponible
- **WHEN** el enlace ha caducado, se ha retirado o no existe
- **THEN** la página indica que el enlace no está disponible y sugiere pedir uno nuevo

### Requirement: Inicio en un momento concreto
La página pública de un episodio SHALL empezar la reproducción en el segundo indicado por el parámetro `t` y SHALL ignorar los valores no válidos o que superen la duración.

#### Scenario: Enlace con momento de inicio
- **WHEN** se abre `/compartido/<token>?t=754` y se pulsa reproducir
- **THEN** el episodio empieza en 12:34

#### Scenario: Momento no válido
- **WHEN** `t` es negativo, no numérico o mayor que la duración
- **THEN** el episodio empieza desde el principio

### Requirement: Protección y vista previa de la página pública
El HTML de `/compartido/:token` SHALL servirse con `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex, nofollow` y `Cache-Control: no-store`, también con la PWA instalada. Para un enlace vigente SHALL incluir metadatos Open Graph con título, descripción e imagen, escapados como texto.

#### Scenario: Cabeceras de la página
- **WHEN** se solicita `/compartido/<token>`
- **THEN** la respuesta incluye las tres cabeceras

#### Scenario: Vista previa en mensajería
- **WHEN** una aplicación de mensajería solicita un enlace de episodio vigente
- **THEN** el HTML contiene el título del episodio, el nombre del podcast y su portada en metadatos Open Graph

#### Scenario: Título con HTML malicioso
- **WHEN** el título contiene `"><script>alert(1)</script>`
- **THEN** aparece escapado en los metadatos y no se ejecuta

#### Scenario: Enlace no válido
- **WHEN** se solicita la página de un token no vigente
- **THEN** el HTML responde `404` con los metadatos genéricos de TolochaRadio

#### Scenario: PWA instalada
- **WHEN** el Service Worker está activo y se navega a un enlace compartido
- **THEN** el documento se pide a la red y no se sirve desde la caché

### Requirement: Compartir desde la web
La ficha del episodio y la del podcast SHALL ofrecer «Compartir», que permite elegir la caducidad (1, 7, 30 o 90 días) y, en el episodio en reproducción, empezar en el momento actual. Tras crear el enlace SHALL ofrecer copiarlo y, si el dispositivo lo admite, abrir el menú de compartir del sistema.

#### Scenario: Compartir desde el móvil
- **WHEN** el navegador admite el menú de compartir y el usuario pulsa «Compartir…» con el enlace creado
- **THEN** se abre el menú del sistema con el título y el enlace completo

#### Scenario: Navegador sin menú de compartir
- **WHEN** el navegador no lo admite
- **THEN** el diálogo ofrece solo copiar el enlace

#### Scenario: Portapapeles no disponible
- **WHEN** falla la copia al portapapeles
- **THEN** el enlace queda visible y seleccionable, con un aviso

#### Scenario: Cancelar el menú del sistema
- **WHEN** el usuario cierra el menú de compartir sin elegir destino
- **THEN** el diálogo sigue abierto y no muestra un error

#### Scenario: Momento actual
- **WHEN** el episodio suena en 12:34 y el usuario marca «Empezar en 12:34»
- **THEN** el enlace termina en `?t=754`

#### Scenario: Aviso de alcance
- **WHEN** se abre el diálogo
- **THEN** indica que cualquiera con el enlace podrá escuchar el contenido hasta que caduque o se retire

### Requirement: Gestión de enlaces en el perfil
El perfil SHALL mostrar los enlaces vigentes del usuario con su contenido y caducidad, y SHALL permitir retirarlos con confirmación.

#### Scenario: Retirar desde el perfil
- **WHEN** el usuario confirma la retirada de un enlace
- **THEN** el enlace desaparece de la lista y se muestra un aviso

#### Scenario: Sin enlaces
- **WHEN** el usuario no tiene enlaces vigentes
- **THEN** la sección lo indica
