# Spec Delta

## ADDED Requirements

### Requirement: Episodio en reproducción sincronizado por usuario
El servidor SHALL mantener por usuario como máximo un episodio en reproducción, distinto de los episodios «a continuación» de la cola. `GET /api/v1/podcasts/queue` SHALL devolverlo en `current` (o `null`), con su progreso guardado, y NO SHALL incluirlo en `items`. `GET /api/v1/podcasts/queue/current` SHALL devolver solo `current` y `revision`.

#### Scenario: Consulta desde otro dispositivo
- **WHEN** un usuario deja un episodio en el minuto 12:00 en un dispositivo y consulta `GET /api/v1/podcasts/queue/current` desde otro
- **THEN** recibe ese episodio en `current` con una posición guardada de 12:00

#### Scenario: Sin episodio en reproducción
- **WHEN** un usuario que no tiene episodio en reproducción consulta su cola
- **THEN** `current` es `null` e `items` contiene sus episodios a continuación

#### Scenario: El episodio en reproducción no se duplica
- **WHEN** un usuario consulta la cola teniendo un episodio en reproducción
- **THEN** ese episodio aparece en `current` y no en `items`

#### Scenario: Encolar el episodio en reproducción
- **WHEN** un usuario pide encolar «a continuación» o «al final» el episodio que ya está en reproducción
- **THEN** el servidor devuelve la cola sin cambios y sin duplicar el episodio

#### Scenario: Aislamiento entre usuarios
- **WHEN** dos usuarios tienen episodios en reproducción distintos
- **THEN** cada uno recibe y modifica únicamente el suyo

### Requirement: Selección del episodio en reproducción
`PUT /api/v1/podcasts/queue/current` con `episodeId` SHALL convertir ese episodio en el episodio en reproducción, retirarlo de «a continuación» e incrementar la revisión. El anterior, si no está completado, SHALL pasar al principio de «a continuación», o al final si se envía `previous: "end"`. Si «a continuación» ya está en su límite, el anterior SHALL salir de la cola conservando su progreso.

#### Scenario: Reproducir un episodio encolado
- **WHEN** hay un episodio A en reproducción, sin terminar, y el usuario selecciona un episodio B de «a continuación»
- **THEN** B pasa a `current`, sale de `items` y A queda como primer elemento de `items`

#### Scenario: Reproducir un episodio que no estaba en la cola
- **WHEN** el usuario selecciona un episodio que no estaba en la cola teniendo otro sin terminar en reproducción
- **THEN** el seleccionado pasa a `current` y el anterior queda como primer elemento de `items`

#### Scenario: Anterior enviado al final
- **WHEN** el usuario selecciona otro episodio enviando `previous: "end"`
- **THEN** el anterior queda como último elemento de `items`

#### Scenario: Anterior ya completado
- **WHEN** el episodio que estaba en reproducción consta como completado y se selecciona otro
- **THEN** el anterior no se añade a `items`

#### Scenario: Seleccionar el que ya está en reproducción
- **WHEN** el `episodeId` enviado ya es el episodio en reproducción
- **THEN** la cola y la revisión no cambian

#### Scenario: Cola a continuación llena
- **WHEN** `items` está en su límite y se selecciona un episodio que no estaba en la cola
- **THEN** el seleccionado pasa a `current`, `items` no cambia y el anterior conserva su progreso

#### Scenario: Episodio inexistente
- **WHEN** se selecciona un `episodeId` que no existe
- **THEN** el servidor responde `404` con código `EPISODE_NOT_FOUND` y no modifica nada

### Requirement: Liberación del episodio en reproducción
`DELETE /api/v1/podcasts/queue/current?episodeId=` SHALL dejar al usuario sin episodio en reproducción solo si ese `episodeId` es el actual, devolviéndolo al principio de «a continuación» si no está completado. Quitarlo con `DELETE /api/v1/podcasts/queue/:episodeId` SHALL retirarlo sin devolverlo a la cola.

#### Scenario: Liberar el episodio en reproducción
- **WHEN** el usuario libera su episodio en reproducción sin haberlo terminado
- **THEN** `current` queda en `null` y el episodio es el primer elemento de `items`

#### Scenario: Liberación desde un dispositivo desactualizado
- **WHEN** un dispositivo libera un episodio que ya no es el episodio en reproducción
- **THEN** el episodio en reproducción vigente y la cola no cambian

#### Scenario: Quitar el episodio en reproducción
- **WHEN** el usuario quita de la cola el episodio que está en reproducción
- **THEN** `current` queda en `null`, el episodio no aparece en `items` y su progreso se conserva

#### Scenario: Completado desde cualquier dispositivo
- **WHEN** el servidor registra un progreso con `completed: true` para un episodio que es el actual o está en «a continuación»
- **THEN** el episodio deja de estar en reproducción y en la cola

#### Scenario: Progreso sin finalización explícita
- **WHEN** el servidor registra un progreso sin `completed: true`, aunque el episodio quede marcado como completado automáticamente
- **THEN** el episodio en reproducción y la cola no cambian

### Requirement: Episodio en reproducción en la cabecera de la vista de cola
La vista de cola SHALL mostrar el episodio en reproducción en primer lugar, identificado como «En reproducción», tanto si suena como si está en pausa, y a continuación el resto numerado desde 1. El episodio en reproducción NO SHALL poder arrastrarse y SHALL ofrecer reproducir/pausar y quitar.

#### Scenario: Cola con episodio en reproducción
- **WHEN** un usuario con un episodio en reproducción y dos a continuación abre la vista de cola
- **THEN** ve el episodio en reproducción en cabeza y debajo los otros dos en las posiciones 1 y 2

#### Scenario: Pausa
- **WHEN** el usuario pausa el episodio en reproducción
- **THEN** sigue en la cabecera de la cola, sin moverse a la lista

#### Scenario: Cambio desde la cola
- **WHEN** el usuario reproduce un episodio de la lista
- **THEN** ese episodio pasa a la cabecera y el anterior aparece en la posición 1

#### Scenario: Solo hay episodio en reproducción
- **WHEN** hay episodio en reproducción y no queda nada a continuación
- **THEN** se muestra el episodio en cabeza y el aviso de que no hay más episodios en cola

#### Scenario: Quitar desde la cabecera
- **WHEN** el usuario quita el episodio en reproducción desde la vista de cola
- **THEN** desaparece de la cola y, si estaba cargado en ese reproductor, se descarga

## MODIFIED Requirements

### Requirement: Cola de reproducción sincronizada con revisión optimista
El sistema SHALL mantener en el servidor una cola ordenada de episodios por usuario (máximo `podcastQueueMax = 200`, sin duplicados) con un número de versión entero (`revision`). Los usuarios autenticados SHALL poder consultar la cola (`GET /api/v1/podcasts/queue`), añadir un episodio al final o como siguiente (`POST /api/v1/podcasts/queue`), quitar un episodio (`DELETE /api/v1/podcasts/queue/:episodeId`) y reordenar la cola (`PUT /api/v1/podcasts/queue/order`) enviando `baseRevision`.

#### Scenario: Añadir y reordenar la cola con revisión vigente
- **WHEN** un usuario añade episodios a su cola y envía `PUT /api/v1/podcasts/queue/order` con un `baseRevision` que coincide con la revisión actual del servidor
- **THEN** el servidor persiste el nuevo orden, incrementa `revision` y devuelve la cola actualizada

#### Scenario: Conflicto de concurrencia al reordenar desde dos dispositivos
- **WHEN** un cliente envía `PUT /api/v1/podcasts/queue/order` con un `baseRevision` obsoleto porque otro dispositivo modificó antes la cola
- **THEN** el servidor rechaza el cambio con estado `409 Conflict` para que el cliente refresque la cola vigente

#### Scenario: Reordenar con episodio en reproducción
- **WHEN** un usuario reordena la cola teniendo un episodio en reproducción
- **THEN** el orden enviado incluye solo los episodios a continuación y `current` no cambia

### Requirement: Avance automático y limpieza de la cola al terminar un episodio
Cuando un episodio en reproducción llega a su final natural (`ended`), el reproductor SHALL marcarlo como completado, retirarlo de la cola del usuario y, si quedan episodios a continuación, convertir el primero en el episodio en reproducción y reproducirlo desde su posición guardada reanudable; si no queda ninguno, SHALL detenerse sin episodio en reproducción.

#### Scenario: Fin de episodio con más elementos en la cola
- **WHEN** el episodio actual termina y existen más episodios en la cola
- **THEN** el episodio terminado se retira de la cola, el siguiente pasa a ser el episodio en reproducción y comienza automáticamente

#### Scenario: El siguiente tenía progreso
- **WHEN** el siguiente episodio de la cola tiene guardado el minuto 08:00
- **THEN** comienza en 08:00

#### Scenario: Fin del último episodio
- **WHEN** el episodio actual termina y no queda nada a continuación
- **THEN** el reproductor se detiene y el usuario queda sin episodio en reproducción

### Requirement: Vaciado completo de la cola con conservación opcional del episodio cargado
El endpoint autenticado `DELETE /api/v1/podcasts/queue` SHALL vaciar la cola del usuario e incrementar su revisión. Si se envía `keepEpisodeId` y ese episodio pertenece a la cola, SHALL conservarlo como único elemento en la primera posición y eliminar el resto. La operación SHALL ser idempotente, no SHALL afectar a otros usuarios, al episodio en reproducción ni a la reproducción en curso.

#### Scenario: Vaciar la cola completa
- **WHEN** un usuario autenticado envía `DELETE /api/v1/podcasts/queue` sin `keepEpisodeId`
- **THEN** el servidor responde `200` con la cola vacía y la revisión incrementada

#### Scenario: Vaciar conservando el episodio cargado
- **WHEN** un usuario envía `DELETE /api/v1/podcasts/queue?keepEpisodeId=42` y el episodio 42 está en su cola
- **THEN** la cola queda con el episodio 42 en la primera posición y el resto se elimina

#### Scenario: Conservar un episodio que no está en la cola
- **WHEN** el `keepEpisodeId` enviado no pertenece a la cola del usuario
- **THEN** el valor se ignora y la cola se vacía por completo

#### Scenario: Vaciar una cola ya vacía
- **WHEN** un usuario envía el vaciado con la cola vacía
- **THEN** el servidor responde `200` con la cola vacía sin error

#### Scenario: La reproducción continúa tras vaciar
- **WHEN** un usuario vacía la cola mientras un episodio está sonando
- **THEN** la reproducción no se detiene y el episodio sigue como episodio en reproducción

#### Scenario: Aislamiento entre usuarios
- **WHEN** un usuario vacía su cola
- **THEN** la cola de ningún otro usuario cambia

## REMOVED Requirements

### Requirement: Episodio activo separado de la cola en la vista de cola
**Reason**: El episodio en reproducción pasa a ser un estado propio sincronizado y se muestra en la cabecera de la cola, en lugar de ocultarse mientras suena y volver a la lista al pausarlo.
**Migration**: Lo sustituyen «Episodio en reproducción sincronizado por usuario» y «Episodio en reproducción en la cabecera de la vista de cola». Los episodios ya encolados se conservan; pasan a `current` cuando se reproducen.
