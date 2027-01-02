# Podcast Catalog Specification

## Purpose

Gestión del catálogo global de podcasts y episodios en TolochaRadio: descubrimiento mediante directorio externo o URL directa, ingesta y refresco seguro de feeds RSS/Atom con protección SSRF, suscripciones por usuario e importación/exportación OPML.

## Requirements

### Requirement: Bloqueo cuando la funcionalidad de podcasts está deshabilitada
Cuando `PODCASTS_ENABLED` esté desactivado en la configuración del servidor, cualquier petición a las rutas `/api/v1/podcasts/*` SHALL ser rechazada con estado HTTP `403` y código de error `PODCASTS_DISABLED`.

#### Scenario: Petición a ruta de podcasts con la función desactivada
- **WHEN** un cliente llama a cualquier endpoint bajo `/api/v1/podcasts/*` estando `PODCASTS_ENABLED=false`
- **THEN** el servidor responde con estado `403` y código `PODCASTS_DISABLED`

### Requirement: Protección SSRF en ingesta y resolución de feeds
El sistema SHALL validar toda URL externa antes de realizar peticiones de red y en cada salto de redirección (máximo 5 redirecciones). Solo SHALL permitir esquemas `http:` y `https:` en puertos `80` o `443`, y SHALL bloquear resoluciones DNS hacia direcciones loopback, rangos privados, link-local y endpoints de metadatos cloud.

#### Scenario: Intento de resolver un feed en red privada o loopback
- **WHEN** un usuario solicita resolver o suscribirse a una URL cuyo host resuelve a `127.0.0.1`, `10.0.0.1`, `169.254.169.254` o `::1`
- **THEN** el sistema aborta la conexión y devuelve un error de validación o URL no permitida sin realizar la petición

#### Scenario: Redirección hacia una IP privada
- **WHEN** un feed público responde con una redirección `302` hacia una dirección IP privada o loopback
- **THEN** el sistema bloquea el salto de redirección y rechaza la ingesta

### Requirement: Búsqueda en directorio externo configurable
El endpoint autenticado `GET /api/v1/podcasts/search?q=` SHALL buscar podcasts en el proveedor configurado (`itunes` por defecto o `podcastindex` cuando esté configurado) desde el servidor y cachear las respuestas en memoria. Si `PODCAST_DISCOVERY_PROVIDER=none`, el endpoint SHALL responder indicando que el descubrimiento externo está deshabilitado.

#### Scenario: Búsqueda con proveedor activo
- **WHEN** un usuario autenticado busca un término en `GET /api/v1/podcasts/search?q=historia` con proveedor `itunes`
- **THEN** el servidor consulta al proveedor, cachea el resultado y devuelve la lista normalizada con título, autor, portada, `feedUrl` y categorías

#### Scenario: Búsqueda con proveedor desactivado
- **WHEN** un usuario llama a `GET /api/v1/podcasts/search?q=historia` con `PODCAST_DISCOVERY_PROVIDER=none`
- **THEN** el servidor responde con error controlado indicando que la búsqueda por directorio no está habilitada

### Requirement: Resolución e ingesta de feeds RSS y Atom
El sistema SHALL descargar y parsear feeds RSS 2.0 (con namespace iTunes) y Atom hasta el tamaño máximo `PODCAST_FEED_MAX_BYTES` (5 MB por defecto), extrayendo los metadatos del programa y los episodios con enclosure de audio. Los episodios sin `guid` SHALL recibir un identificador determinista derivado de `audio_url` y fecha de publicación. Las URLs de imagen SHALL validarse para admitir únicamente `http:` o `https:`.

#### Scenario: Previsualización de un feed válido
- **WHEN** un usuario autenticado envía `POST /api/v1/podcasts/resolve` con una `feedUrl` válida
- **THEN** el servidor descarga y valida el feed, persiste o actualiza el podcast y sus episodios en el catálogo global y devuelve la ficha del podcast con sus episodios recientes

#### Scenario: Feed que supera el límite de tamaño o no es XML válido
- **WHEN** el servidor intenta descargar un feed cuyo cuerpo supera `PODCAST_FEED_MAX_BYTES` o no es un feed RSS/Atom válido
- **THEN** cancela la lectura y responde con un error descriptivo sin corromper el catálogo

### Requirement: Gestión de suscripciones por usuario
Los usuarios autenticados SHALL poder listar sus suscripciones (`GET /api/v1/podcasts/subscriptions`), suscribirse a un podcast por `feedUrl` o `podcastId` (`POST /api/v1/podcasts/subscriptions`) hasta el límite `podcastSubscriptionsMax` (200 por defecto) y cancelar su suscripción (`DELETE /api/v1/podcasts/subscriptions/:podcastId`). El catálogo de podcasts y episodios SHALL compartirse globalmente entre usuarios sin duplicar feeds.

#### Scenario: Suscripción a un podcast
- **WHEN** un usuario autenticado envía `POST /api/v1/podcasts/subscriptions` con una `feedUrl` válida y no ha alcanzado el límite de suscripciones
- **THEN** el podcast queda asociado a su cuenta y aparece en `GET /api/v1/podcasts/subscriptions`

#### Scenario: Dos usuarios suscritos al mismo feed
- **WHEN** un segundo usuario se suscribe a un `feedUrl` que ya existe en el catálogo
- **THEN** el sistema reutiliza el registro global de `podcasts` y crea únicamente la fila de relación en `podcast_subscriptions`

#### Scenario: Límite de suscripciones alcanzado
- **WHEN** un usuario con 200 suscripciones intenta añadir una nueva
- **THEN** el servidor rechaza la operación con error de límite alcanzado

### Requirement: Importación y exportación OPML
El sistema SHALL permitir importar suscripciones en lote mediante `POST /api/v1/podcasts/subscriptions/bulk` (hasta `podcastOpmlMaxFeeds` feeds, 200 por defecto) devolviendo el resumen de altas, duplicados y errores, y SHALL permitir exportar las suscripciones actuales del usuario en formato XML OPML 2.0 mediante `GET /api/v1/podcasts/subscriptions/opml`.

#### Scenario: Importación en lote de feeds desde OPML
- **WHEN** un usuario autenticado envía una lista de URLs de feeds a `POST /api/v1/podcasts/subscriptions/bulk`
- **THEN** el servidor procesa las suscripciones válidas, ignora las ya existentes y devuelve el recuento de importadas y fallidas

#### Scenario: Exportación de suscripciones en OPML
- **WHEN** un usuario autenticado solicita `GET /api/v1/podcasts/subscriptions/opml`
- **THEN** recibe un documento XML OPML con todas sus suscripciones activas

### Requirement: Consulta de ficha de podcast y listado paginado de episodios
El sistema SHALL ofrecer el detalle de un podcast (`GET /api/v1/podcasts/:podcastId`) y sus episodios paginados (`GET /api/v1/podcasts/:podcastId/episodes`) con soporte de ordenación (`recent`, `title`, `duration`), filtro de estado (`unplayed`, `in_progress`, `completed`), filtro de texto por título (`q`, coincidencia parcial sin distinguir mayúsculas ni acentos) y paginación (`offset`, `limit`, `hasMore`). No SHALL exponer la URL original del enclosure para reproducción directa, sino referencias al stream de la API.

#### Scenario: Listado paginado y ordenado de episodios
- **WHEN** un usuario autenticado solicita `GET /api/v1/podcasts/:podcastId/episodes?sort=recent&offset=0&limit=20`
- **THEN** recibe los episodios activos del podcast ordenados por fecha de publicación descendente junto con `{ offset, limit, hasMore }`

#### Scenario: Filtrar episodios por título
- **WHEN** un usuario solicita `GET /api/v1/podcasts/:podcastId/episodes?q=camion`
- **THEN** recibe únicamente los episodios activos cuyo título contiene «camion» sin distinguir mayúsculas ni acentos (por ejemplo, «El camión fantasma») y `{ offset, limit, hasMore }` refleja el conjunto filtrado

#### Scenario: Filtro de título combinado con el filtro de estado
- **WHEN** un usuario solicita `GET /api/v1/podcasts/:podcastId/episodes?q=camion&filter=unplayed`
- **THEN** recibe solo los episodios sin empezar cuyo título coincide con el término, con la paginación del conjunto resultante

### Requirement: Refresco periódico y poda segura de episodios
El servidor SHALL refrescar periódicamente los feeds con suscriptores activos usando cabeceras condicionales (`ETag` y `Last-Modified`), concurrencia acotada, *single-flight* por feed y backoff exponencial ante fallos. Al podar feeds con más de 500 episodios, el sistema NO SHALL eliminar episodios referenciados por progreso, favoritos, cola, listas, estadísticas o enlaces compartidos vigentes, marcando `removed_at` cuando desaparezcan del feed.

#### Scenario: Feed sin cambios responde 304
- **WHEN** el planificador refresca un feed que devuelve `304 Not Modified` ante el `ETag` guardado
- **THEN** actualiza `last_fetched_at` sin reprocesar los episodios

#### Scenario: Episodio desaparecido del feed pero con datos de usuario
- **WHEN** un episodio antiguo ya no viene en el XML del feed pero está referenciado por un usuario
- **THEN** el episodio se conserva en base de datos y no se borra físicamente

#### Scenario: Episodio antiguo incluido en una lista
- **WHEN** la poda alcanza un episodio cuya única referencia es una lista de un usuario
- **THEN** el episodio se conserva y sigue en la lista

#### Scenario: Episodio antiguo con un enlace compartido
- **WHEN** la poda alcanza un episodio cuya única referencia es un enlace compartido vigente
- **THEN** el episodio se conserva y el enlace sigue funcionando

#### Scenario: Episodio antiguo con un enlace caducado
- **WHEN** la poda alcanza un episodio cuya única referencia es un enlace ya caducado
- **THEN** el episodio se elimina

### Requirement: Fecha del episodio pendiente más reciente en el listado de suscripciones
Cada elemento devuelto por `GET /api/v1/podcasts/subscriptions` SHALL incluir `latestPendingEpisodeAt`: la fecha de publicación (milisegundos) del episodio más reciente de ese podcast que esté activo (no eliminado del feed), tenga fecha de publicación y **no esté completado por el usuario autenticado**; los episodios empezados a medias cuentan como pendientes. Si el podcast no tiene ningún episodio pendiente, el valor SHALL ser `null`. El cálculo SHALL ser específico del usuario y NO SHALL alterar el orden por defecto del listado ni el contenido de los demás campos.

#### Scenario: Podcast con episodios pendientes
- **WHEN** un usuario suscrito a un podcast con tres episodios, de los que ha completado el más reciente, solicita `GET /api/v1/podcasts/subscriptions`
- **THEN** `latestPendingEpisodeAt` de ese podcast es la fecha de publicación del segundo episodio más reciente

#### Scenario: Episodio empezado a medias cuenta como pendiente
- **WHEN** el episodio más reciente de un podcast tiene progreso sin completar
- **THEN** `latestPendingEpisodeAt` es la fecha de publicación de ese episodio

#### Scenario: Todos los episodios completados
- **WHEN** el usuario ha completado todos los episodios activos de un podcast
- **THEN** `latestPendingEpisodeAt` de ese podcast es `null`

#### Scenario: Episodios eliminados o sin fecha
- **WHEN** el episodio más reciente de un podcast ha sido eliminado del feed o no tiene fecha de publicación
- **THEN** no se tiene en cuenta para `latestPendingEpisodeAt`

#### Scenario: Aislamiento entre usuarios
- **WHEN** dos usuarios suscritos al mismo podcast han completado episodios distintos
- **THEN** cada uno recibe su propio `latestPendingEpisodeAt`

### Requirement: Búsqueda de episodios en todas las suscripciones
El endpoint autenticado `GET /api/v1/podcasts/episodes/search?q=` SHALL devolver, entre los podcasts a los que el usuario está suscrito, los episodios activos cuyo título contenga el término sin distinguir mayúsculas ni acentos, ordenados por fecha de publicación descendente y paginados (`offset`, `limit`, `hasMore`). Si falta `q` o está vacío tras recortar, SHALL responder con error de validación.

#### Scenario: Contenido de cada resultado
- **WHEN** un episodio con progreso empezado y marcado como favorito aparece en los resultados de búsqueda
- **THEN** la respuesta incluye sus datos, el resumen del podcast al que pertenece, su progreso y su estado de favorito

#### Scenario: Búsqueda con resultados de varias suscripciones
- **WHEN** un usuario suscrito a dos podcasts busca `GET /api/v1/podcasts/episodes/search?q=historia`
- **THEN** recibe episodios de ambas suscripciones cuyo título contiene «historia», ordenados del más reciente al más antiguo, y cada resultado incluye el resumen de su podcast

#### Scenario: Coincidencia sin mayúsculas ni acentos
- **WHEN** un usuario busca «camion» y existe un episodio titulado «El camión fantasma»
- **THEN** ese episodio aparece entre los resultados

#### Scenario: Término obligatorio
- **WHEN** un cliente llama a `GET /api/v1/podcasts/episodes/search` sin `q` o con `q` en blanco
- **THEN** el servidor responde con estado `400` y código de error de validación

#### Scenario: Sin resultados
- **WHEN** el término no coincide con ningún episodio de las suscripciones del usuario
- **THEN** el servidor responde `200` con la lista de elementos vacía

#### Scenario: Paginación de resultados
- **WHEN** una búsqueda devuelve más episodios que el `limit` solicitado
- **THEN** la respuesta contiene solo la página solicitada y `hasMore: true`, y una petición con `offset` mayor devuelve la página siguiente

#### Scenario: Aislamiento entre usuarios
- **WHEN** dos usuarios con suscripciones distintas buscan el mismo término
- **THEN** cada uno recibe únicamente episodios de sus propias suscripciones, con su propio progreso y estado de favorito

#### Scenario: Episodios eliminados del feed excluidos
- **WHEN** un episodio que coincidiría con el término fue marcado como eliminado del feed
- **THEN** no aparece en los resultados de búsqueda

### Requirement: Ranking de podcasts populares por país
El endpoint autenticado `GET /api/v1/podcasts/top?country=&limit=` SHALL devolver el ranking de podcasts más populares del directorio de Apple para el país indicado (código ISO de dos letras, `es` por defecto), con el mismo formato normalizado que la búsqueda (título, autor, portada, `feedUrl`, categorías) y en orden de posición. El `limit` SHALL acotarse a un máximo de 100. Los programas cuyo `feedUrl` no pueda resolverse SHALL omitirse.

#### Scenario: Ranking general de España por defecto
- **WHEN** un usuario autenticado llama a `GET /api/v1/podcasts/top` sin parámetros
- **THEN** el servidor devuelve el ranking de España ordenado por posición, con `feedUrl` en cada elemento

#### Scenario: Ranking de otro país
- **WHEN** un usuario autenticado llama a `GET /api/v1/podcasts/top?country=mx`
- **THEN** el servidor devuelve el ranking de México

#### Scenario: País no válido
- **WHEN** un usuario llama a `GET /api/v1/podcasts/top?country=xyz`
- **THEN** el servidor responde con un error de validación sin consultar a Apple

### Requirement: Ranking de podcasts filtrado por categoría
El endpoint `GET /api/v1/podcasts/top` SHALL aceptar un parámetro opcional `genre` con el identificador de categoría de Apple para devolver el ranking de esa categoría en el país indicado. Si el origen del ranking por categoría no está disponible, el servidor SHALL responder con un error controlado `DISCOVERY_UNAVAILABLE` sin afectar al ranking general ni a la búsqueda.

#### Scenario: Ranking por categoría
- **WHEN** un usuario autenticado llama a `GET /api/v1/podcasts/top?country=es&genre=1303`
- **THEN** el servidor devuelve el ranking de la categoría indicada en España

#### Scenario: Origen por categoría caído
- **WHEN** el origen del ranking por categoría falla o no responde
- **THEN** el servidor responde con `DISCOVERY_UNAVAILABLE` y el ranking general y la búsqueda siguen funcionando

### Requirement: Caché y dependencia del proveedor en el ranking
El servidor SHALL cachear en memoria cada ranking por combinación de país, categoría y límite durante varias horas. El ranking SHALL estar disponible únicamente con `PODCAST_DISCOVERY_PROVIDER=itunes`: con `none` SHALL responder `DISCOVERY_DISABLED` y con `podcastindex` SHALL responder con un error controlado indicando que el ranking no está soportado por ese proveedor.

#### Scenario: Petición repetida servida desde caché
- **WHEN** dos usuarios piden el mismo ranking (país, categoría y límite) dentro del periodo de caché
- **THEN** el servidor consulta a Apple una sola vez y sirve el segundo resultado desde caché

#### Scenario: Descubrimiento deshabilitado
- **WHEN** un usuario llama a `GET /api/v1/podcasts/top` con `PODCAST_DISCOVERY_PROVIDER=none`
- **THEN** el servidor responde con `DISCOVERY_DISABLED`

#### Scenario: Proveedor sin soporte de ranking
- **WHEN** un usuario llama a `GET /api/v1/podcasts/top` con `PODCAST_DISCOVERY_PROVIDER=podcastindex`
- **THEN** el servidor responde con un error controlado de ranking no soportado

### Requirement: Metadatos de actividad en los resultados de descubrimiento
Cada elemento devuelto por `GET /api/v1/podcasts/search` y `GET /api/v1/podcasts/top` SHALL incluir `latestEpisodeAt` (fecha del último episodio en milisegundos o `null`), `episodeCount` (número de episodios conocido o `null`) y `estimatedFrequency` (etiqueta de cadencia o `null`). `latestEpisodeAt` SHALL ser la fecha más reciente entre los metadatos del podcast y los episodios recientes disponibles. Los campos nuevos NO SHALL alterar el orden ni el resto de campos de los resultados.

#### Scenario: Resultado de Apple con episodios recientes
- **WHEN** un usuario busca un podcast en el directorio de Apple que tiene episodios recientes
- **THEN** el resultado incluye `latestEpisodeAt` con la fecha del episodio más reciente, `episodeCount` con el total de episodios y `estimatedFrequency` con su cadencia estimada

#### Scenario: Resultado de Podcast Index
- **WHEN** el proveedor configurado es `podcastindex` y un resultado incluye `newestItemPubdate` y `episodeCount`
- **THEN** el resultado incluye `latestEpisodeAt` y `episodeCount` con esos valores y `estimatedFrequency` es `null`

#### Scenario: Podcast sin episodios o sin fecha
- **WHEN** el directorio devuelve un podcast sin fecha de publicación o sin episodios
- **THEN** `latestEpisodeAt` o `episodeCount` valen `null` según corresponda y la petición responde con éxito

#### Scenario: El ranking conserva su comportamiento
- **WHEN** un usuario solicita el ranking de podcasts populares
- **THEN** cada elemento incluye los tres campos de actividad además de los campos normalizados existentes y mantiene el orden por posición

### Requirement: Estimación de la frecuencia de publicación
`estimatedFrequency` SHALL clasificar la cadencia habitual del podcast en una de estas etiquetas: `daily`, `several-per-week`, `weekly`, `biweekly`, `monthly`, `quarterly` o `sporadic`. La estimación SHALL basarse en los intervalos entre las fechas de publicación de los episodios recientes y NO SHALL asignar etiqueta cuando haya menos de dos fechas distintas; en ese caso será `null`.

#### Scenario: Podcast semanal
- **WHEN** los episodios recientes de un podcast se publican cada siete días aproximadamente
- **THEN** `estimatedFrequency` es `weekly`

#### Scenario: Podcast diario
- **WHEN** los episodios recientes de un podcast se publican a diario
- **THEN** `estimatedFrequency` es `daily`

#### Scenario: Podcast mensual
- **WHEN** los episodios recientes de un podcast se publican aproximadamente cada mes
- **THEN** `estimatedFrequency` es `monthly`

#### Scenario: Pausa puntual en un podcast regular
- **WHEN** un podcast semanal tiene un intervalo largo aislado entre sus últimos episodios
- **THEN** `estimatedFrequency` sigue siendo `weekly` porque la mayoría de los intervalos es semanal

#### Scenario: Publicaciones con la misma fecha
- **WHEN** varios episodios recientes comparten la misma marca de tiempo
- **THEN** esas publicaciones no cuentan como intervalos válidos para la estimación

#### Scenario: Datos insuficientes
- **WHEN** el podcast solo tiene una fecha de publicación distinta o ninguna
- **THEN** `estimatedFrequency` es `null`

### Requirement: Degradación cuando falla el enriquecimiento de actividad
Si la consulta de episodios necesaria para estimar la cadencia falla, `GET /api/v1/podcasts/search` SHALL seguir respondiendo `200` con los resultados y los metadatos disponibles, dejando `estimatedFrequency` a `null`. Un fallo de enriquecimiento NO SHALL convertir la búsqueda en un error.

#### Scenario: Fallo del lookup de episodios
- **WHEN** el directorio responde a la búsqueda pero la consulta posterior de episodios falla
- **THEN** la búsqueda devuelve sus resultados con `latestEpisodeAt` y `episodeCount` cuando estén disponibles y `estimatedFrequency` a `null`

#### Scenario: Proveedor sin episodios en la búsqueda
- **WHEN** el proveedor configurado no expone los episodios recientes de cada resultado
- **THEN** la búsqueda devuelve los resultados con `estimatedFrequency` a `null` en lugar de fallar
