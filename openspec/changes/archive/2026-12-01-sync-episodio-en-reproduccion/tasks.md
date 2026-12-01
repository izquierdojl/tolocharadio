# Tasks

## 1. Datos y servicio de cola

- [x] 1.1 Añadir `current_episode_id` a `podcast_queue_state` en `apps/api/src/db/schema.ts` (FK con `on delete set null`) y generar la migración con `npm run db:generate`; verificar que el SQL no recrea la tabla y que `test/db.test.ts` pasa conservando una cola preexistente
- [x] 1.2 Implementar en `PodcastQueueService` `current` en la vista, selección (con `previous` y límite), liberación condicional y retirada por finalización, y adaptar `add` y `remove` al episodio actual (design.md, decisión 3); verificar con casos en `test/podcasts-queue-favorites.test.ts` que cubran cada escenario de `specs/podcast-library`, incluidos revisión y aislamiento entre usuarios
- [x] 1.3 Retirar el episodio de cola y reproducción desde `PodcastProgressService` solo con `completed: true`, en la misma transacción; verificar en `test/podcasts-progress.test.ts` la finalización explícita, el autocompletado (no retira) y que el orden «seleccionar siguiente / completar» converge en ambos sentidos
- [x] 1.4 Proteger el episodio en reproducción en la poda de `catalog.ts`; verificar con un test que un feed de más de 500 episodios no elimina un episodio actual sin progreso

## 2. API

- [x] 2.1 Añadir `GET`, `PUT` y `DELETE /podcasts/queue/current` antes de `/podcasts/queue/:episodeId`, con validación de entrada; verificar con tests HTTP los códigos `200`, `400`, `401` y `404 EPISODE_NOT_FOUND`
- [x] 2.2 Documentar en `openapi.ts` el campo `current` y las tres operaciones nuevas; verificar ampliando `test/openapi.test.ts` y con `npm test --workspace @tolocharadio/api`

## 3. Reproductor web

- [x] 3.1 Añadir `cuePodcast` a `PlaybackEngine`; verificar en `playbackEngine.test.ts` que no pide token ni reproduce, que `seek` en pausa se aplica al reproducir y que no se reanuda un `src` anterior de radio o de otro episodio
- [x] 3.2 Añadir tipos y funciones de API para `current` en `lib/types.ts` y `lib/api.ts`; verificar con `npm run typecheck --workspace @tolocharadio/web`
- [x] 3.3 En `stores/player.ts`, enviar progreso solo ante cambios no confirmados y recordar el último `updatedAt` conocido; verificar con tests nuevos del store que ocultar o cerrar tras pausar o restaurar no reenvía, y que un envío fallido se reintenta
- [x] 3.4 Implementar en el store `restoreEpisode`, `dismiss` y la publicación del actual desde `playEpisode` y al reanudar con `toggle` (llamadas encadenadas y reintento mientras suena); usar `dismiss` en el botón ✕ de `PlayerBar` y vaciar el reproductor antes de revocar la sesión en logout; verificar con tests del store que cubran «Publicación del episodio en reproducción desde el reproductor»
- [x] 3.5 Crear el componente de sincronización montado en `AppShell` (montaje, foco, visibilidad y sondeo de 30 s, reglas de la decisión 6, invalidación de consultas de cola); verificar con tests de componente y temporizadores simulados los escenarios de restauración y actualización en pausa de `specs/podcast-playback`
- [x] 3.6 Adaptar `PodcastAutoAdvance`: quitar el terminado antes de promover el siguiente, reanudando su posición, y mandar el saltado al final con «siguiente»; verificar con tests de fin de episodio (con y sin cola) y de salto (con y sin cola)

## 4. Vista de cola

- [x] 4.1 Mostrar en `PodcastQueue`/`QueuePanel` la cabecera «En reproducción» (reproducir/pausar, quitar, sin arrastre, afectada por el filtro) y la lista numerada desde 1, con su aviso cuando solo queda el actual; verificar con tests de componente los escenarios de «Episodio en reproducción en la cabecera de la vista de cola»
- [x] 4.2 Eliminar la ocultación del activo (`isQueueEpisodeActive` si queda sin uso, `mergeQueueOrder`, `keepEpisodeId` en la web) y ajustar «Vaciar cola» y su diálogo a «a continuación»; verificar que `podcastQueue.test.ts` queda actualizado y que `npm run lint` no detecta código sin uso
- [x] 4.3 Documentar en `README.md` la sincronización del episodio en reproducción entre dispositivos; verificar que la descripción coincide con las specs

## 5. Integración

- [x] 5.1 Ejecutar `npm run verify:full` y comprobar que termina sin errores
- [x] 5.2 Ejecutar `docker compose up --build -d` y hacer smoke con dos navegadores: dejar un episodio a medias en uno, continuarlo en el otro, volver al primero sin que se rebobine y comprobar cola, avance automático y botón ✕
  - Nota: `docker-compose.yml` no define `build` y usa un volumen con datos reales, así que se hizo con `docker build` y un contenedor desechable (`/data` en tmpfs), con dos contextos de Chromium y audio de prueba interceptado.
