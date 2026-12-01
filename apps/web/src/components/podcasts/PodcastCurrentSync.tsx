import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchPublicConfig } from "../../lib/api.js";
import { useAuthStore } from "../../stores/auth.js";
import { startCurrentEpisodeSync } from "../../stores/currentEpisodeSync.js";
import { registerCurrentEpisodeChangedHook } from "../../stores/player.js";

/// Sincroniza el episodio en reproducción entre dispositivos mientras haya sesión.
export function PodcastCurrentSync() {
  const queryClient = useQueryClient();
  const status = useAuthStore((s) => s.status);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const { data: config } = useQuery({
    queryKey: ["config"],
    queryFn: fetchPublicConfig,
    staleTime: Infinity,
  });
  const enabled = status === "authenticated" && Boolean(config?.features?.podcasts);

  useEffect(() => {
    if (!enabled) return;
    const refreshQueue = () => {
      void queryClient.invalidateQueries({ queryKey: ["podcast-queue"] });
      void queryClient.invalidateQueries({ queryKey: ["podcast-queue-count"] });
      void queryClient.invalidateQueries({ queryKey: ["podcast-home"] });
    };
    registerCurrentEpisodeChangedHook(refreshQueue);
    const stop = startCurrentEpisodeSync({ window, document, onQueueChanged: refreshQueue });
    return () => {
      stop();
      registerCurrentEpisodeChangedHook(null);
    };
  }, [enabled, userId, queryClient]);

  return null;
}
