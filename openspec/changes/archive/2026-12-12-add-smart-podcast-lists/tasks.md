# Tasks

## 1. Esquema y configuración pública

- [x] 1.1 Añadir `kind` (defecto `manual`) y `rules` anulable a `podcast_lists` en `db/schema.ts` y generar la migración con `npm run db:generate`; verificar que las listas existentes quedan como manuales en `db.test.ts`
- [x] 1.2 Publicar `features.podcastSmartLists` en `GET /api/v1/config` (verdadero solo con podcasts habilitados, sin límites nuevos) y su tipo en la web; verificar los escenarios de habilitado/deshabilitado en `config.test.ts` y `openapi.test.ts`

## 2. Evaluador de reglas y API de listas

- [x] 2.1 Definir el tipo de reglas `version: 1`, su validación zod estricta y su normalización (defectos, deduplicación, `limit` 1–200, duración mínima ≤ máxima) más la comprobación de existencia de `podcastIds` en el servicio; verificar con pruebas que crear con reglas inválidas, con reglas en modo manual o con un podcast inexistente responde `400` sin crear nada
- [x] 2.2 Implementar el evaluador único de reglas en `PodcastListsService` (ámbito suscripciones/`podcastIds`, categorías y `q` normalizados, ventana `publishedWithinDays`, estado, favorito, duración, temporada, exclusión de `removedAt`, orden con nulos al final y `limit`); verificar cada criterio y la combinación AND/OR con pruebas del servicio
- [x] 2.3 Integrar el evaluador en crear/editar/listar/detallar/`containsEpisode`/`episodeIds`: `kind` inmutable, `rules` solo en inteligentes, `revision` solo al cambiar las reglas e ítems/reordenar en smart con `400 LIST_SMART_READONLY`; verificar con pruebas de API que las manuales existentes no cambian y que los escenarios de la spec de solo lectura pasan
- [x] 2.4 Añadir `POST /podcasts/lists/preview` (con el mismo guard de auth y podcasts habilitados) y ramificar `POST /:listId/play` al evaluador con `LIST_EMPTY` si no hay resultados; verificar la vista previa (`totalCount` antes del límite e ítems tras él) y la reproducción a la cola con pruebas de API

## 3. Web

- [x] 3.1 Extender tipos y cliente (`createPodcastList`, `updatePodcastList`, nuevo `previewPodcastListRules`) con `kind`/`rules`; verificar `podcastLists.test.ts` y el typecheck de la web
- [x] 3.2 Añadir el constructor de reglas en el alta/edición de listas (vista previa en vivo y plantillas «Novedades de la semana» y «Sin escuchar»), manteniendo el flujo manual actual; verificar en pruebas de la web que guardar crea/edita la lista inteligente y que la vista previa inválida no guarda
- [x] 3.3 Mostrar el detalle inteligente como solo lectura (resumen legible de reglas, sin quitar/reordenar, reproducir como las demás) y limitar los menús «Añadir a lista» a listas manuales; verificar con pruebas de la web los estados vacío, con resultados y de reproducción

## 4. Documentación y verificación completa

- [x] 4.1 Documentar en OpenAPI los campos `kind`/`rules`, la vista previa y el error `LIST_SMART_READONLY`; verificar que `openapi.test.ts` pasa y que Swagger carga la especificación
- [x] 4.2 Ejecutar `npm run verify:full` y, tras el cambio de backend, `docker compose up --build -d` con una comprobación de humo que cree una lista inteligente por API, la previsualice y la reproduzca; verificar que la verificación completa pasa y el humo devuelve los episodios esperados

## Workflow follow-up

- Al archivar: commitear código y artefactos en la rama, fusionar a `main` y generar la release desde `main` (`node scripts/bump.js minor`, push de `main` con CI verde y después push de tags), según `AGENTS.md`.
