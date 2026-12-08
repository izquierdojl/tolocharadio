/**
 * Entorno para probar el store del reproductor en node: dobles de `Audio`,
 * `window`, `document` y de la API, sin dependencias de DOM.
 */
import { vi, type Mock } from "vitest";
import type {
  PodcastEpisode,
  PodcastQueue,
  PodcastQueueCurrent,
  PodcastSummary,
  Station,
} from "../lib/types.js";
import type { UpsertEpisodeProgressPayload } from "../lib/api.js";

export class FakeAudio extends EventTarget {
  src = "";
  paused = true;
  error: { code: number } | null = null;
  volume = 1;
  muted = false;
  preload = "";
  currentTime = 0;
  duration = 0;
  playbackRate = 1;
  canPlayType: Mock = vi.fn(() => "");
  play: Mock = vi.fn(async () => {
    this.paused = false;
    this.dispatchEvent(new Event("playing"));
  });
  pause: Mock = vi.fn(() => {
    this.paused = true;
    this.dispatchEvent(new Event("pause"));
  });
  load: Mock = vi.fn();
  removeAttribute(name: string): void {
    if (name === "src") this.src = "";
  }
}

let serverClock = 10_000;

function emptyQueue(): { queue: PodcastQueue } {
  return { queue: { revision: 1, updatedAt: 1, limit: 200, current: null, items: [] } };
}

async function saveOk(_episodeId: number, payload: UpsertEpisodeProgressPayload) {
  serverClock += 1;
  return {
    progress: {
      positionSec: payload.positionSec,
      durationSec: payload.durationSec ?? null,
      completed: payload.completed === true,
      completedAt: null,
      updatedAt: serverClock,
    },
  };
}

export interface ApiMock {
  api: { get: Mock; post: Mock };
  setAccessToken: Mock;
  refreshSession: Mock;
  ensureValidToken: Mock;
  fetchPlaybackStatus: Mock;
  playbackUrl: Mock;
  livePlaybackUrl: Mock;
  issueEpisodePlaybackToken: Mock;
  setCurrentEpisode: Mock;
  releaseCurrentEpisode: Mock;
  fetchPodcast: Mock;
  fetchPodcastEpisodes: Mock;
  fetchPodcastQueue: Mock;
  playPodcastList: Mock;
  removeEpisodeFromQueue: Mock;
  saveEpisodeProgress: Mock<typeof saveOk>;
  fetchCurrentEpisode: Mock<() => Promise<PodcastQueueCurrent>>;
}

export const apiMock: ApiMock = {
  api: { get: vi.fn(), post: vi.fn() },
  setAccessToken: vi.fn(),
  refreshSession: vi.fn(),
  ensureValidToken: vi.fn(),
  fetchPlaybackStatus: vi.fn(),
  playbackUrl: vi.fn(() => "/radio"),
  livePlaybackUrl: vi.fn(() => "/radio/live"),
  issueEpisodePlaybackToken: vi.fn(),
  setCurrentEpisode: vi.fn(),
  releaseCurrentEpisode: vi.fn(),
  fetchPodcast: vi.fn(),
  fetchPodcastEpisodes: vi.fn(),
  fetchPodcastQueue: vi.fn(),
  playPodcastList: vi.fn(),
  removeEpisodeFromQueue: vi.fn(),
  saveEpisodeProgress: vi.fn<typeof saveOk>(),
  fetchCurrentEpisode: vi.fn<() => Promise<PodcastQueueCurrent>>(),
};

function resetApiMock(apiMock: ApiMock): void {
  apiMock.api.post.mockReset().mockResolvedValue({ ok: true });
  apiMock.ensureValidToken.mockReset().mockResolvedValue(true);
  apiMock.fetchPlaybackStatus.mockReset().mockResolvedValue({ id: "s1", playable: true });
  apiMock.issueEpisodePlaybackToken
    .mockReset()
    .mockImplementation(async (id: number) => ({ url: `/stream/${id}`, expiresAt: 0 }));
  apiMock.saveEpisodeProgress.mockReset().mockImplementation(saveOk);
  apiMock.setCurrentEpisode.mockReset().mockImplementation(async () => emptyQueue());
  apiMock.releaseCurrentEpisode.mockReset().mockImplementation(async () => emptyQueue());
  apiMock.fetchCurrentEpisode.mockReset().mockResolvedValue({ revision: 0, current: null });
  apiMock.fetchPodcast.mockReset().mockResolvedValue({ podcast: makePodcast() });
  apiMock.fetchPodcastEpisodes.mockReset();
  apiMock.playPodcastList.mockReset().mockImplementation(async () => emptyQueue());
  apiMock.fetchPodcastQueue.mockReset().mockImplementation(async () => emptyQueue());
  apiMock.removeEpisodeFromQueue.mockReset().mockImplementation(async () => emptyQueue());
}

export function makeEpisode(
  id: number,
  progress?: { positionSec: number; updatedAt?: number; completed?: boolean },
): PodcastEpisode {
  return {
    id,
    podcastId: 1,
    title: `Episodio ${id}`,
    description: null,
    publishedAt: null,
    durationSec: 1800,
    imageUrl: null,
    episodeNumber: null,
    seasonNumber: null,
    explicit: false,
    progress: progress
      ? {
          positionSec: progress.positionSec,
          durationSec: 1800,
          completed: progress.completed ?? false,
          completedAt: null,
          updatedAt: progress.updatedAt ?? 1_000,
        }
      : null,
  };
}

export function makePodcast(): PodcastSummary {
  return {
    id: 1,
    feedUrl: "https://example.org/feed.xml",
    title: "Podcast",
    author: null,
    description: null,
    imageUrl: null,
    language: null,
    link: null,
    categories: [],
    lastFetchedAt: null,
    episodeCount: 3,
    isSubscribed: true,
  };
}

/** Carga un store nuevo sobre un navegador simulado, con temporizadores falsos. */
export async function setupPlayerEnv() {
  vi.useFakeTimers();
  vi.resetModules();
  // El store debe usar los mismos dobles que inspecciona la prueba.
  const api = (await import("../lib/api.js")) as unknown as ApiMock;
  resetApiMock(api);

  let audio: FakeAudio | null = null;
  const storage = new Map<string, string>();
  const windowStub = Object.assign(new EventTarget(), {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, value),
    },
  });
  const documentStub = Object.assign(new EventTarget(), {
    visibilityState: "visible" as "visible" | "hidden",
  });
  vi.stubGlobal("window", windowStub);
  vi.stubGlobal("document", documentStub);
  vi.stubGlobal(
    "Audio",
    class extends FakeAudio {
      constructor() {
        super();
        // eslint-disable-next-line @typescript-eslint/no-this-alias
        audio = this;
      }
    },
  );

  const store = await import("../stores/player.js");
  const auth = await import("../stores/auth.js");

  const player = () => store.usePlayerStore.getState();
  const tick = async (ms = 0) => {
    await vi.advanceTimersByTimeAsync(ms);
  };
  const element = (): FakeAudio => audio!;
  const advanceAudio = (positionSec: number) => {
    element().currentTime = positionSec;
    element().dispatchEvent(new Event("timeupdate"));
  };
  const play = async (episode: PodcastEpisode, podcast: PodcastSummary) => {
    player().playEpisode(episode, podcast);
    await tick();
  };

  return {
    api,
    store,
    window: windowStub,
    document: documentStub,
    station: { id: "s1", name: "Radio", url: "https://example.org/live.mp3" } as Station,
    emptyQueue,
    saveOk,
    player,
    audio: element,
    tick,
    advanceAudio,
    play,
    playAndPause: async (episode: PodcastEpisode, podcast: PodcastSummary, positionSec: number) => {
      await play(episode, podcast);
      advanceAudio(positionSec);
      player().toggle();
      await tick();
    },
    lastSave: () => api.saveEpisodeProgress.mock.calls.at(-1)?.[1],
    syncInfo: () => store.getPlayerSyncInfo(),
    onCurrentChanged: (hook: () => void) => store.registerCurrentEpisodeChangedHook(hook),
    hide: () => {
      documentStub.visibilityState = "hidden";
      documentStub.dispatchEvent(new Event("visibilitychange"));
    },
    show: () => {
      documentStub.visibilityState = "visible";
      documentStub.dispatchEvent(new Event("visibilitychange"));
    },
    closePage: () => void windowStub.dispatchEvent(new Event("pagehide")),
    logout: () => auth.useAuthStore.getState().logout(),
    dispose: () => {
      player().unload();
      vi.useRealTimers();
      vi.unstubAllGlobals();
    },
  };
}

export type PlayerEnv = Awaited<ReturnType<typeof setupPlayerEnv>>;
