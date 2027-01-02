import { useQuery } from "@tanstack/react-query";
import { fetchPublicConfig } from "../lib/api.js";
import { isPodcastSharingEnabled } from "../lib/podcastShare.js";

export function usePodcastSharingEnabled(): boolean {
  const { data } = useQuery({
    queryKey: ["config"],
    queryFn: fetchPublicConfig,
    staleTime: Infinity,
  });
  return isPodcastSharingEnabled(data);
}
