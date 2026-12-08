import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeEpisode, makePodcast, setupPlayerEnv, type PlayerEnv } from "../test/playerEnv.js";

vi.mock("../lib/api.js", async () => (await import("../test/playerEnv.js")).apiMock);
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

let env: PlayerEnv;
let startPodcastList: typeof import("./playPodcastList.js").startPodcastList;

beforeEach(async () => {
  env = await setupPlayerEnv();
  ({ startPodcastList } = await import("./playPodcastList.js"));
});

afterEach(() => {
  env.dispose();
});

const podcast = makePodcast();

function queueWith(currentId: number, itemIds: number[]) {
  return {
    queue: {
      revision: 2,
      updatedAt: 1,
      limit: 200,
      current: makeEpisode(currentId),
      items: itemIds.map((id) => makeEpisode(id)),
    },
  };
}

describe("Reproducir una lista", () => {
  it("con otro episodio sonando, suena el primero de la cola resultante", async () => {
    await env.play(makeEpisode(1), podcast);
    env.api.playPodcastList.mockResolvedValue(queueWith(5, [6, 1]));

    const result = startPodcastList(9);
    await env.tick();
    const queue = await result;

    expect(env.api.playPodcastList).toHaveBeenCalledWith(9);
    expect(env.player().episode?.id).toBe(5);
    expect(env.player().status).toBe("playing");
    expect(queue.items.map((e) => e.id)).toEqual([6, 1]);
    // Tras `play` no se vuelve a publicar el anterior, que alteraría el orden.
    expect(env.api.setCurrentEpisode.mock.calls.map((call) => call[0])).toEqual([1, 5]);
  });

  it("espera a los avisos pendientes antes de pedir la reproducción", async () => {
    let release!: () => void;
    env.api.setCurrentEpisode.mockImplementationOnce(
      () => new Promise<void>((resolve) => (release = resolve)),
    );
    await env.play(makeEpisode(1), podcast);
    env.api.playPodcastList.mockResolvedValue(queueWith(5, []));

    const result = startPodcastList(9);
    await env.tick();
    expect(env.api.playPodcastList).not.toHaveBeenCalled();

    release();
    await env.tick();
    await result;
    expect(env.player().episode?.id).toBe(5);
  });

  it("si la cabeza ya está cargada en pausa, la reanuda donde iba", async () => {
    await env.playAndPause(makeEpisode(5), podcast, 120);
    env.api.playPodcastList.mockResolvedValue(queueWith(5, [6]));

    const result = startPodcastList(9);
    await env.tick();
    await result;

    expect(env.player().status).toBe("playing");
    expect(env.player().currentTime).toBe(120);
  });

  it("si falla, no cambia lo que suena", async () => {
    await env.play(makeEpisode(1), podcast);
    env.api.playPodcastList.mockRejectedValue(new Error("no cabe"));

    const result = expect(startPodcastList(9)).rejects.toThrow("no cabe");
    await env.tick();
    await result;
    expect(env.player().episode?.id).toBe(1);
  });
});
