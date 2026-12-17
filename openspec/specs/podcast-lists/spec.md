# podcast-lists Specification

## Purpose

Listas personalizadas de episodios de podcast por usuario: gestión mediante la API pública y la web, y reproducción a través de la cola.

## Requirements

### Requirement: Gestión de listas de episodios
Los usuarios autenticados SHALL poder listar (`GET /api/v1/podcasts/lists`), crear (`POST`), editar (`PATCH /:listId`) y borrar (`DELETE /:listId`) sus listas. El nombre es obligatorio (1 a 100 caracteres sin contar espacios extremos) y único por usuario sin distinguir mayúsculas; la descripción es opcional (máximo 500). El listado SHALL ir ordenado por nombre e incluir `revision`, `episodeCount` y `updatedAt`.

#### Scenario: Crear una lista
- **WHEN** un usuario envía `POST /api/v1/podcasts/lists` con un nombre válido
- **THEN** recibe `201 Created` con la lista vacía y `revision` igual a 0

#### Scenario: Nombre repetido
- **WHEN** un usuario crea o renombra una lista con el nombre de otra suya, aunque cambien las mayúsculas
- **THEN** recibe `409 Conflict` con código `LIST_NAME_TAKEN` y no se modifica nada

#### Scenario: Nombre no válido
- **WHEN** el nombre está vacío o supera los 100 caracteres
- **THEN** recibe `400 Bad Request` con código `VALIDATION_ERROR`

#### Scenario: Borrar una lista
- **WHEN** un usuario borra una de sus listas
- **THEN** desaparecen la lista y sus elementos, sin alterar la cola, los favoritos ni el progreso

#### Scenario: Máximo de listas alcanzado
- **WHEN** un usuario con 50 listas intenta crear otra
- **THEN** recibe `400 Bad Request` con código `LISTS_LIMIT_REACHED`

### Requirement: Listas privadas por usuario
Cada lista SHALL ser visible y modificable solo por su propietario. Los endpoints de listas SHALL exigir autenticación y estar deshabilitados cuando los podcasts lo estén.

#### Scenario: Lista de otro usuario
- **WHEN** un usuario opera sobre una lista que no es suya o que no existe
- **THEN** recibe `404 Not Found` con código `LIST_NOT_FOUND`

#### Scenario: Petición sin autenticación
- **WHEN** un cliente sin token llama a un endpoint de listas
- **THEN** recibe `401 Unauthorized`

#### Scenario: Podcasts deshabilitados
- **WHEN** `PODCASTS_ENABLED=false` y se llama a un endpoint de listas
- **THEN** recibe `403 Forbidden` con código `PODCASTS_DISABLED`

### Requirement: Episodios de una lista
Una lista SHALL contener episodios ordenados y sin duplicados (máximo 200). El usuario SHALL poder consultar el detalle (`GET /:listId`), añadir al final (`POST /:listId/items`) y quitar (`DELETE /:listId/items/:episodeId`). Altas y bajas SHALL ser idempotentes. El detalle devuelve cada episodio con el progreso y el favorito del usuario. La lista admite episodios de podcasts sin suscripción.

#### Scenario: Añadir un episodio
- **WHEN** un usuario añade a una lista un episodio que no estaba
- **THEN** recibe `201 Created`, el episodio queda al final y `revision` aumenta

#### Scenario: Alta repetida
- **WHEN** un usuario añade un episodio que ya está en la lista
- **THEN** recibe `200 OK` sin cambios en el orden ni en `revision`

#### Scenario: Baja repetida
- **WHEN** un usuario quita un episodio que no está en la lista
- **THEN** recibe `200 OK` sin cambios en `revision`

#### Scenario: Episodio inexistente
- **WHEN** un usuario añade un episodio que no existe
- **THEN** recibe `404 Not Found` y la lista no cambia

#### Scenario: Lista llena
- **WHEN** un usuario añade un episodio nuevo a una lista con 200
- **THEN** recibe `400 Bad Request` con código `LIST_ITEMS_LIMIT_REACHED`

#### Scenario: Episodio terminado o podcast cancelado
- **WHEN** el usuario termina un episodio de una lista o cancela la suscripción a su podcast
- **THEN** el episodio sigue en la lista

### Requirement: Consulta de pertenencia de un episodio
El listado de listas SHALL aceptar el parámetro opcional `episodeId` y, en ese caso, indicar en cada lista con `containsEpisode` si ya incluye ese episodio.

#### Scenario: Saber dónde está un episodio
- **WHEN** un cliente solicita `GET /api/v1/podcasts/lists?episodeId=42`
- **THEN** cada lista devuelta incluye `containsEpisode` verdadero o falso

### Requirement: Reordenación con revisión optimista
El usuario SHALL poder reordenar una lista (`PUT /:listId/order`) enviando `baseRevision` y todos los `episodeIds` en el orden deseado. Cada lista tiene su propia revisión, que aumenta cuando cambian sus episodios o su orden.

#### Scenario: Reordenar con revisión vigente
- **WHEN** `baseRevision` coincide con la revisión de la lista
- **THEN** se guarda el orden, aumenta `revision` y se devuelve la lista

#### Scenario: Revisión obsoleta
- **WHEN** otro dispositivo modificó antes la lista
- **THEN** recibe `409 Conflict` con código `LIST_CONFLICT` y el orden no cambia

#### Scenario: Orden incompleto
- **WHEN** los `episodeIds` no son exactamente los de la lista o contienen duplicados
- **THEN** recibe `400 Bad Request` y el orden no cambia

### Requirement: Reproducir una lista insertándola en la cola
`POST /:listId/play` SHALL poner como «en reproducción» el primer episodio seleccionado de la lista y colocar a continuación, en este orden: el resto de la selección, el episodio que sonaba si no estaba terminado y la cola anterior. La selección son los episodios no terminados, o la lista entera si todos lo están. La operación devuelve la cola actualizada y no modifica la lista.

#### Scenario: Insertar delante de la cola
- **WHEN** suena X con cola A, B, C y se reproduce la lista L1, L2, B
- **THEN** suena L1 y la cola queda L2, B, X, A, C

#### Scenario: Episodio actual incluido en la lista
- **WHEN** el episodio que sonaba forma parte de la selección
- **THEN** ocupa solo la posición que tiene en la lista, sin duplicarse

#### Scenario: Se saltan los terminados
- **WHEN** la lista tiene episodios terminados y otros sin terminar
- **THEN** solo se encolan los no terminados

#### Scenario: Lista terminada por completo
- **WHEN** todos los episodios de la lista están terminados
- **THEN** se encola la lista entera

#### Scenario: Lista vacía
- **WHEN** se reproduce una lista sin episodios
- **THEN** recibe `400 Bad Request` con código `LIST_EMPTY` y la cola no cambia

#### Scenario: La cola no admite la lista
- **WHEN** la cola resultante superaría su máximo de episodios
- **THEN** recibe `400 Bad Request` con código `QUEUE_LIMIT_REACHED` y la cola no cambia

### Requirement: Vistas web de listas
La web SHALL ofrecer `/podcasts/listas` y `/podcasts/listas/:listId`, accesibles desde la navegación de Podcasts, para crear, editar, borrar con confirmación, quitar y reordenar episodios y reproducir la lista.

#### Scenario: Reproducir desde la web
- **WHEN** un usuario pulsa «Reproducir lista»
- **THEN** empieza a sonar el episodio actual de la cola resultante y la cola visible se actualiza

#### Scenario: Conflicto al reordenar
- **WHEN** la web recibe `LIST_CONFLICT`
- **THEN** avisa al usuario y recarga la lista vigente

#### Scenario: Lista sin episodios
- **WHEN** un usuario abre una lista vacía
- **THEN** ve un estado vacío y «Reproducir lista» está deshabilitado

### Requirement: Añadir a una lista desde los episodios
Las filas de episodios y la ficha del episodio SHALL ofrecer «Añadir a lista», mostrando en qué listas está ya el episodio y permitiendo añadirlo, quitarlo o crear una lista nueva con él.

#### Scenario: Añadir desde una fila
- **WHEN** un usuario elige una lista en el menú de un episodio que no la tiene
- **THEN** el episodio se añade y se muestra un aviso de confirmación

#### Scenario: Crear lista desde el menú
- **WHEN** un usuario sin listas abre el menú y crea una
- **THEN** la lista se crea con ese episodio

### Requirement: Creación de listas inteligentes por reglas
Los usuarios autenticados SHALL poder crear listas inteligentes (`POST /api/v1/podcasts/lists` con `kind: "smart"` y `rules`), con el mismo nombre único, límite de listas y propiedad que las manuales. Sin `kind` la lista SHALL ser manual, como hasta ahora. Las reglas SHALL validarse de forma estricta (`version: 1` obligatoria y sin campos desconocidos) y rechazarse con `400` si son inválidas, sin crear nada.

#### Scenario: Crear una lista inteligente
- **WHEN** un usuario envía `POST /api/v1/podcasts/lists` con `kind: "smart"`, un nombre válido y reglas válidas
- **THEN** recibe `201 Created` con la lista, su `kind`, sus reglas normalizadas y el conteo evaluado

#### Scenario: Reglas en una lista manual
- **WHEN** un usuario crea una lista sin `kind: "smart"` enviando `rules`
- **THEN** recibe `400 Bad Request` con código `VALIDATION_ERROR` y no se crea ninguna lista

#### Scenario: Reglas inválidas
- **WHEN** las reglas tienen una versión distinta de 1, un campo desconocido, un `limit` fuera de 1 a 200 o un `minDurationSec` mayor que `maxDurationSec`
- **THEN** recibe `400 Bad Request` con código `VALIDATION_ERROR` y no se crea ninguna lista

#### Scenario: Podcast inexistente en las reglas
- **WHEN** `podcastIds` incluye un id que no existe en el catálogo
- **THEN** recibe `400 Bad Request` con código `VALIDATION_ERROR` y no se crea ninguna lista

### Requirement: Evaluación de reglas en el servidor
Las listas inteligentes SHALL evaluarse en el servidor en cada lectura sobre los episodios activos del usuario, sin materializar ítems. Los criterios SHALL combinarse en AND entre grupos y en OR dentro de `podcastIds` y de `categories`, y el resultado SHALL ordenarse según `sort` y acotarse a `limit`.

#### Scenario: Ámbito por defecto de suscripciones
- **WHEN** una lista inteligente no indica `podcastIds` y tiene `subscribedOnly: true`
- **THEN** solo aparecen episodios de podcasts a los que el usuario está suscrito

#### Scenario: PodcastIds explícitos mandan
- **WHEN** una lista inteligente indica `podcastIds` con un podcast al que el usuario no está suscrito
- **THEN** los episodios de ese podcast aparecen aunque no haya suscripción, si cumplen el resto de criterios

#### Scenario: Ventana temporal deslizante
- **WHEN** una lista inteligente tiene `publishedWithinDays: 7` y un episodio se publicó hace 3 días y otro hace 10
- **THEN** aparece solo el de hace 3 días, y un episodio sin fecha de publicación no aparece

#### Scenario: Tema por categoría y texto
- **WHEN** una lista inteligente indica `categories: ["Historia"]` y `q: "camion"`
- **THEN** aparecen los episodios de podcasts categorizados como «Historia» cuyo título contiene «camión», sin distinguir mayúsculas ni acentos

#### Scenario: Filtros combinados
- **WHEN** una lista inteligente combina `status: "unplayed"`, `favoritesOnly: true` y una duración mínima
- **THEN** aparecen solo episodios sin completar, marcados como favoritos y con duración conocida igual o superior a la mínima

#### Scenario: Resultado acotado y ordenado
- **WHEN** más episodios cumplen las reglas que el `limit` de la lista
- **THEN** el detalle devuelve como máximo `limit` episodios en el orden de `sort` y `episodeCount` refleja esa cantidad devuelta

### Requirement: Edición de reglas y solo lectura de ítems
El usuario SHALL poder editar las reglas de una lista inteligente (`PATCH /:listId` con `rules`), lo que SHALL aumentar su `revision` si las reglas normalizadas cambian. Añadir o quitar ítems y reordenar sobre una lista inteligente SHALL rechazarse con `400` y código `LIST_SMART_READONLY`, sin modificar nada. El `kind` de una lista SHALL NOT poder cambiar tras su creación.

#### Scenario: Editar las reglas
- **WHEN** el propietario envía nuevas reglas válidas para su lista inteligente
- **THEN** la lista conserva su id, aplica las nuevas reglas y su `revision` aumenta

#### Scenario: Editar reglas inválidas
- **WHEN** las nuevas reglas no superan la validación
- **THEN** recibe `400 Bad Request` y la lista conserva sus reglas y su `revision` anteriores

#### Scenario: Añadir un ítem a una lista inteligente
- **WHEN** un usuario intenta `POST /:listId/items` sobre una lista inteligente
- **THEN** recibe `400 Bad Request` con código `LIST_SMART_READONLY` y la lista no cambia

#### Scenario: Reordenar una lista inteligente
- **WHEN** un usuario intenta `PUT /:listId/order` sobre una lista inteligente
- **THEN** recibe `400 Bad Request` con código `LIST_SMART_READONLY` y sus reglas no cambian

### Requirement: Pertenencia y reproducción de listas inteligentes
En las listas inteligentes, `containsEpisode` SHALL indicar si el episodio está en el resultado evaluado (tras aplicar reglas, orden y `limit`). `POST /:listId/play` SHALL reproducir el resultado evaluado con las mismas reglas de selección que las listas manuales, y una lista inteligente sin resultados SHALL responder `LIST_EMPTY` como una manual vacía.

#### Scenario: Pertenencia dentro del límite
- **WHEN** un cliente solicita `GET /api/v1/podcasts/lists?episodeId=42` y el episodio 42 está en el resultado evaluado de una lista inteligente
- **THEN** esa lista incluye `containsEpisode: true`

#### Scenario: Pertenencia fuera del límite
- **WHEN** el episodio cumple las reglas pero queda fuera por el `limit` aplicado tras ordenar
- **THEN** esa lista incluye `containsEpisode: false`

#### Scenario: Reproducir una lista inteligente
- **WHEN** un usuario reproduce una lista inteligente con episodios pendientes y terminados
- **THEN** suenan primero los pendientes en el orden de las reglas y la lista no se modifica

#### Scenario: Lista inteligente sin resultados
- **WHEN** un usuario intenta reproducir una lista inteligente cuyo resultado evaluado está vacío
- **THEN** recibe `400 Bad Request` con código `LIST_EMPTY` y la cola no cambia

### Requirement: Vista previa de reglas
El endpoint autenticado `POST /api/v1/podcasts/lists/preview` SHALL aceptar `rules` y devolver, sin guardar nada, el total de episodios que cumplen las reglas antes del `limit` (`totalCount`) y los episodios visibles tras aplicar `sort` y `limit`, con su progreso y favorito del usuario. Las reglas inválidas SHALL responderse con `400 VALIDATION_ERROR`, igual que al crear.

#### Scenario: Previsualizar antes de guardar
- **WHEN** un cliente envía reglas que cumplen 250 episodios con `limit: 200`
- **THEN** recibe `totalCount: 250` y como máximo 200 episodios en el orden indicado, sin que se cree ninguna lista

#### Scenario: Previsualizar sin resultados
- **WHEN** las reglas no cumplen ningún episodio del usuario
- **THEN** recibe `totalCount: 0` y la lista de episodios vacía con `200 OK`

### Requirement: Vistas web de listas inteligentes
La web SHALL permitir crear y editar listas inteligentes desde «Listas» mediante un constructor de reglas con vista previa, y SHALL mostrar su detalle como solo lectura: con el resumen de sus reglas, sin acciones de añadir/quitar/reordenar episodios, y con reproducción como las demás listas. Los menús «Añadir a lista» de los episodios SHALL NOT ofrecer alta o baja sobre listas inteligentes.

#### Scenario: Crear desde la web con vista previa
- **WHEN** el usuario construye reglas en el formulario y la vista previa muestra resultados
- **THEN** al guardar se crea la lista inteligente y aparece en el listado de listas

#### Scenario: Detalle de solo lectura
- **WHEN** el usuario abre una lista inteligente
- **THEN** ve sus episodios evaluados y el resumen de reglas, sin controles de quitar ni de reordenar, y puede reproducirla

#### Scenario: Lista inteligente sin resultados en la web
- **WHEN** el usuario abre una lista inteligente actualmente vacía
- **THEN** ve un estado vacío indicando que ninguna regla coincide ahora y «Reproducir lista» está deshabilitado

### Requirement: Fecha de publicación en el detalle de una lista
En la web, cada fila de episodio del detalle de una lista SHALL mostrar la fecha de publicación del episodio cuando esté disponible, tanto en listas manuales como inteligentes, usando el formato de fecha del resto de la aplicación. Si el episodio no tiene fecha de publicación, la fila SHALL omitirla sin dejar separadores vacíos.

#### Scenario: Lista manual con fecha de publicación
- **WHEN** un usuario abre el detalle de una lista manual que contiene un episodio con fecha de publicación conocida
- **THEN** la fila del episodio muestra esa fecha formateada junto al podcast y la duración

#### Scenario: Lista inteligente con fecha de publicación
- **WHEN** un usuario abre el detalle de una lista inteligente cuyos episodios evaluados tienen fecha de publicación conocida
- **THEN** las filas de los episodios muestran su fecha de publicación formateada

#### Scenario: Episodio sin fecha de publicación
- **WHEN** un episodio de una lista no tiene fecha de publicación
- **THEN** su fila no muestra fecha ni un separador vacío entre los datos restantes
