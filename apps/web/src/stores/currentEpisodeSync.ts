/**
 * Mantiene un reproductor parado al día con el episodio en reproducción del
 * usuario: lo restaura al abrir la aplicación y refleja lo escuchado en otros
 * dispositivos. Sin React, para poder probarlo en node.
 */
import { fetchCurrentEpisode, fetchPodcast } from "../lib/api.js";
import type { PodcastEpisode } from "../lib/types.js";
import {
  computeRestorePositionSec,
  getPlayerSyncInfo,
  usePlayerStore,
} from "./player.js";

export const CURRENT_EPISODE_POLL_MS = 30_000;

function readPlayer() {
  const state = usePlayerStore.getState();
  return {
    kind: state.kind,
    episodeId: state.episode?.id ?? null,
    status: state.status,
    currentTime: state.currentTime,
    ...getPlayerSyncInfo(),
  };
}

type PlayerSnapshot = ReturnType<typeof readPlayer>;

/// Nunca se toca un reproductor con audio activo ni uno con una emisora cargada.
function canSync(player: PlayerSnapshot): boolean {
  if (player.kind === "radio" || player.pending) return false;
  return player.status === "idle" || player.status === "paused" || player.status === "failed";
}

function isUnchanged(before: PlayerSnapshot): boolean {
  const now = readPlayer();
  return (
    canSync(now) &&
    now.actions === before.actions &&
    now.status === before.status &&
    now.kind === before.kind &&
    now.episodeId === before.episodeId
  );
}

/// Para el episodio ya cargado solo manda el servidor si otro dispositivo
/// escribió después de lo último que se conoce aquí.
function hasNewerPosition(player: PlayerSnapshot, current: PodcastEpisode): boolean {
  return (
    (current.progress?.updatedAt ?? 0) > player.knownProgressUpdatedAt &&
    computeRestorePositionSec(current) !== Math.round(player.currentTime)
  );
}

export interface CurrentEpisodeSyncOptions {
  window: EventTarget;
  document: EventTarget & { visibilityState: DocumentVisibilityState };
  /** La cola cambió en el servidor desde la consulta anterior. */
  onQueueChanged: () => void;
}

/// Consulta al arrancar, al volver a primer plano y periódicamente mientras la
/// página es visible. Devuelve la función que detiene la sincronización.
export function startCurrentEpisodeSync(options: CurrentEpisodeSyncOptions): () => void {
  let stopped = false;
  let inFlight = false;
  let revision: number | null = null;

  const sync = async () => {
    if (stopped || inFlight || options.document.visibilityState !== "visible") return;
    const before = readPlayer();
    if (!canSync(before)) return;

    inFlight = true;
    try {
      const result = await fetchCurrentEpisode();
      if (stopped) return;
      if (revision !== null && result.revision !== revision) options.onQueueChanged();
      revision = result.revision;
      if (!isUnchanged(before)) return;

      const { current } = result;
      if (!current) {
        if (before.kind === "podcast") usePlayerStore.getState().unload();
        return;
      }
      if (before.episodeId === current.id && !hasNewerPosition(readPlayer(), current)) return;

      const { podcast } = await fetchPodcast(current.podcastId);
      if (stopped || !isUnchanged(before)) return;
      usePlayerStore.getState().restoreEpisode(current, podcast);
    } catch {
      // Sin conexión: se conserva el estado y se reintenta en la siguiente consulta.
    } finally {
      inFlight = false;
    }
  };

  const trigger = () => void sync();
  options.window.addEventListener("focus", trigger);
  options.document.addEventListener("visibilitychange", trigger);
  const timer = setInterval(trigger, CURRENT_EPISODE_POLL_MS);
  trigger();

  return () => {
    stopped = true;
    clearInterval(timer);
    options.window.removeEventListener("focus", trigger);
    options.document.removeEventListener("visibilitychange", trigger);
  };
}
