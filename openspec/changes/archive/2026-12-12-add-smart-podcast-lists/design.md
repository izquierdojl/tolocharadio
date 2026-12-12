# Design

## Context

Las listas actuales (`services/podcasts/lists.ts`) son manuales: `podcast_lists` + `podcast_list_items` con `position`, `revision` optimista para reordenar y un máximo de 200 ítems. El catálogo ya sabe filtrar episodios por podcast, texto en el título sin acentos (`listEpisodesForUser`, `searchEpisodesForUser`), estado de escucha y favoritos, y los podcasts guardan sus categorías como JSON de texto. La poda de feeds protege los episodios referenciados por tablas de usuario, entre ellas `podcast_list_items`.

## Goals / Non-Goals

**Goals:**

- Expresar criterios (podcasts, categoría, texto, ventana temporal, estado, favorito, duración, temporada) como reglas tipadas evaluadas en servidor.
- Reutilizar una sola evaluación para resumen, detalle, pertenencia, reproducción y vista previa, de modo que web y API consuman lo mismo.
- Mantener intacto el comportamiento y el contrato de las listas manuales.

**Non-Goals:**

- Materializar ni refrescar listas inteligentes en segundo plano.
- Etiquetas por episodio, fechas absolutas, exclusiones/inclusiones manuales, paginación y congelación a manual (todo fuera de v1; las reglas llevan `version` para evolucionar).

## Decisions

### kind + rules en `podcast_lists`, sin tabla nueva

Se añaden `kind` (`manual` por defecto) y `rules` (JSON anulable) a `podcast_lists`. Las listas existentes quedan como manuales con `rules = null`. Alternativa descartada: tabla separada de listas inteligentes, porque duplicaría propiedad, unicidad de nombre, conteos y rutas CRUD. Las manuales siguen usando `podcast_list_items` exactamente igual; las inteligentes no escriben filas ahí.

### Un evaluador único en el servicio de listas

`PodcastListsService` gana un método que, dado `userId` y reglas normalizadas, devuelve el total que cumple las reglas y los episodios visibles tras `sort` + `limit`, ya convertidos con `toEpisodeItem` (progreso y favorito del usuario). Lo usan `list` (conteo), `get`, `containsEpisode`, `episodeIds` (para el play, sin cambios en la cola) y la vista previa.

- Ámbito: si `podcastIds` no está vacío, el ámbito son esos podcasts (`subscribedOnly` se ignora: lo explícito manda). Si está vacío, `subscribedOnly: true` acota a las suscripciones y `false` abarca todo el catálogo.
- Episodios con `removedAt` se excluyen siempre: una lista viva refleja el catálogo actual, como la home y la búsqueda. Es una diferencia deliberada frente a las manuales, que conservan el episodio desaparecido del feed.
- `q` busca solo en el título con la comparación sin acentos/mayúsculas existente; `categories` compara contra las categorías del podcast normalizando mayúsculas y acentos. Ambos filtros se aplican en JS sobre el conjunto candidato ya acotado por el resto de condiciones (patrón actual del catálogo).
- `publishedWithinDays` exige `publishedAt` no nulo y posterior a ahora menos N días al evaluar.
- Cualquier cota de duración exige duración conocida; sin fecha ni duración el episodio solo queda fuera si la regla correspondiente está presente.
- Ordenación determinista: `recent` (fecha desc, id desc), `oldest` (fecha asc, id asc), `title` (título asc), `duration_desc`/`duration_asc`; los nulos van al final en fecha y duración.

### Validación estricta y normalización de reglas

Las reglas se validan con zod en la ruta (objeto estricto, `version: 1`, enum de `status` y `sort`, `publishedWithinDays` 1–365, duración mínima ≤ máxima, `limit` 1–200) y el servicio comprueba que los `podcastIds` existen en el catálogo. Se normalizan valores por defecto (`subscribedOnly: true`, `status: "all"`, `sort: "recent"`, `limit: 200`) y se deduplican listas. `kind: "smart"` sin reglas equivale a reglas por defecto. Todo cuerpo inválido responde `400 VALIDATION_ERROR` sin tocar datos. En `PATCH`, enviar `rules` a una manual o cambiar `kind` se rechaza; `kind` es inmutable en v1.

### Revisiones, conteos y solo lectura

`revision` solo aumenta cuando cambian las reglas normalizadas (o las operaciones de ítems de una manual, como hoy), así que los clientes no deben usarla como señal de que el contenido evaluado no ha cambiado. `episodeCount` de una inteligente es la cantidad devuelta tras el `limit` (invariante `episodeCount == items.length` del detalle, igual que en manuales); la vista previa expone además `totalCount` antes del límite. `containsEpisode` refleja el resultado tras el límite. Añadir/quitar/reordenar ítems en una inteligente responde `400 LIST_SMART_READONLY`.

### Vista previa como endpoint propio

`POST /podcasts/lists/preview` reutiliza el mismo guard de autenticación y de podcasts habilitados que el router de listas, y devuelve `{ totalCount, limit, items }` sin persistir. Se registra antes de las rutas con `:listId` para que ningún cliente lo confunda con un id. Su formato de ítems es el del detalle; quien lo consume resuelve los resúmenes de podcast como ya hace la web.

### Web: constructor de reglas, no una caja de texto

El alta/edición de listas ofrece un formulario de criterios (podcasts multi-selección, categorías, texto, ventana en días, estado, favorito, duración, temporada, orden y límite) con vista previa en vivo y dos plantillas («Novedades de la semana», «Sin escuchar»), además del modo manual actual. El detalle de una inteligente muestra el resumen legible de sus reglas y omite quitar/reordenar; los menús «Añadir a lista» solo operan sobre manuales. La capacidad se anuncia con `features.podcastSmartLists` en `/config`, sin límites nuevos.

## Risks / Trade-offs

- **Coste de evaluar N listas en el resumen:** cada lista inteligente escanea los episodios de su ámbito. Con los límites actuales (≤200 suscripciones, poda a 500 episodios/feed) es asumible en SQLite y sigue el patrón del catálogo, pero un usuario con muchas listas amplias pagará varias evaluaciones por listado → se mitiga usando el evaluador sin cargar progreso de más y dejando la puerta a caché por petición si se mide un problema.
- **La poda no protege episodios de reglas:** una inteligente no referencia filas, así que `pruneExcessEpisodesInFeed` puede podar un episodio antiguo que solo «estaba» en una inteligente → aceptado: es la semántica de lista viva; las manuales sí siguen protegiendo vía `podcast_list_items`.
- **Categorías de texto libre:** cada feed escribe sus categorías («Historia» vs «History»); la coincidencia normalizada no unifica idiomas → v1 lo documenta y la vista previa permite comprobar el resultado antes de guardar.
- **Sorpresa por ámbito:** reglas con `podcastIds` no suscritos funcionan, pero con solo categorías y `subscribedOnly` el resultado puede ser vacío → la vista previa y el resumen de reglas lo hacen visible en la UI.
- **`revision` no detecta cambios de contenido:** un cliente que cachee el detalle por `revision` puede mostrar episodios viejos → el contrato lo deja explícito y la spec no promete lo contrario.

## Migration Plan

1. Migración Drizzle aditiva: `kind` con defecto `manual` y `rules` anulable en `podcast_lists`; las filas existentes no cambian.
2. Despliegue del backend con el evaluador y la vista previa; después la web.
3. Rollback: volver a la versión anterior ignora las columnas nuevas —ninguna lista manual se ve afectada— y las inteligentes dejan de crearse; los datos creados por la versión nueva quedan intactos aunque invisibles hasta reactualizar.
