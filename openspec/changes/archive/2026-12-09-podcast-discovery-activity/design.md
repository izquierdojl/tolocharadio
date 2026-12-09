# Design

## Context

Ver `proposal.md` para la motivación. El estado actual que condiciona el diseño:

- `PodcastDiscoveryService` (`apps/api/src/services/podcasts/discovery.ts`) normaliza los resultados de Apple y Podcast Index a `PodcastSearchResult` y cachea búsquedas (5 min por defecto) y rankings (3 h).
- El ranking resuelve los `feedUrl` con un único `itunes.apple.com/lookup` en lote (`entity=podcast`); la búsqueda usa directamente `itunes.apple.com/search`.
- La tarjeta `PodcastSearchResultCard` es compartida por resultados de búsqueda y por la sección «Populares».
- Apple devuelve `releaseDate` (último episodio) y `trackCount` (episodios) tanto en `/search` como en `/lookup`.
- Apple permite pedir los últimos episodios de varios podcasts en una sola llamada: `GET /lookup?id=<ids>&entity=podcastEpisode&limit=N` devuelve el objeto del podcast y hasta N episodios por id. Medido con 50 ids y `limit=4`: ~605 KB y ~3,5 s.
- Podcast Index devuelve `newestItemPubdate` y `episodeCount` en la búsqueda, pero no las fechas de los episodios recientes ni un endpoint batch equivalente.

## Goals / Non-Goals

**Goals:**

- Añadir `latestEpisodeAt`, `episodeCount` y `estimatedFrequency` a búsqueda y ranking sin cambiar el orden ni el resto del contrato.
- Calcular la cadencia en el servidor con una sola llamada extra en búsqueda y reutilizando el lookup del ranking.
- Degradar a `null` sin romper el descubrimiento cuando no haya datos o falle el enriquecimiento.
- Mostrar la actividad en la tarjeta compartida sin desbordar en móvil.

**Non-Goals:**

- Leer feeds RSS de los resultados de descubrimiento.
- Ordenar o filtrar por actividad.
- Calcular cadencia con Podcast Index (se deja a `null`).
- Modificar suscripciones, catálogo local o la pantalla de detalle.

## Decisions

### 1. Fuente de datos: metadatos del directorio, no feeds

Se usan `releaseDate`/`trackCount` de Apple y `newestItemPubdate`/`episodeCount` de Podcast Index. La cadencia se estima con las fechas de los últimos episodios que Apple devuelve en el lookup.

Alternativas descartadas:

- **Leer el RSS de cada resultado**: exacto y agnóstico de proveedor, pero 20-50 descargas por listado, con timeouts de hasta 8 s, caché adicional y más superficie SSRF.
- **Un lookup por podcast**: multiplica las peticiones y la latencia.
- **Solo `releaseDate` + `trackCount`**: no permite estimar intervalos sin la fecha del primer episodio.

### 2. Estrategia de lookup en Apple

- **Ranking**: `lookupPodcasts` pasa de `entity=podcast` a `entity=podcastEpisode&limit=4` con los mismos ids y chunks de 50. En la misma respuesta se mapean los objetos de podcast (`wrapperType=track`, `kind=podcast`) y se agrupan los episodios por `collectionId`. `latestEpisodeAt` es el máximo entre `releaseDate` del podcast y la fecha del episodio más reciente.
- **Búsqueda**: tras mapear `/search`, se recopila el `collectionId` de cada resultado y se hace un lookup batch con `entity=podcastEpisode&limit=4` (mismo `LOOKUP_CHUNK`). Se actualizan fecha y número de episodios con los datos del lookup y se calcula la cadencia. La llamada va dentro de `try/catch`: si falla, se devuelven los resultados de `/search` con `estimatedFrequency: null`.
- **Podcast Index**: se mapean `newestItemPubdate` (segundos → milisegundos) y `episodeCount`; `estimatedFrequency` queda a `null`. No se hace fallback a Apple por `itunesId` para no mezclar proveedores.

### 3. Estimación de la cadencia

1. Reunir las fechas de los episodios recientes (máximo 4 por podcast) y la fecha del podcast.
2. Descartar duplicados exactos y ordenar de más antigua a más reciente.
3. Calcular los intervalos entre fechas consecutivas, descartando los no positivos.
4. Si no queda ningún intervalo, `estimatedFrequency = null`.
5. Calcular la mediana de los intervalos y clasificarla:

| Mediana (días) | Etiqueta |
|---|---|
| < 1,5 | `daily` |
| < 4 | `several-per-week` |
| < 11 | `weekly` |
| < 20 | `biweekly` |
| < 50 | `monthly` |
| < 130 | `quarterly` |
| ≥ 130 | `sporadic` |

Se usa la mediana porque aguanta tráilers, especiales y pausas puntuales mejor que la media. Con 4 episodios hay 3 intervalos, suficientes para que un intervalo atípico no domine. Se probó también `limit=3` (~2,8 s con 50 ids): es más rápido pero con solo 2 intervalos una pausa larga puede falsear la etiqueta. Se puede bajar a 3 si el rendimiento en producción lo exige.

La fecha del último episodio NO se estima: si no hay ninguna fecha disponible, es `null`.

### 4. Contrato de API

```ts
export type PodcastUpdateFrequency =
  | "daily"
  | "several-per-week"
  | "weekly"
  | "biweekly"
  | "monthly"
  | "quarterly"
  | "sporadic";

export interface PodcastSearchResult {
  // campos actuales...
  latestEpisodeAt: number | null;   // epoch ms
  episodeCount: number | null;
  estimatedFrequency: PodcastUpdateFrequency | null;
}
```

Los tres campos son obligatorios en el esquema OpenAPI (nullable). Se actualizan `apps/api/src/openapi.ts` y `apps/web/src/lib/types.ts`. No hay migración de datos.

### 5. Errores y caché

- El enriquecimiento de la búsqueda es best-effort: un fallo del lookup de episodios no cambia el estado HTTP ni el resto del resultado.
- El ranking conserva su comportamiento actual: si el lookup falla, el ranking falla como hoy, porque de esa llamada dependen también los `feedUrl`.
- No se añade una caché nueva: los resultados enriquecidos se guardan en las cachés existentes (`cache` de búsqueda y `topCache`). Una consulta repetida dentro del TTL no vuelve a pedir episodios.
- Una caché separada por `collectionId` queda como optimización futura si se detecta tráfico repetido entre búsquedas y ranking.

### 6. Presentación en la web

- `PodcastSearchResultCard` añade una línea de metadatos entre la descripción y la fila de categorías/suscripción, solo si hay algún dato de actividad:
  - `Últ. episodio 18 nov 2026 (hace 3 semanas)`
  - `· 32 episodios`
  - `· ~semanal`
- Etiquetas en `apps/web/src/lib/podcastFormat.ts`:

| Valor | Texto |
|---|---|
| `daily` | `~diario` |
| `several-per-week` | `~varias veces por semana` |
| `weekly` | `~semanal` |
| `biweekly` | `~quincenal` |
| `monthly` | `~mensual` |
| `quarterly` | `~trimestral` |
| `sporadic` | `~esporádico` |

- La antigüedad relativa usa días, semanas, meses y años; las fechas futuras se muestran como «hoy».
- Si `latestEpisodeAt` tiene más de 365 días, la fecha se muestra en ámbar y se añade el aviso «Sin actividad reciente».
- La línea usa `flex flex-wrap` y texto pequeño para no desbordar en móvil; el icono de calendario es decorativo (`aria-hidden`).
- Los campos `null` se omiten individualmente, sin placeholders.

## Risks / Trade-offs

- **Latencia del ranking en frío**: ~3,5 s con 50 ids frente a ~1,4 s actuales. Mitigación: caché de 3 h y estado de carga existente; si molesta, bajar a `limit=3` o separar el lookup de episodios.
- **Respuesta de Apple más grande** (~605 KB): Mitigación: timeout actual de 8 s, chunks de 50 y caché; vigilar errores 5xx de Apple.
- **Metadatos del directorio desactualizados**: Apple puede no haber rastreado el feed. Mitigación: usar la fecha más reciente entre podcast y episodios del lookup; documentar que es información del directorio.
- **Podcast Index sin cadencia**: la UI omite la etiqueta. Mitigación: limitación documentada; se puede añadir fallback por `itunesId` en otro cambio.
- **Cambio de `entity` en el lookup del ranking**: si Apple deja de devolver los objetos de podcast con `podcastEpisode`, el ranking se quedaría sin `feedUrl`. Mitigación: los tests deben cubrir la respuesta combinada; si se detecta en producción, volver a dos lookups.
- **Fechas duplicadas o futuras**: Mitigación: deduplicar timestamps, ignorar intervalos no positivos y normalizar fechas futuras en la UI.

## Migration Plan

No requiere migración de base de datos ni cambios de configuración. Los campos nuevos son aditivos; un cliente antiguo los ignora y un servidor antiguo no los envía (la web los trata como ausentes). Rollback: revertir el commit; no quedan datos persistidos que limpiar.

## Open Questions

Ninguna que afecte al contrato o al enfoque. El fallback de cadencia para Podcast Index y el filtro/orden por actividad quedan explícitamente fuera de este cambio.
