# Tasks

## 1. Fecha de publicación en las filas del detalle de lista

- [x] 1.1 Añadir una opción `showPublishedDate` a `QueueRow` y `SortableEpisodeList` en `apps/web/src/components/podcasts/QueuePanel.tsx` para intercalar la fecha formateada con `formatEpisodeDate` entre podcast y duración, omitiendo segmentos vacíos y sin cambiar la cola por defecto; verificar que `QueuePanel.test.tsx` sigue pasando y que las filas sin fecha conservan «podcast · duración» sin separadores sueltos
- [x] 1.2 Activar `showPublishedDate` en `ListDetailView` (`apps/web/src/components/podcasts/PodcastListViews.tsx`) para listas manuales e inteligentes y ampliar `PodcastListViews.test.tsx` con pruebas de lista manual con fecha, lista inteligente con fecha y episodio sin fecha; verificar que esas pruebas pasan con el comando de tests del workspace web
- [x] 1.3 Ejecutar `npm run verify:full` para confirmar typecheck, lint, tests de todos los workspaces y build

## Workflow follow-up

- Al archivar: commitear código y artefactos en la rama feature, fusionar a `main` y generar la release desde `main` (`node scripts/bump.js minor`, push de `main` con CI verde y después push de tags), según `AGENTS.md`.
