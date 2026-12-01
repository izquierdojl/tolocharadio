import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeEpisode, makePodcast, setupPlayerEnv, type PlayerEnv } from "../test/playerEnv.js";
import type { PodcastEpisode } from "../lib/types.js";

vi.mock("../lib/api.js", async () => (await import("../test/playerEnv.js")).apiMock);
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

let env: PlayerEnv;
let stop: (() => void) | null = null;
let onQueueChanged: ReturnType<typeof vi.fn<() => void>>;

beforeEach(async () => {
  env = await setupPlayerEnv();
  onQueueChanged = vi.fn<() => void>();
});

afterEach(() => {
  stop?.();
  stop = null;
  env.dispose();
});

const podcast = makePodcast();

function serverHas(current: PodcastEpisode | null, revision = 1): void {
  env.api.fetchCurrentEpisode.mockResolvedValue({ revision, current });
}

async function openApp(): Promise<void> {
  const { startCurrentEpisodeSync } = await import("./currentEpisodeSync.js");
  stop = startCurrentEpisodeSync({
    window: env.window,
    document: env.document,
    onQueueChanged,
  });
  await env.tick();
}

async function focus(): Promise<void> {
  env.window.dispatchEvent(new Event("focus"));
  await env.tick();
}

/** Deja el episodio en pausa en este dispositivo, ya confirmado en el servidor. */
async function pausedAt(positionSec: number): Promise<void> {
  await env.playAndPause(makeEpisode(1), podcast, positionSec);
}

const elsewhere = (id: number, positionSec: number) =>
  makeEpisode(id, { positionSec, updatedAt: 99_000 });

describe("Restauración del episodio en reproducción", () => {
  it("al abrir muestra el episodio en pausa en su posición sin sonar", async () => {
    serverHas(elsewhere(1, 720));
    await openApp();

    expect(env.player()).toMatchObject({
      kind: "podcast",
      status: "paused",
      currentTime: 720,
      episode: { id: 1 },
      podcast: { id: 1 },
    });
    expect(env.audio().play).not.toHaveBeenCalled();
    expect(env.api.issueEpisodePlaybackToken).not.toHaveBeenCalled();
    expect(env.api.saveEpisodeProgress).not.toHaveBeenCalled();

    env.player().toggle();
    await env.tick();
    expect(env.audio().currentTime).toBe(720);
    expect(env.player().isPlaying).toBe(true);
  });

  it("deja el panel vacío si no hay episodio en reproducción", async () => {
    serverHas(null);
    await openApp();

    expect(env.player()).toMatchObject({ kind: null, status: "idle" });
  });
});

describe("Actualización del reproductor en pausa", () => {
  it("refleja el avance hecho en otro dispositivo al volver a primer plano", async () => {
    await pausedAt(600);
    serverHas(null);
    env.hide();
    await openApp();
    expect(env.api.fetchCurrentEpisode).not.toHaveBeenCalled();

    serverHas(elsewhere(1, 1800 - 20));
    env.show();
    await env.tick();

    expect(env.player()).toMatchObject({ status: "paused", currentTime: 1780 });
  });

  it("cambia al episodio seleccionado en otro dispositivo", async () => {
    await pausedAt(600);
    serverHas(elsewhere(2, 90));
    await openApp();

    expect(env.player()).toMatchObject({
      status: "paused",
      currentTime: 90,
      episode: { id: 2 },
    });
  });

  it("vacía el panel si se terminó o quitó en otro dispositivo, sin enviar progreso", async () => {
    await pausedAt(600);
    const sent = env.api.saveEpisodeProgress.mock.calls.length;
    serverHas(null);
    await openApp();

    expect(env.player()).toMatchObject({ kind: null, episode: null });
    expect(env.api.saveEpisodeProgress).toHaveBeenCalledTimes(sent);
  });

  it("consulta cada 30 s solo mientras la página es visible", async () => {
    serverHas(null);
    await openApp();
    expect(env.api.fetchCurrentEpisode).toHaveBeenCalledTimes(1);

    await env.tick(30_000);
    expect(env.api.fetchCurrentEpisode).toHaveBeenCalledTimes(2);

    env.hide();
    await env.tick(90_000);
    expect(env.api.fetchCurrentEpisode).toHaveBeenCalledTimes(2);

    serverHas(elsewhere(1, 300));
    env.document.visibilityState = "visible";
    await env.tick(30_000);
    expect(env.player().currentTime).toBe(300);
  });

  it("deja de consultar al detenerse", async () => {
    serverHas(null);
    await openApp();
    stop?.();

    await focus();
    await env.tick(60_000);
    expect(env.api.fetchCurrentEpisode).toHaveBeenCalledTimes(1);
  });

  it("no toca un reproductor activo", async () => {
    await env.play(makeEpisode(1), podcast);
    serverHas(elsewhere(2, 90));
    await openApp();
    await env.tick(30_000);

    expect(env.player()).toMatchObject({ isPlaying: true, episode: { id: 1 } });
    expect(env.api.fetchCurrentEpisode).not.toHaveBeenCalled();
  });

  it.each(["sonando", "en pausa"])("no sustituye una emisora %s", async (state) => {
    env.player().play(env.station);
    await env.tick();
    if (state === "en pausa") env.player().toggle();
    serverHas(elsewhere(2, 90));
    await openApp();
    await focus();

    expect(env.player()).toMatchObject({ kind: "radio", episode: null });
  });

  it("conserva el estado si la consulta falla", async () => {
    await pausedAt(600);
    env.api.fetchCurrentEpisode.mockRejectedValue(new Error("sin red"));
    await openApp();

    expect(env.player()).toMatchObject({ status: "paused", currentTime: 600, error: null });
  });

  it("no rebobina si el envío local falló y nadie más ha escrito", async () => {
    const known = makeEpisode(1, { positionSec: 100, updatedAt: 5_000 });
    env.player().restoreEpisode(known, podcast);
    env.api.saveEpisodeProgress.mockRejectedValue(new Error("sin red"));
    env.player().seek(600);
    await env.tick();

    serverHas(known);
    await openApp();

    expect(env.player().currentTime).toBe(600);
  });

  it("no rebobina tras un envío propio confirmado", async () => {
    await pausedAt(600);
    const sent = env.syncInfo().knownProgressUpdatedAt;
    serverHas(makeEpisode(1, { positionSec: 580, updatedAt: sent }));
    await openApp();

    expect(env.player().currentTime).toBe(600);
  });

  it("descarta la respuesta si el usuario actuó mientras llegaba", async () => {
    await pausedAt(600);
    let answer!: () => void;
    env.api.fetchCurrentEpisode.mockImplementation(
      () =>
        new Promise((resolve) => {
          answer = () => resolve({ revision: 1, current: elsewhere(2, 90) });
        }),
    );
    await openApp();

    env.player().toggle();
    await env.tick();
    env.player().toggle();
    await env.tick();
    answer();
    await env.tick();

    expect(env.player().episode?.id).toBe(1);
  });

  it("espera a que terminen los envíos propios", async () => {
    await pausedAt(600);
    env.api.saveEpisodeProgress.mockImplementation(() => new Promise(() => undefined));
    env.player().seek(700);
    serverHas(elsewhere(2, 90));
    await openApp();

    expect(env.api.fetchCurrentEpisode).not.toHaveBeenCalled();
    expect(env.player().episode?.id).toBe(1);
  });

  it("avisa cuando cambia la revisión de la cola", async () => {
    serverHas(null, 3);
    await openApp();
    await focus();
    expect(onQueueChanged).not.toHaveBeenCalled();

    serverHas(null, 4);
    await focus();
    expect(onQueueChanged).toHaveBeenCalledTimes(1);
  });
});
