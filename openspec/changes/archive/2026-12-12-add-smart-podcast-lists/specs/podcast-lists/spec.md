# Spec Delta

## ADDED Requirements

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
