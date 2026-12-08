import { fetchPodcast, playPodcastList } from "../lib/api.js";
import type { PodcastQueue } from "../lib/types.js";
import { usePlayerStore } from "./player.js";

/// Inserta la lista delante de la cola y hace sonar el episodio que queda en cabeza.
export async function startPodcastList(listId: number): Promise<PodcastQueue> {
  const { queue } = await usePlayerStore
    .getState()
    .publishQueueChange(() => playPodcastList(listId));
  const { current } = queue;
  if (!current) return queue;

  const player = usePlayerStore.getState();
  if (player.kind === "podcast" && player.episode?.id === current.id) {
    // Ya está cargado: reiniciarlo perdería la posición.
    if (player.status === "paused") player.toggle();
    else if (player.status === "failed") player.retry();
    else if (player.status === "idle") player.playEpisode(current, player.podcast!);
    return queue;
  }

  const { podcast } = await fetchPodcast(current.podcastId);
  usePlayerStore.getState().playEpisode(current, podcast);
  return queue;
}
