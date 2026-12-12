# Proposal

## Why

Las listas de podcast actuales son manuales: el usuario debe añadir episodio a episodio, y no pueden expresar «las novedades de esta semana de estos podcasts» ni «sin escuchar de este tema». Eso obliga a mantener listas a mano que quedan viejas en cuanto se publican episodios nuevos. Las listas inteligentes, definidas por reglas evaluadas en el servidor, permiten agrupar episodios por tema, podcast, ventana temporal y filtros, y son consumibles igual desde la web que desde la API pública (p. ej. una app Android), sin que cada cliente tenga que evaluar reglas por su cuenta.

## What Changes

- Nuevo tipo de lista `smart` junto a las manuales existentes (`kind: "manual" | "smart"`, manual por defecto para retrocompatibilidad), con reglas tipadas y versionadas (`rules.version: 1`) guardadas en la propia lista.
- Evaluación en el servidor en cada lectura: el detalle, el conteo del resumen, la pertenencia (`containsEpisode`) y la reproducción (`POST /:listId/play`) resuelven las reglas en ese momento; no se materializan filas en `podcast_list_items`.
- Criterios v1, combinados en AND entre grupos y OR dentro de cada lista: ámbito (suscripciones por defecto; `podcastIds` explícitos mandan aunque no haya suscripción), `podcastIds`, categorías del podcast, texto `q` en el título, ventana relativa `publishedWithinDays`, estado de escucha (`all|unplayed|in_progress|completed`), `favoritesOnly`, duración mínima/máxima y temporada. Orden por `sort` de las reglas y tamaño acotado con `limit` (por defecto y máximo 200).
- Las listas inteligentes son de solo lectura: añadir/quitar ítems o reordenar sobre una devuelve error controlado; `revision` solo cambia al editar las reglas.
- Endpoint de vista previa de reglas para que web y clientes evalúen el resultado antes de guardar.
- Constructor en la web (selector de criterios con vista previa y plantillas como «novedades de la semana» o «sin escuchar de un podcast») y detalle de solo lectura con el resumen de reglas.
- `GET /api/v1/config` anuncia la capacidad de listas inteligentes para que los clientes la detecten.
- Fuera de alcance v1: etiquetas por episodio en la ingesta (el «tema» es la categoría del podcast y el texto en el título), fechas absolutas, exclusiones/inclusiones manuales, paginación del resultado y convertir/congelar una lista inteligente como manual.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `podcast-lists`: nuevo tipo de lista inteligente definida por reglas con evaluación en servidor, solo lectura, vista previa y reproducción.
- `public-api`: `GET /api/v1/config` anuncia la capacidad de listas inteligentes.

## Impact

- **API**: `POST/PATCH /api/v1/podcasts/lists` aceptan `kind` y `rules`; nuevo `POST /api/v1/podcasts/lists/preview`; el detalle, el listado (conteo y `containsEpisode`), el play y las rutas de ítems/orden se comportan según el tipo de lista. Documentación OpenAPI actualizada.
- **Datos**: migración mínima en `podcast_lists` para `kind` y reglas; las listas existentes quedan como manuales sin cambios. Sin tabla nueva de ítems para las inteligentes.
- **Servicios**: un único evaluador de reglas reutilizado por resumen, detalle, pertenencia, reproducción y vista previa; reutiliza progreso/favoritos ya cargados por el catálogo. Sin cambios en la ingesta de feeds.
- **Web**: ajustes en tipos/cliente de listas, constructor de reglas en el alta/edición y vista de detalle de solo lectura.
- **Compatibilidad**: ningún cambio incompatible — los clientes actuales siguen viendo listas manuales; las inteligentes solo aparecen si el cliente las crea.
