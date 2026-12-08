import { create } from "zustand";
import type {
  PlaybackRate,
  PodcastEpisode,
  PodcastQueue,
  PodcastSummary,
  Station,
} from "../lib/types.js";
import {
  ensureValidToken,
  fetchPlaybackStatus,
  issueEpisodePlaybackToken,
  livePlaybackUrl,
  playbackUrl,
  releaseCurrentEpisode,
  removeEpisodeFromQueue,
  saveEpisodeProgress,
  setCurrentEpisode,
} from "../lib/api.js";
import { PlaybackEngine, type PlaybackStatus } from "../lib/playbackEngine.js";
import { supportsNativeHls } from "../lib/playbackSupervisor.js";
import { toast } from "sonner";
import { registerBeforeLogout } from "./auth.js";

export type EpisodeEndedHook = (
  episode: PodcastEpisode,
  podcast: PodcastSummary,
) => void | Promise<void>;

let episodeEndedHook: EpisodeEndedHook | null = null;

export function registerEpisodeEndedHook(hook: EpisodeEndedHook | null): void {
  episodeEndedHook = hook;
}

let currentChangedHook: (() => void) | null = null;

/// Avisa cuando este dispositivo cambia el episodio en reproducción en el servidor.
export function registerCurrentEpisodeChangedHook(hook: (() => void) | null): void {
  currentChangedHook = hook;
}

export interface PlayerSyncInfo {
  /** Aumenta con cada acción que altera lo que hay cargado en el reproductor. */
  actions: number;
  /** Hay envíos propios (progreso o episodio en reproducción) sin respuesta. */
  pending: boolean;
  /** Última versión del progreso del episodio cargado que conoce este cliente. */
  knownProgressUpdatedAt: number;
}

let syncInfoProvider: (() => PlayerSyncInfo) | null = null;

export function getPlayerSyncInfo(): PlayerSyncInfo {
  return syncInfoProvider?.() ?? { actions: 0, pending: false, knownProgressUpdatedAt: 0 };
}

export type PodcastQueueAction = "next" | "previous";

let queueActionHandler: ((action: PodcastQueueAction) => void) | null = null;

/// Registra el manejador de las teclas multimedia siguiente/anterior.
export function registerPodcastQueueActionHandler(
  handler: ((action: PodcastQueueAction) => void) | null,
): void {
  queueActionHandler = handler;
}

export function dispatchPodcastQueueAction(action: PodcastQueueAction): void {
  queueActionHandler?.(action);
}

export interface PlayerState {
  kind: "radio" | "podcast" | null;
  station: Station | null;
  episode: PodcastEpisode | null;
  podcast: PodcastSummary | null;
  isPlaying: boolean;
  isBuffering: boolean;
  status: PlaybackStatus;
  error: string | null;
  volume: number;
  muted: boolean;
  currentTime: number;
  duration: number;
  playbackRate: PlaybackRate;
  listenedMs: number;
  /** Título que suena ahora en la emisora actual (metadatos ICY), si lo hay. */
  nowPlaying: string | null;
  play: (station: Station) => void;
  playEpisode: (
    episode: PodcastEpisode,
    podcast: PodcastSummary,
    options?: {
      startPositionSec?: number;
      /** Dónde queda en la cola el episodio que deja de sonar. */
      previous?: "end" | "next";
    },
  ) => void;
  /**
   * Ejecuta un cambio de la cola que también cambia el episodio en reproducción,
   * después de los avisos que aún estén en camino.
   */
  publishQueueChange: <T>(request: () => Promise<T>) => Promise<T>;
  /** Carga en pausa el episodio en reproducción sincronizado, sin sonar. */
  restoreEpisode: (episode: PodcastEpisode, podcast: PodcastSummary) => void;
  toggle: () => void;
  /** Vacía el reproductor guardando antes el progreso pendiente. */
  stop: () => void;
  /** Vacía el reproductor sin enviar nada: manda lo que diga el servidor. */
  unload: () => void;
  /** Cierre pedido por el usuario: además libera el episodio en reproducción. */
  dismiss: () => void;
  /** Quita de la cola el episodio en reproducción y lo descarga si está aquí. */
  removeCurrent: (episodeId: number) => Promise<{ queue: PodcastQueue }>;
  retry: () => void;
  seek: (positionSec: number) => void;
  skip: (deltaSec: number) => void;
  setPlaybackRate: (rate: PlaybackRate) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  /** Guarda el título solo si sigue sonando la misma emisora. */
  setNowPlaying: (stationId: string, title: string | null) => void;
}

const VOLUME_KEY = "tolocha:volume";
const MUTED_KEY = "tolocha:muted";
const RATE_KEY = "tolocha:playbackRate";
const PROGRESS_INTERVAL_MS = 12_000;

function loadVolume(): number {
  const raw = window.localStorage.getItem(VOLUME_KEY);
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) && n >= 0 && n <= 1 ? n : 0.8;
}

function loadMuted(): boolean {
  return window.localStorage.getItem(MUTED_KEY) === "true";
}

function loadPlaybackRate(): PlaybackRate {
  const raw = Number(window.localStorage.getItem(RATE_KEY));
  if (raw === 1 || raw === 1.25 || raw === 1.5 || raw === 2) return raw;
  return 1;
}

function makeSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function computeResumePositionSec(episode: PodcastEpisode): number {
  const prog = episode.progress;
  if (!prog || prog.completed) return 0;
  const pos = prog.positionSec;
  if (pos < 5) return 0;
  const dur = prog.durationSec ?? episode.durationSec ?? 0;
  if (dur > 0 && pos >= dur - 30) return 0;
  return pos;
}

/// Posición en la que se restaura el episodio en reproducción: la guardada tal
/// cual, salvo que ya alcance el final.
export function computeRestorePositionSec(episode: PodcastEpisode): number {
  const position = episode.progress?.positionSec ?? 0;
  const duration = episode.progress?.durationSec ?? episode.durationSec ?? 0;
  if (duration > 0 && position >= duration) return 0;
  return Math.max(0, position);
}

interface ProgressSnapshot {
  positionSec: number;
  listenedMs: number;
  completed: boolean;
}

/// Sesión de escucha del episodio cargado.
interface ListenSession {
  id: string;
  sequence: number;
  /** Último estado que el servidor ya tiene. */
  confirmed: ProgressSnapshot;
  confirmedSequence: number;
  inFlight: number;
  knownProgressUpdatedAt: number;
}

function makeListenSession(episode: PodcastEpisode, positionSec: number): ListenSession {
  return {
    id: makeSessionId(),
    sequence: 0,
    confirmed: { positionSec: Math.round(positionSec), listenedMs: 0, completed: false },
    confirmedSequence: 0,
    inFlight: 0,
    knownProgressUpdatedAt: episode.progress?.updatedAt ?? 0,
  };
}

let audio: HTMLAudioElement | null = null;

export const usePlayerStore = create<PlayerState>((set, get) => {
  audio ??= new Audio();
  audio.volume = loadVolume();
  audio.muted = loadMuted();
  audio.preload = "none";

  let session: ListenSession | null = null;
  let progressTimer: ReturnType<typeof setInterval> | null = null;
  let actions = 0;
  let pendingSaves = 0;
  let pendingPublications = 0;
  let publications: Promise<unknown> = Promise.resolve();
  let unpublished: { episodeId: number; previous: "end" | "next" } | null = null;

  syncInfoProvider = () => ({
    actions,
    pending: pendingSaves > 0 || pendingPublications > 0,
    knownProgressUpdatedAt: session?.knownProgressUpdatedAt ?? 0,
  });

  /// Las llamadas que cambian el episodio en reproducción se encadenan para que
  /// el servidor las reciba en el mismo orden en que se pidieron.
  const enqueuePublication = (request: () => Promise<unknown>, onError?: () => void) => {
    pendingPublications += 1;
    publications = publications
      .then(request)
      .then(
        () => {
          pendingPublications -= 1;
          currentChangedHook?.();
        },
        () => {
          pendingPublications -= 1;
          onError?.();
        },
      )
      .catch(() => undefined);
  };

  const publishCurrent = (episodeId: number, previous: "end" | "next" = "next") => {
    unpublished = null;
    enqueuePublication(
      () => setCurrentEpisode(episodeId, previous),
      () => {
        if (get().episode?.id === episodeId) unpublished = { episodeId, previous };
      },
    );
  };

  const flushEpisodeProgress = (opts: { completed?: boolean; keepalive?: boolean } = {}) => {
    const state = get();
    const listen = session;
    if (state.kind !== "podcast" || !state.episode || !listen) return;
    const snapshot: ProgressSnapshot = {
      positionSec: Math.round(state.currentTime),
      listenedMs: Math.round(state.listenedMs),
      completed: opts.completed === true,
    };
    // Sin cambios locales no se envía nada: un dispositivo parado no debe pisar
    // lo que se haya avanzado en otro.
    const { confirmed } = listen;
    if (
      listen.inFlight === 0 &&
      snapshot.positionSec === confirmed.positionSec &&
      snapshot.listenedMs === confirmed.listenedMs &&
      (!snapshot.completed || confirmed.completed)
    ) {
      return;
    }

    listen.sequence += 1;
    const sequence = listen.sequence;
    listen.inFlight += 1;
    pendingSaves += 1;
    const dur =
      state.duration > 0
        ? Math.round(state.duration)
        : state.episode.durationSec ?? null;
    const settle = () => {
      listen.inFlight -= 1;
      pendingSaves -= 1;
    };
    void saveEpisodeProgress(
      state.episode.id,
      {
        sessionId: listen.id,
        sequence,
        positionSec: snapshot.positionSec,
        durationSec: dur,
        listenedMs: snapshot.listenedMs,
        completed: opts.completed,
        occurredAt: Date.now(),
        source: "web",
      },
      Boolean(opts.keepalive),
    ).then(
      (result) => {
        settle();
        if (sequence > listen.confirmedSequence) {
          listen.confirmedSequence = sequence;
          listen.confirmed = {
            ...snapshot,
            completed: snapshot.completed || listen.confirmed.completed,
          };
        }
        listen.knownProgressUpdatedAt = Math.max(
          listen.knownProgressUpdatedAt,
          result.progress.updatedAt,
        );
      },
      // El estado queda sin confirmar y se reintenta en el siguiente envío.
      settle,
    );
  };

  const stopProgressTimer = () => {
    if (progressTimer) {
      clearInterval(progressTimer);
      progressTimer = null;
    }
  };

  const startProgressTimer = () => {
    stopProgressTimer();
    progressTimer = setInterval(() => {
      const state = get();
      if (state.kind === "podcast" && state.isPlaying) {
        if (unpublished && unpublished.episodeId === state.episode?.id) {
          publishCurrent(unpublished.episodeId, unpublished.previous);
        }
        flushEpisodeProgress();
      }
    }, PROGRESS_INTERVAL_MS);
  };

  /// Reanudar o reintentar un episodio cuenta como empezar a escucharlo.
  const resumeEpisode = () => {
    const state = get();
    if (state.kind !== "podcast" || !state.episode) return;
    if (state.status !== "paused" && state.status !== "failed") return;
    startProgressTimer();
    publishCurrent(state.episode.id);
  };

  const podcastTarget = (episode: PodcastEpisode, initialPositionSec: number) => ({
    episodeId: episode.id,
    resolveUrl: async () => {
      const token = await issueEpisodePlaybackToken(episode.id);
      return token.url;
    },
    initialPositionSec,
    durationSec: episode.durationSec,
  });

  if (typeof window !== "undefined") {
    window.addEventListener("pagehide", () => {
      flushEpisodeProgress({ keepalive: true });
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        flushEpisodeProgress({ keepalive: true });
      }
    });
  }

  // Al cerrar sesión se guarda el progreso y se vacía el reproductor; el
  // episodio sigue siendo el «en reproducción» en los demás dispositivos.
  registerBeforeLogout(() => {
    if (get().kind === "podcast") get().stop();
  });

  const engine = new PlaybackEngine({
    audio,
    prepareSession: ensureValidToken,
    sourceUrl: (stationId, attempt, mode) =>
      mode === "native" ? playbackUrl(stationId, attempt) : livePlaybackUrl(stationId, attempt),
    supportsNativeHls: () => supportsNativeHls(audio!),
    onChange: (snapshot) => {
      const state = get();
      if (!state) return;
      const prevPlaying = state.isPlaying;
      const nowPlayingState = snapshot.status === "playing";
      set({
        status: snapshot.status,
        error: snapshot.error,
        isPlaying: nowPlayingState,
        isBuffering:
          snapshot.buffering ||
          snapshot.status === "connecting" ||
          snapshot.status === "reconnecting",
        currentTime: snapshot.currentTime,
        duration: snapshot.duration,
        listenedMs: snapshot.listenedMs,
      });
      if (prevPlaying && !nowPlayingState && get().kind === "podcast") {
        flushEpisodeProgress();
      }
    },
    onEpisodeEnded: (_episodeId, snapshot) => {
      set({
        currentTime: snapshot.currentTime,
        duration: snapshot.duration,
        listenedMs: snapshot.listenedMs,
      });
      flushEpisodeProgress({ completed: true });
      stopProgressTimer();
      const ep = get().episode;
      const pod = get().podcast;
      if (ep && pod && episodeEndedHook) {
        void episodeEndedHook(ep, pod);
      }
    },
  });

  const initialRate = loadPlaybackRate();
  // Evita emitir durante la inicialización del store (get() aún no tiene estado).
  (engine as unknown as { playbackRate: number }).playbackRate = initialRate;
  audio.playbackRate = initialRate;

  return {
    kind: null,
    station: null,
    episode: null,
    podcast: null,
    isPlaying: false,
    isBuffering: false,
    status: "idle",
    error: null,
    volume: loadVolume(),
    muted: loadMuted(),
    currentTime: 0,
    duration: 0,
    playbackRate: initialRate,
    listenedMs: 0,
    nowPlaying: null,

    play(station) {
      if (get().kind === "podcast") {
        flushEpisodeProgress();
        stopProgressTimer();
      }
      session = null;
      unpublished = null;
      actions += 1;

      const isNew = get().kind !== "radio" || get().station?.id !== station.id;
      set(
        isNew
          ? {
              kind: "radio",
              station,
              episode: null,
              podcast: null,
              nowPlaying: null,
              currentTime: 0,
              duration: 0,
              listenedMs: 0,
            }
          : { kind: "radio", station },
      );
      engine.play({ id: station.id, url: station.url });

      if (!isNew) return;
      void fetchPlaybackStatus(station.id)
        .then((result) => {
          if (result.playable) return;
          if (get().station?.id !== station.id) return;
          toast.error("La emisora no está disponible en este momento.");
        })
        .catch(() => undefined);
    },

    playEpisode(episode, podcast, options) {
      const sameEpisode = get().kind === "podcast" && get().episode?.id === episode.id;
      actions += 1;
      if (sameEpisode && get().status === "paused" && options?.startPositionSec === undefined) {
        resumeEpisode();
        engine.toggle();
        return;
      }

      if (get().kind === "podcast" && !sameEpisode) {
        flushEpisodeProgress();
      }

      const initialPositionSec =
        options?.startPositionSec !== undefined
          ? options.startPositionSec
          : computeResumePositionSec(episode);
      session = makeListenSession(episode, initialPositionSec);

      set({
        kind: "podcast",
        station: null,
        episode,
        podcast,
        nowPlaying: null,
        currentTime: initialPositionSec,
        duration: episode.durationSec ?? 0,
        listenedMs: 0,
      });

      startProgressTimer();
      publishCurrent(episode.id, options?.previous);
      engine.playPodcast(podcastTarget(episode, initialPositionSec));
    },

    publishQueueChange<T>(request: () => Promise<T>): Promise<T> {
      actions += 1;
      unpublished = null;
      return new Promise<T>((resolve, reject) => {
        enqueuePublication(async () => {
          try {
            resolve(await request());
          } catch (err) {
            reject(err);
            throw err;
          }
        });
      });
    },

    restoreEpisode(episode, podcast) {
      const initialPositionSec = computeRestorePositionSec(episode);
      actions += 1;
      stopProgressTimer();
      unpublished = null;
      session = makeListenSession(episode, initialPositionSec);

      set({
        kind: "podcast",
        station: null,
        episode,
        podcast,
        nowPlaying: null,
        currentTime: initialPositionSec,
        duration: episode.durationSec ?? 0,
        listenedMs: 0,
      });

      engine.cuePodcast(podcastTarget(episode, initialPositionSec));
    },

    toggle() {
      actions += 1;
      resumeEpisode();
      engine.toggle();
    },

    stop() {
      if (get().kind === "podcast") {
        flushEpisodeProgress();
      }
      get().unload();
    },

    unload() {
      actions += 1;
      stopProgressTimer();
      session = null;
      unpublished = null;
      engine.stop();
      set({
        kind: null,
        station: null,
        episode: null,
        podcast: null,
        nowPlaying: null,
        currentTime: 0,
        duration: 0,
        listenedMs: 0,
      });
    },

    dismiss() {
      const { kind, episode } = get();
      get().stop();
      if (kind === "podcast" && episode) {
        enqueuePublication(() => releaseCurrentEpisode(episode.id));
      }
    },

    removeCurrent(episodeId) {
      const { kind, episode } = get();
      if (kind === "podcast" && episode?.id === episodeId) get().stop();
      // Va en la misma cadena que las publicaciones para que un registro
      // pendiente no vuelva a ponerlo en reproducción.
      return new Promise((resolve, reject) => {
        enqueuePublication(() =>
          removeEpisodeFromQueue(episodeId).then(resolve, (err: unknown) => {
            reject(err);
            throw err;
          }),
        );
      });
    },

    retry() {
      actions += 1;
      resumeEpisode();
      engine.retry();
    },

    seek(positionSec) {
      actions += 1;
      engine.seek(positionSec);
      flushEpisodeProgress();
    },

    skip(deltaSec) {
      actions += 1;
      engine.skip(deltaSec);
      flushEpisodeProgress();
    },

    setPlaybackRate(rate) {
      window.localStorage.setItem(RATE_KEY, String(rate));
      set({ playbackRate: rate });
      engine.setPlaybackRate(rate);
    },

    setVolume(volume) {
      audio!.volume = volume;
      window.localStorage.setItem(VOLUME_KEY, String(volume));
      set({ volume });
    },

    toggleMute() {
      const muted = !get().muted;
      audio!.muted = muted;
      window.localStorage.setItem(MUTED_KEY, String(muted));
      set({ muted });
    },

    setNowPlaying(stationId, title) {
      if (get().station?.id !== stationId) return;
      if (get().nowPlaying === title) return;
      set({ nowPlaying: title });
    },
  };
});
