# Proposal

## Why

Las filas de episodios del detalle de una lista (manual o inteligente) muestran título, podcast y duración, pero no la fecha de publicación del episodio. El dato ya viaja en la respuesta de la API (`publishedAt`), aunque la vista de listas lo omite, lo que impide valorar la actualidad de los episodios listados.

## What Changes

- Mostrar la fecha de publicación del episodio en cada fila del detalle de una lista, tanto en listas manuales como inteligentes.
- Reutilizar el formato de fecha ya usado en el resto de la web (`formatEpisodeDate`, por ejemplo «17 nov 2026») y omitir el texto cuando el episodio no tiene fecha (`publishedAt` nulo), sin dejar un separador huérfano.
- Mantener sin cambios la vista de la cola de reproducción, que comparte el componente de fila pero no forma parte de esta petición.

## Capabilities

### New Capabilities

- (ninguna)

### Modified Capabilities

- `podcast-lists`: la vista web del detalle de una lista (manual o inteligente) muestra la fecha de publicación de cada episodio cuando está disponible.

## Impact

- **Web**: `apps/web/src/components/podcasts/QueuePanel.tsx` (fila reutilizable y lista reordenable con opción de mostrar fecha), `apps/web/src/components/podcasts/PodcastListViews.tsx` (detalle de lista), pruebas de `PodcastListViews` y `QueuePanel`.
- **API**: sin cambios; el detalle de listas ya devuelve `publishedAt` en cada episodio.
- **Dependencias y esquema**: ninguna.
- **Riesgo**: bajo; solo afecta a la presentación de las filas del detalle de lista.
