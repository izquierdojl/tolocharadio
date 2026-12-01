# Design

## Context

Ver `proposal.md` (motivación). Estado actual relevante:

- `podcast_queue_state` (`revision`) y `podcast_queue_items` (`position`) guardan la cola. `PodcastQueueService` gestiona `add`, `remove`, `reorder` y `clear`.
- `podcast_progress` guarda la posición por usuario y episodio. El store del reproductor la envía cada 12 s, al pausar, al saltar y también en `pagehide` y al ocultar la pestaña, **aunque no haya cambiado nada**: un dispositivo parado puede pisar un avance posterior de otro.
- El «episodio activo» solo existe en memoria del cliente. La vista de cola lo oculta mientras suena (`isQueueEpisodeActive`, `mergeQueueOrder`).
- `PodcastAutoAdvance` quita de la cola el episodio terminado y arranca el siguiente siempre desde 0. Su «siguiente» multimedia no mueve nada en la cola.
- `PlaybackEngine` solo sabe cargar un episodio reproduciéndolo.
- `usePlayerStore.stop()` lo usan el botón ✕, el avance automático y el cliente de escritorio (solo con radio). El cierre de sesión no toca el reproductor.
- La poda del catálogo protege episodios mirando `episode_id` en una lista fija de tablas.

## Goals / Non-Goals

**Goals:**

- Una sola fuente de verdad para «qué estoy escuchando» (servidor) y para «por dónde voy» (`podcast_progress`).
- Cambios de API aditivos: una PWA antigua en caché sigue funcionando.
- Ningún episodio sin terminar desaparece de la cola sin que el usuario lo pida (salvo el límite de 200).

**Non-Goals:**

- Push en tiempo real (SSE/WebSocket), control remoto o exclusión de reproducción simultánea.
- Sincronizar la radio, la velocidad o el volumen.
- Funcionamiento sin conexión.

## Decisions

### 1. Puntero `current_episode_id` fuera de `podcast_queue_items`

Columna nullable en `podcast_queue_state`, con FK a `podcast_episodes` (`on delete set null`). `items` contiene solo «a continuación»; la «posición 0» es la forma de presentarlo (`current` + `items`).

*Alternativa:* guardar el actual como elemento `position = 0` con una marca. Descartada: reordenar, encolar «a continuación», vaciar y el límite tendrían que preservar ese invariante, y «encolar en una cola vacía» se confundiría con «estar escuchando». Con el puntero aparte, `reorder` y «a continuación» no cambian de contrato.

### 2. La posición sigue viviendo en `podcast_progress`

No se duplica la posición junto al puntero. `current` se serializa como cualquier `PodcastEpisode`, con su `progress` (incluido `updatedAt`).

### 3. Transiciones transaccionales en el servidor

| Operación | Efecto |
|---|---|
| `PUT /podcasts/queue/current {episodeId, previous?}` | Quita `episodeId` de `items`; el anterior no completado entra al principio (`next`, por defecto) o al final (`end`), si cabe; fija el puntero. No-op si ya era el actual. |
| `DELETE /podcasts/queue/current?episodeId=` | Solo si coincide: pone `null` y devuelve el episodio al principio. Condicional para que un dispositivo atrasado no libere el actual de otro. |
| `DELETE /podcasts/queue/:episodeId` | Además de `items`, anula el puntero si coincide. |
| `POST /podcasts/queue` con el actual | No-op. |
| `DELETE /podcasts/queue`, `PUT .../order` | Solo `items`. |
| Progreso con `completed: true` | Quita el episodio de `items` y del puntero, en la misma transacción que el progreso. |

Todo cambio efectivo incrementa `revision`, de modo que un reordenado concurrente recibe `409` como hoy. `PUT current` no exige `baseRevision`: «reproducir esto» es una intención explícita y gana el último.

Las rutas `.../queue/current` se registran **antes** que `.../queue/:episodeId`.

Solo la finalización explícita libera: el autocompletado al 95 % ocurre mientras aún suena. Como la liberación y la selección del siguiente pueden llegar en cualquier orden y ambas convergen (completar elimina el episodio esté donde esté), no hace falta un endpoint de «avanzar». El avance automático sigue además quitando el episodio terminado con `DELETE /podcasts/queue/:episodeId` antes de seleccionar el siguiente, para que no vuelva a la cola si el envío de finalización falla.

*Alternativa:* que el progreso periódico fije el puntero implícitamente. Descartada: cualquier envío tardío de un dispositivo atrasado robaría el actual.

`GET /podcasts/queue/count` y el resumen de la portada siguen contando solo «a continuación».

### 4. El anterior vuelve a la cola

Al sustituirlo o cerrarlo, el episodio sin terminar vuelve a «a continuación», viniera o no de la cola. Una sola regla, sin guardar el origen. En el salto manual va al final (`previous: "end"`) para que «siguiente» dos veces no alterne entre los mismos dos episodios.

*Alternativa:* devolver solo los que venían de la cola. Descartada: obliga a persistir el origen y reproduce el problema actual de «lo dejé a medias y no lo encuentro».

### 5. Carga en pausa en motor y store

- `PlaybackEngine.cuePodcast(target)`: fija episodio, posición y duración con estado `paused`, sin pedir token ni asignar `audio.src`; `toggle()` conecta después aplicando el seek pendiente. Hay que asegurar que un `src` anterior (radio u otro episodio) no se reanude.
- Store: `restoreEpisode(episode, podcast)` (nueva sesión de escucha, `listenedMs = 0`), `dismiss()` (envía progreso, libera en servidor y para) y `stop()`, que sigue siendo solo local. ✕ usa `dismiss()` en podcast; logout hace `stop()` antes de revocar la sesión.
- La posición restaurada es la guardada tal cual (0 si alcanza la duración); las reglas de 5 s / 30 s se mantienen para listas y avance automático.

### 6. Sincronización por consulta, no por interceptar «play»

Un componente montado junto a `PodcastAutoAdvance` en `AppShell` consulta `GET /podcasts/queue/current` al montar, en `visibilitychange`/`focus` y cada 30 s mientras la pestaña sea visible y no haya audio activo. Solo con la funcionalidad de podcasts activa. Invalida las consultas de cola cuando cambia la `revision` o cuando el store publica un cambio.

Reglas de aplicación:

1. Nunca si hay audio activo (`connecting`, `playing`, `reconnecting`) o una emisora cargada.
2. Descartar la respuesta si el reproductor cambió mientras estaba en vuelo o hay un envío propio pendiente.
3. Mismo episodio: recargar la posición solo si `progress.updatedAt` es posterior al último que este cliente conoce (de la restauración o de la respuesta a sus envíos). Evita comparar relojes y no rebobina si fue un envío local el que falló.
4. Distinto episodio o `null`: manda el servidor.

*Alternativa:* consultar al pulsar play antes de reanudar. Descartada: añade latencia y retrasar `audio.play()` tras el gesto puede bloquearlo en iOS. *Alternativa:* SSE; desproporcionado para este caso.

### 7. Publicación desde el store

`playEpisode`, y también `toggle` al reanudar un episodio en pausa (el botón del panel no pasa por `playEpisode`), llaman a `PUT current` (con `previous: "end"` en el salto) y arrancan el temporizador de progreso. Las llamadas se encadenan para que no se crucen; repetir el actual es un no-op. Si falla, se reintenta en el temporizador de progreso mientras siga sonando; una vez en pausa, manda el servidor.

### 8. Progreso solo si hay cambios

El store recuerda la última terna (`positionSec`, `listenedMs`, `completed`) confirmada y omite envíos idénticos. Un episodio restaurado arranca con su posición como ya confirmada. No se cambia la validación del servidor.

## Risks / Trade-offs

- [Dos dispositivos sonando a la vez] → el último en seleccionar queda como actual; el otro sigue sonando y guarda solo su progreso. Si termina su episodio, el avance automático toma el actual y el del otro vuelve al principio de la cola.
- [Un dispositivo visible muestra datos atrasados hasta 30 s] → se actualiza al recuperar el foco, que es el caso habitual al cambiar de dispositivo.
- [La cola crece al «picotear» episodios] → consecuencia aceptada de no perder nada; se quitan individualmente o con «Vaciar cola».
- [Envío de progreso perdido al cerrar sin red] → ya ocurre hoy; la regla 3 evita rebobinar mientras la pestaña siga abierta.
- [Clientes antiguos en caché no publican el actual] → no rompen nada; se resuelve al actualizar la PWA.

## Migration Plan

1. Migración Drizzle que añade `current_episode_id` (revisar que sea `ALTER TABLE ... ADD` y no recree la tabla).
2. Sin relleno de datos: los usuarios empiezan sin episodio en reproducción hasta que reproducen uno; la cola existente se conserva.
3. Rollback: el código anterior ignora la columna; no hace falta revertir el esquema.
