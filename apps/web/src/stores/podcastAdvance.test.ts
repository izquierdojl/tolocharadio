import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeEpisode, makePodcast, setupPlayerEnv, type PlayerEnv } from "../test/playerEnv.js";
import type { PodcastEpisode } from "../lib/types.js";

vi.mock("../lib/api.js", async () => (await import("../test/playerEnv.js")).apiMock);
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

let env: PlayerEnv;
let advance: typeof import("./podcastAdvance.js");

beforeEach(async () => {
  env = await setupPlayerEnv();
  advance = await import("./podcastAdvance.js");
  env.api.fetchPodcastEpisodes.mockResolvedValue({ items: [] });
});

afterEach(() => {
  env.dispose();
});

const podcast = makePodcast();

function upNext(items: PodcastEpisode[]) {
  const queue = { ...env.emptyQueue().queue, items };
  env.api.fetchPodcastQueue.mockResolvedValue({ queue });
  env.api.removeEpisodeFromQueue.mockResolvedValue({ queue });
}

describe("advanceAfterEnded", () => {
  it("quita el terminado y reproduce el siguiente desde su posición guardada", async () => {
    await env.play(makeEpisode(1), podcast);
    upNext([makeEpisode(2, { positionSec: 480 }), makeEpisode(3)]);
    const onQueueChanged = vi.fn();

    await advance.advanceAfterEnded(makeEpisode(1), onQueueChanged);
    await env.tick();

    expect(env.api.removeEpisodeFromQueue).toHaveBeenCalledWith(1);
    expect(env.api.setCurrentEpisode).toHaveBeenLastCalledWith(2, "next");
    expect(env.api.removeEpisodeFromQueue.mock.invocationCallOrder[0]).toBeLessThan(
      env.api.setCurrentEpisode.mock.invocationCallOrder.at(-1)!,
    );
    expect(env.player()).toMatchObject({ episode: { id: 2 }, isPlaying: true });
    expect(env.audio().currentTime).toBe(480);
    expect(onQueueChanged).toHaveBeenCalled();
  });

  it("se detiene si no queda nada a continuación", async () => {
    await env.play(makeEpisode(1), podcast);
    upNext([]);

    await advance.advanceAfterEnded(makeEpisode(1), vi.fn());
    await env.tick();

    expect(env.api.removeEpisodeFromQueue).toHaveBeenCalledWith(1);
    expect(env.player()).toMatchObject({ kind: null, episode: null });
    expect(env.api.releaseCurrentEpisode).not.toHaveBeenCalled();
  });

  it("se dispara con el final natural del audio", async () => {
    upNext([makeEpisode(2)]);
    env.store.registerEpisodeEndedHook((episode) => advance.advanceAfterEnded(episode, vi.fn()));
    await env.play(makeEpisode(1), podcast);

    env.advanceAudio(1800);
    env.audio().dispatchEvent(new Event("ended"));
    await env.tick();

    expect(env.api.saveEpisodeProgress.mock.calls).toEqual(
      expect.arrayContaining([[1, expect.objectContaining({ completed: true }), false]]),
    );
    expect(env.player()).toMatchObject({ episode: { id: 2 }, isPlaying: true });
  });
});

describe("skipToNextEpisode", () => {
  it("reproduce el siguiente y manda el saltado al final", async () => {
    await env.play(makeEpisode(1), podcast);
    upNext([makeEpisode(2, { positionSec: 120 }), makeEpisode(3)]);

    await advance.skipToNextEpisode();
    await env.tick();

    expect(env.api.setCurrentEpisode).toHaveBeenLastCalledWith(2, "end");
    expect(env.api.removeEpisodeFromQueue).not.toHaveBeenCalled();
    expect(env.player()).toMatchObject({ episode: { id: 2 }, isPlaying: true });
    expect(env.audio().currentTime).toBe(120);
  });

  it("no cambia nada si no hay siguiente", async () => {
    await env.play(makeEpisode(1), podcast);
    upNext([]);

    await advance.skipToNextEpisode();
    await env.tick();

    expect(env.player()).toMatchObject({ episode: { id: 1 }, isPlaying: true });
    expect(env.api.setCurrentEpisode).toHaveBeenCalledTimes(1);
  });

  it("no hace nada con una emisora", async () => {
    env.player().play(env.station);
    await env.tick();

    await advance.skipToNextEpisode();

    expect(env.api.fetchPodcastQueue).not.toHaveBeenCalled();
  });
});
