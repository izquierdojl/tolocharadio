import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { advanceAfterEnded, skipToNextEpisode } from "../../stores/podcastAdvance.js";
import {
  registerEpisodeEndedHook,
  registerPodcastQueueActionHandler,
  usePlayerStore,
} from "../../stores/player.js";

/// Conecta el fin de episodio y las teclas multimedia con la cola de reproducción.
export function PodcastAutoAdvance() {
  const queryClient = useQueryClient();

  useEffect(() => {
    registerEpisodeEndedHook((episode) =>
      advanceAfterEnded(episode, () => {
        void queryClient.invalidateQueries({ queryKey: ["podcast-queue"] });
        void queryClient.invalidateQueries({ queryKey: ["podcast-queue-count"] });
        void queryClient.invalidateQueries({ queryKey: ["podcast-home"] });
      }),
    );

    return () => registerEpisodeEndedHook(null);
  }, [queryClient]);

  useEffect(() => {
    registerPodcastQueueActionHandler((action) => {
      if (action === "next") {
        void skipToNextEpisode();
        return;
      }
      const player = usePlayerStore.getState();
      if (player.kind === "podcast") player.seek(0);
    });

    return () => registerPodcastQueueActionHandler(null);
  }, []);

  return null;
}
