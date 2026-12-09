# Proposal

## Why

Hoy las tarjetas de descubrimiento (resultados de búsqueda y sección «Populares») solo muestran título, autor, portada, categorías y descripción. No hay forma de saber si un podcast sigue publicando antes de suscribirse: un programa abandonado puede parecer tan atractivo como uno activo. Mostrar la fecha del último episodio, el número de episodios y una estimación de la frecuencia de publicación permite decidir con información sin abrir cada podcast.

## What Changes

- `PodcastSearchResult` (búsqueda y ranking) incorpora tres campos nuevos:
  - `latestEpisodeAt`: fecha de publicación del último episodio en milisegundos, o `null`.
  - `episodeCount`: número de episodios conocido por el directorio, o `null`.
  - `estimatedFrequency`: etiqueta de cadencia estimada (`daily`, `several-per-week`, `weekly`, `biweekly`, `monthly`, `quarterly`, `sporadic`) o `null`.
- La fecha y el número de episodios salen de los metadatos del directorio: `releaseDate`/`trackCount` en Apple y `newestItemPubdate`/`episodeCount` en Podcast Index.
- La cadencia se estima en el servidor con la mediana de los intervalos entre los últimos 4 episodios de Apple, ignorando publicaciones con la misma marca de tiempo. Con menos de 2 fechas válidas queda a `null`.
- El ranking reutiliza su lookup actual, que pasa a pedir también episodios (`entity=podcastEpisode&limit=4`) en la misma llamada. La búsqueda hace una llamada de enriquecimiento adicional, cacheada junto con la respuesta.
- Si el enriquecimiento falla, la búsqueda y el ranking siguen devolviendo sus resultados con `estimatedFrequency: null`; nunca se rompe el descubrimiento por no poder estimar la cadencia.
- Con `PODCAST_DISCOVERY_PROVIDER=podcastindex` se muestran fecha y número de episodios, pero la frecuencia queda a `null` porque su API de búsqueda no expone los episodios. La interfaz omite los datos que no existan.
- Las tarjetas de descubrimiento muestran una línea compacta con la fecha del último episodio (y su antigüedad relativa), el número de episodios y la cadencia estimada. Si el último episodio tiene más de un año, la fecha se resalta en ámbar.
- Sin lectura de feeds RSS, sin cambios en el catálogo local y sin nuevas variables de entorno.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `podcast-catalog`: los endpoints de búsqueda y ranking exponen los metadatos de actividad y la cadencia estimada, con degradación a `null` cuando no hay datos o el proveedor no los ofrece.
- `web-ui`: las tarjetas de descubrimiento de búsqueda y «Populares» muestran la actividad del podcast sin desbordar ni romper el layout existente.

## Impact

- API: `apps/api/src/services/podcasts/discovery.ts` (mapeo de proveedores, lookup de episodios, cálculo de cadencia, caché), `apps/api/src/openapi.ts` (esquema `PodcastSearchResult`).
- Web: `apps/web/src/lib/types.ts`, `apps/web/src/lib/podcastFormat.ts` (etiquetas y antigüedad), `apps/web/src/components/podcasts/PodcastSearchResultCard.tsx` y sus tests.
- Tests de API del ranking y de búsqueda de directorio; tests unitarios del cálculo de cadencia y de la tarjeta.
- Sin cambios de esquema de base de datos, sin dependencias nuevas y sin variables de entorno nuevas.
- Coste: el ranking en frío pasa a hacer un lookup con episodios (~3,5 s para 50 podcasts, medido), cacheado 3 h; la búsqueda añade una llamada cacheada 5 min. El resto de pantallas no se ve afectado.
- Fuera de alcance: ordenar o filtrar por actividad, leer los feeds RSS de los resultados, cambiar la lista de suscripciones y calcular cadencia con Podcast Index.
