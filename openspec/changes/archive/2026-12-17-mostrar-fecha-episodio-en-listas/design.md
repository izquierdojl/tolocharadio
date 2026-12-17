# Design

## Context

El detalle de una lista (`ListDetailView` en `PodcastListViews.tsx`) pinta sus episodios con `SortableEpisodeList` (`QueuePanel.tsx`), que también usa la cola de reproducción. Ambas vistas comparten `QueueRow`, cuya línea secundaria muestra «podcast · duración» sin fecha. El episodio ya llega con `publishedAt` desde la API porque el detalle reutiliza el formato de ítem del catálogo; no hace falta tocar backend ni tipos.

## Goals / Non-Goals

**Goals:**

- Mostrar la fecha de publicación en las filas del detalle de lista (manuales e inteligentes).
- Reutilizar `formatEpisodeDate` para mantener el formato de fecha existente en la web.
- Omitir la fecha sin dejar separadores sueltos cuando `publishedAt` es nulo.

**Non-Goals:**

- Cambiar la presentación de la cola de reproducción.
- Alterar la API, el esquema de datos o la búsqueda/orden de listas inteligentes.

## Decisions

### Opción explícita en la fila compartida, no cambio global de `QueueRow`

`QueueRow` aceptará un indicador opcional (`showPublishedDate`) que, activado, añade la fecha a la línea de metadatos; `SortableEpisodeList` lo reenviará a las filas y `ListDetailView` lo activará. La cola de reproducción no lo activará, por lo que su UI queda igual.

Alternativa considerada: añadir siempre la fecha en `QueueRow`. Se descarta porque el usuario pidió la fecha en la vista de listas y cambiar la cola amplía el alcance visible sin necesidad.

### Línea de metadatos con partes condicionales

La línea secundaria se construirá como lista de segmentos no vacíos unidos por « · », en el orden actual con la fecha intercalada: podcast, fecha de publicación (si existe) y duración (si existe). La fecha usará `formatEpisodeDate(episode.publishedAt)` y se mostrará con `tabular-nums` ya presente. El `title` de la línea incluirá la fecha cuando se muestre, para que no se trunque sin acceso al valor completo.

Alternativa considerada: renderizar la fecha en un elemento separado. Se descarta para no romper la estructura visual compacta de la fila y conservar una única línea truncable.

## Risks / Trade-offs

- **Filas más largas en móvil** → la línea ya es truncable y añade la fecha dentro de esa misma línea; el `title` conserva el detalle.
- **Formato dependiente de locale** → se reutiliza `formatEpisodeDate`, idéntico al de `EpisodeRow`, evitando formatos divergentes.
