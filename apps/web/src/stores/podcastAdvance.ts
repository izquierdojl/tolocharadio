/**
 * Paso al siguiente episodio de la cola, al terminar el actual o al pedirlo
 * desde los controles multimedia. Sin React, para poder probarlo en node.
 */
import {
  fetchPodcast,
  fetchPodcastEpisodes,
  fetchPodcastQueue,
  removeEpisodeFromQueue,
} from "../lib/api.js";
import { nextQueueEpisode } from "../lib/podcastQueue.js";
import type { PodcastEpisode } from "../lib/types.js";
import { usePlayerStore } from "./player.js";

/// Reproduce un episodio de la cola reanudando su posición guardada.
async function playFromQueue(queued: PodcastEpisode, previous?: "end"): Promise<void> {
  const [{ podcast }, page] = await Promise.all([
    fetchPodcast(queued.podcastId),
    fetchPodcastEpisodes(queued.podcastId, { limit: 100 }),
  ]);
  const episode = page.items.find((item) => item.id === queued.id) ?? queued;
  usePlayerStore.getState().playEpisode(episode, podcast, { previous });
}

/// Al terminar un episodio, lo retira de la cola y reproduce el siguiente pendiente.
export async function advanceAfterEnded(
  ended: PodcastEpisode,
  onQueueChanged: () => void,
): Promise<void> {
  let next: PodcastEpisode | null = null;

  try {
    // Se quita antes de elegir el siguiente: si el envío de finalización
    // hubiera fallado, el terminado volvería a la cola al cambiar el actual.
    const { queue } = await removeEpisodeFromQueue(ended.id);
    next = nextQueueEpisode(queue.items, ended.id);
  } catch {
    // Sin cola accesible: el episodio termina y el reproductor se detiene.
  }

  onQueueChanged();

  if (!next) {
    usePlayerStore.getState().stop();
    return;
  }

  try {
    await playFromQueue(next);
  } catch {
    usePlayerStore.getState().stop();
  }
}

/// Salta al primer episodio a continuación; el saltado queda al final de la cola.
export async function skipToNextEpisode(): Promise<void> {
  const { kind, episode } = usePlayerStore.getState();
  if (kind !== "podcast" || !episode) return;

  try {
    const { queue } = await fetchPodcastQueue();
    const next = nextQueueEpisode(queue.items, episode.id);
    if (!next) return;
    await playFromQueue(next, "end");
  } catch {
    // Sin cola disponible: se mantiene la reproducción actual.
  }
}
