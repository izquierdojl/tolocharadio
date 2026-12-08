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
