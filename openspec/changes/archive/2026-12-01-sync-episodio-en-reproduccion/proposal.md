# Proposal

## Why

La cola y el progreso de cada episodio ya se sincronizan, pero el servidor no sabe **qué episodio se está escuchando**. Al cambiar de dispositivo, el episodio que se dejó a medias solo se encuentra en «Continuar escuchando», mezclado con todos los demás empezados: no aparece en el reproductor ni en la cola. Se quiere poder saltar entre dispositivos y continuar con solo pulsar play, con un modelo similar al de Pocket Casts.

## What Changes

- El servidor guarda por usuario un único **episodio en reproducción**, además de la cola. Su posición es el progreso del episodio que ya se sincroniza.
- La cola pasa a entenderse como **«en reproducción» (posición 0) + «a continuación» (posiciones 1 y siguientes)**. La respuesta de la cola añade el campo `current`; `items` contiene solo lo que viene a continuación.
- Al abrir la aplicación, el episodio en reproducción aparece **en el panel inferior, en pausa y en la posición sincronizada**, sin reproducirse solo.
- Un reproductor en pausa y visible se actualiza con lo escuchado en otros dispositivos.
- Reproducir un episodio lo convierte en el episodio en reproducción. El anterior, si no está terminado, vuelve al **principio de «a continuación»** (haya salido de la cola o no); no se pierde.
- Al terminar un episodio, sale de reproducción y el primero de «a continuación» ocupa su lugar, **reanudando su posición guardada** (hoy empieza desde 0).
- El botón ✕ del reproductor quita el episodio de reproducción y lo devuelve al principio de «a continuación».
- La tecla multimedia «siguiente» manda el episodio saltado al final de la cola.
- **Vaciar cola** vacía solo «a continuación»; el episodio en reproducción se conserva.
- La vista de cola **deja de ocultar** el episodio activo: lo muestra destacado en la cabecera, sonando o en pausa.
- Se corrige que un dispositivo parado pueda **sobrescribir** con su posición antigua el avance hecho en otro (hoy reenvía el progreso al ocultar o cerrar la pestaña).

Fuera de alcance: sincronizar la radio en directo, control remoto entre dispositivos y actualización instantánea por push.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `podcast-library`: la cola incorpora el episodio en reproducción (estado en servidor, selección, liberación y vista), cambian el avance automático y el vaciado, y desaparece el requisito de ocultar el episodio activo en la vista de cola.
- `podcast-playback`: el reproductor publica, restaura y actualiza el episodio en reproducción, solo envía progreso cuando hay cambios locales y redefine el salto al siguiente.

## Impact

- **Base de datos**: una columna nueva en `podcast_queue_state` y su migración Drizzle.
- **API** (cambios aditivos, compatibles): campo `current` en `GET /api/v1/podcasts/queue`; endpoints nuevos `GET`, `PUT` y `DELETE /api/v1/podcasts/queue/current`; el progreso con `completed: true` retira el episodio de reproducción y de la cola. OpenAPI actualizado.
- **Backend**: servicio de cola, servicio de progreso y poda de episodios del catálogo.
- **Web**: motor y store del reproductor, `PodcastAutoAdvance`, vista y panel de cola, cierre de sesión. El cliente de escritorio hereda los cambios de la web, sin tocar `apps/desktop`.
- Sin dependencias nuevas.
