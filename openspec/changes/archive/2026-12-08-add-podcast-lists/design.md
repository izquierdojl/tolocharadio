# Design

## Context

Ver proposal.md - Why. La cola (`services/podcasts/queue.ts`) ya resuelve orden por `position`, revisión optimista y episodio en reproducción. La poda de `catalog.ts` protege los episodios mediante una lista fija de tablas. `podcastsRouter` declara `GET /podcasts/:podcastId`, que capturaría `/podcasts/lists`. Los límites de podcasts son valores fijos de `Config` publicados en `/config`.

## Goals / Non-Goals

**Goals:**
- Contrato de API suficiente para que un cliente externo gestione listas sin lógica propia de cola.
- Reutilizar la reproducción existente sin cambiarla.

**Non-Goals:**
- Sincronización incremental o registro de borrados para uso offline.
- Recordar desde qué lista se encoló un episodio.

## Decisions

### Dos tablas propias
`podcast_lists` (id, user_id, name, description, revision, created_at, updated_at) y `podcast_list_items` (list_id, episode_id, position, added_at; clave primaria `list_id, episode_id`; índice `list_id, position`), con borrado en cascada desde usuario, lista y episodio. Migración generada con `npm run db:generate`.

Alternativa descartada: tratar cola y favoritos como listas especiales. Obligaría a migrar datos y a reescribir endpoints que ya funcionan.

La unicidad del nombre se comprueba en el servicio con comparación en minúsculas de JavaScript, porque `lower()` de SQLite solo cubre ASCII y los nombres llevan tildes. better-sqlite3 es síncrono y hay un único proceso, así que comprobar e insertar en una transacción basta.

### La lista alimenta la cola
`play` escribe en la cola y el reproductor sigue igual. La alternativa, una lista como contexto de reproducción propio, exigiría estado nuevo en servidor y rehacer el avance automático en cada cliente.

La operación se implementa en el servicio de cola, en una sola transacción: calcula el orden final completo (selección, actual no terminado, resto sin repetidos), valida el límite y solo entonces reescribe elementos, `current_episode_id` y `revision`. Encadenar `add` y `setCurrent` se descarta porque no es atómico y descarta en silencio lo que no cabe.

`play` no recibe `baseRevision`: es una inserción que conserva lo anterior, no una reescritura basada en lo que veía el cliente.

### Router independiente, registrado antes que el de podcasts
`routes/podcastLists.ts` con su servicio, montado antes de `podcastsRouter` para que `/podcasts/lists` no caiga en `/podcasts/:podcastId`. Necesita su propia comprobación de podcasts habilitados. Alternativa: añadirlo a `routes/podcasts.ts`, que ya es muy grande.

### Contrato de respuestas
Mismas formas que la cola y favoritos: `{ lists }` en el listado, `{ list }` con metadatos e `items` (`PodcastEpisodeItem[]`) en detalle y mutaciones de episodios, y `{ queue }` en `play`. El borrado de una lista devuelve `{ ok: true }`; repetirlo da `404`, que un cliente puede tratar como hecho. Un `POST` de creación reintentado da `LIST_NAME_TAKEN`, así que no duplica listas.

### Límites fijos
`podcastListsMax = 50` y `podcastListItemsMax = 200` en `Config`, como el resto de límites de podcasts, sin variables de entorno nuevas.

### Web
Tras `play`, la web carga `queue.current` con el reproductor existente. Su publicación del episodio actual coincide con la del servidor y no altera el orden. La reordenación reutiliza el mecanismo de la vista de cola.

## Risks / Trade-offs

- [Una tabla nueva que referencie episodios y no se añada a la poda pierde elementos en cascada] → incluir `podcast_list_items` en la protección y cubrirlo con una prueba.
- [El reproductor web publica el episodio anterior mientras `play` está en curso] → prueba de «Reproducir lista» con otro episodio sonando que verifique el orden final.
- [Reproducir una lista larga con la cola ocupada falla por el máximo de 200] → error explícito sin cambios; el usuario decide si vacía la cola.

## Migration Plan

La migración solo crea tablas. Para volver atrás basta desplegar la imagen anterior, que las ignora.
