import { addEpisodeToList, createPodcastList, removeEpisodeFromList, ApiError } from "./api.js";
import type { PodcastListSummary } from "./types.js";

/// Añade el episodio a la lista o lo quita si ya estaba. Devuelve el aviso.
export async function toggleEpisodeInList(
  list: PodcastListSummary,
  episodeId: number,
): Promise<string> {
  if (list.containsEpisode) {
    await removeEpisodeFromList(list.id, episodeId);
    return `Quitado de «${list.name}»`;
  }
  await addEpisodeToList(list.id, episodeId);
  return `Añadido a «${list.name}»`;
}

export async function createListWithEpisode(name: string, episodeId: number): Promise<string> {
  const { list } = await createPodcastList({ name });
  await addEpisodeToList(list.id, episodeId);
  return `Añadido a «${list.name}»`;
}

export const LIST_CONFLICT_MESSAGE = "La lista cambió en otra sesión. Se ha recargado.";

export function reorderErrorMessage(err: unknown): string {
  if (err instanceof ApiError && err.code === "LIST_CONFLICT") return LIST_CONFLICT_MESSAGE;
  return err instanceof Error ? err.message : "No se pudo reordenar la lista";
}
