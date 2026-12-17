import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  makeEpisode,
  makePodcast,
  setupPlayerEnv,
  type PlayerEnv,
} from "../test/playerEnv.js";

vi.mock("../lib/api.js", async () => (await import("../test/playerEnv.js")).apiMock);
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

let env: PlayerEnv;

beforeEach(async () => {
  env = await setupPlayerEnv();
});

afterEach(() => {
  env.dispose();
});

const podcast = makePodcast();

describe("Envío de progreso solo ante cambios locales", () => {
  it("restaurar y cerrar sin reproducir no envía nada", async () => {
    env.player().restoreEpisode(makeEpisode(1, { positionSec: 600 }), podcast);
    env.hide();
    env.closePage();
    env.player().stop();
    await env.tick();

    expect(env.api.saveEpisodeProgress).not.toHaveBeenCalled();
  });

  it("no reenvía al ocultar o cerrar un reproductor pausado ya confirmado", async () => {
    await env.playAndPause(makeEpisode(1), podcast, 600);
    expect(env.lastSave()).toMatchObject({ positionSec: 600 });
    const sent = env.api.saveEpisodeProgress.mock.calls.length;

    env.hide();
    env.closePage();
    env.player().stop();
    await env.tick();

    expect(env.api.saveEpisodeProgress).toHaveBeenCalledTimes(sent);
  });

  it("reintenta un envío fallido en el siguiente aviso y deja de hacerlo al confirmarse", async () => {
    env.api.saveEpisodeProgress.mockRejectedValue(new Error("sin red"));
    await env.playAndPause(makeEpisode(1), podcast, 600);
    const failed = env.api.saveEpisodeProgress.mock.calls.length;

    env.api.saveEpisodeProgress.mockImplementation(env.saveOk);
    env.hide();
    await env.tick();
    expect(env.api.saveEpisodeProgress).toHaveBeenCalledTimes(failed + 1);
    expect(env.lastSave()).toMatchObject({ positionSec: 600 });

    env.hide();
    await env.tick();
    expect(env.api.saveEpisodeProgress).toHaveBeenCalledTimes(failed + 1);
  });

  it("envía un salto hecho sobre un episodio restaurado", async () => {
    env.player().restoreEpisode(makeEpisode(1, { positionSec: 600 }), podcast);
    env.player().skip(30);
    await env.tick();

    expect(env.api.saveEpisodeProgress).toHaveBeenCalledTimes(1);
    expect(env.lastSave()).toMatchObject({ positionSec: 630, listenedMs: 0 });
  });

  it("envía el regreso a la posición confirmada si hay otro envío sin respuesta", async () => {
    env.player().restoreEpisode(makeEpisode(1, { positionSec: 600 }), podcast);
    env.api.saveEpisodeProgress.mockImplementation(() => new Promise(() => undefined));
    env.player().seek(700);
    env.player().seek(600);

    expect(env.api.saveEpisodeProgress).toHaveBeenCalledTimes(2);
    expect(env.lastSave()).toMatchObject({ positionSec: 600, sequence: 2 });
    expect(env.syncInfo().pending).toBe(true);
  });

  it("avisa de la finalización aunque la posición no cambie", async () => {
    await env.play(makeEpisode(1), podcast);
    env.advanceAudio(1800);
    env.audio().dispatchEvent(new Event("ended"));
    await env.tick();

    expect(env.lastSave()).toMatchObject({ positionSec: 1800, completed: true });
  });

  it("recuerda la última versión del progreso que conoce", async () => {
    env.player().restoreEpisode(
      makeEpisode(1, { positionSec: 600, updatedAt: 1_000 }),
      podcast,
    );
    expect(env.syncInfo()).toMatchObject({ knownProgressUpdatedAt: 1_000, pending: false });

    env.player().seek(700);
    await env.tick();

    expect(env.syncInfo().knownProgressUpdatedAt).toBeGreaterThan(1_000);
    expect(env.syncInfo().pending).toBe(false);
  });
});

describe("Restauración en el store", () => {
  it("carga en pausa sin pedir token, publicar ni sonar", async () => {
    env.player().restoreEpisode(makeEpisode(1, { positionSec: 720 }), podcast);
    await env.tick();

    expect(env.player()).toMatchObject({
      kind: "podcast",
      status: "paused",
      isPlaying: false,
      currentTime: 720,
      duration: 1800,
    });
    expect(env.api.issueEpisodePlaybackToken).not.toHaveBeenCalled();
    expect(env.api.setCurrentEpisode).not.toHaveBeenCalled();
    expect(env.audio().play).not.toHaveBeenCalled();
  });

  it.each([
    [3, 3],
    [1790, 1790],
    [1800, 0],
  ])("restaura la posición guardada %i como %i", (saved, expected) => {
    env.player().restoreEpisode(makeEpisode(1, { positionSec: saved }), podcast);
    expect(env.player().currentTime).toBe(expected);
  });

  it("al pulsar reproducir continúa desde la posición restaurada", async () => {
    env.player().restoreEpisode(makeEpisode(1, { positionSec: 1790 }), podcast);
    env.player().toggle();
    await env.tick();

    expect(env.audio().currentTime).toBe(1790);
    expect(env.player().isPlaying).toBe(true);
  });
});

describe("Publicación del episodio en reproducción desde el reproductor", () => {
  it("registra el episodio al iniciarlo y avisa del cambio", async () => {
    const changed = vi.fn();
    env.onCurrentChanged(changed);

    await env.play(makeEpisode(1), podcast);
    expect(env.api.setCurrentEpisode).toHaveBeenLastCalledWith(1, "next");

    env.player().playEpisode(makeEpisode(2), podcast, { previous: "end" });
    await env.tick();
    expect(env.api.setCurrentEpisode).toHaveBeenLastCalledWith(2, "end");
    expect(changed).toHaveBeenCalledTimes(2);
  });

  it("reproducir desde la previsualización sin suscripción registra el episodio en la cola", async () => {
    const unsubscribed = { ...podcast, isSubscribed: false };
    await env.play(makeEpisode(9), unsubscribed);

    expect(env.api.setCurrentEpisode).toHaveBeenLastCalledWith(9, "next");
    expect(env.player()).toMatchObject({
      kind: "podcast",
      isPlaying: true,
      episode: { id: 9 },
    });
  });

  it.each(["panel", "lista"])("registra al reanudar desde el %s", async (origin) => {
    const episode = makeEpisode(1, { positionSec: 600 });
    env.player().restoreEpisode(episode, podcast);

    if (origin === "panel") env.player().toggle();
    else env.player().playEpisode(episode, podcast);
    await env.tick();

    expect(env.api.setCurrentEpisode).toHaveBeenCalledTimes(1);
    expect(env.api.setCurrentEpisode).toHaveBeenCalledWith(1, "next");
  });

  it("pausar no vuelve a registrar", async () => {
    await env.playAndPause(makeEpisode(1), podcast, 60);
    expect(env.api.setCurrentEpisode).toHaveBeenCalledTimes(1);
  });

  it("encadena las llamadas en el orden pedido", async () => {
    let release!: () => void;
    env.api.setCurrentEpisode.mockImplementationOnce(
      () => new Promise((resolve) => (release = () => resolve(env.emptyQueue()))),
    );

    env.player().playEpisode(makeEpisode(1), podcast);
    env.player().playEpisode(makeEpisode(2), podcast);
    env.player().dismiss();
    await env.tick();
    expect(env.api.setCurrentEpisode).toHaveBeenCalledTimes(1);
    expect(env.api.releaseCurrentEpisode).not.toHaveBeenCalled();
    expect(env.syncInfo().pending).toBe(true);

    release();
    await env.tick();
    expect(env.api.setCurrentEpisode.mock.calls.map((call) => call[0])).toEqual([1, 2]);
    expect(env.api.releaseCurrentEpisode).toHaveBeenCalledWith(2);
    expect(env.syncInfo().pending).toBe(false);
  });

  it("reintenta un registro fallido mientras sigue sonando", async () => {
    env.api.setCurrentEpisode.mockRejectedValueOnce(new Error("sin red"));
    await env.play(makeEpisode(1), podcast);
    expect(env.api.setCurrentEpisode).toHaveBeenCalledTimes(1);

    await env.tick(12_000);
    expect(env.api.setCurrentEpisode).toHaveBeenCalledTimes(2);

    await env.tick(12_000);
    expect(env.api.setCurrentEpisode).toHaveBeenCalledTimes(2);
  });

  it("no reintenta una vez en pausa", async () => {
    env.api.setCurrentEpisode.mockRejectedValueOnce(new Error("sin red"));
    await env.playAndPause(makeEpisode(1), podcast, 60);
    await env.tick(60_000);

    expect(env.api.setCurrentEpisode).toHaveBeenCalledTimes(1);
  });

  it("cerrar guarda la posición, vacía el panel y libera el episodio", async () => {
    await env.play(makeEpisode(1), podcast);
    env.advanceAudio(300);

    env.player().dismiss();
    await env.tick();

    expect(env.lastSave()).toMatchObject({ positionSec: 300 });
    expect(env.api.releaseCurrentEpisode).toHaveBeenCalledWith(1);
    expect(env.player()).toMatchObject({ kind: null, episode: null });
  });

  it("quitar desde la cola el episodio cargado lo guarda, lo descarga y lo retira", async () => {
    await env.play(makeEpisode(1), podcast);
    env.advanceAudio(300);

    await expect(env.player().removeCurrent(1)).resolves.toEqual(env.emptyQueue());

    expect(env.lastSave()).toMatchObject({ positionSec: 300 });
    expect(env.api.removeEpisodeFromQueue).toHaveBeenCalledWith(1);
    expect(env.api.releaseCurrentEpisode).not.toHaveBeenCalled();
    expect(env.player()).toMatchObject({ kind: null, episode: null });
  });

  it("quitar el actual no afecta a otro contenido cargado y propaga el error", async () => {
    env.player().play(env.station);
    await env.tick();
    env.api.removeEpisodeFromQueue.mockRejectedValueOnce(new Error("sin red"));

    await expect(env.player().removeCurrent(1)).rejects.toThrow("sin red");

    expect(env.player()).toMatchObject({ kind: "radio" });
    expect(env.syncInfo().pending).toBe(false);
  });

  it("cambiar a la radio guarda la posición sin liberar el episodio", async () => {
    await env.play(makeEpisode(1), podcast);
    env.advanceAudio(300);

    env.player().play(env.station);
    await env.tick();
    env.player().dismiss();
    await env.tick();

    expect(env.api.saveEpisodeProgress.mock.calls.some((c) => c[1].positionSec === 300)).toBe(
      true,
    );
    expect(env.api.releaseCurrentEpisode).not.toHaveBeenCalled();
  });

  it("cerrar sesión guarda, vacía el reproductor y no libera el episodio", async () => {
    await env.play(makeEpisode(1), podcast);
    env.advanceAudio(300);

    await env.logout();
    await env.tick();

    expect(env.lastSave()).toMatchObject({ positionSec: 300 });
    expect(env.player()).toMatchObject({ kind: null, episode: null });
    expect(env.api.releaseCurrentEpisode).not.toHaveBeenCalled();
    // El progreso se envía antes de revocar la sesión.
    expect(env.api.saveEpisodeProgress.mock.invocationCallOrder.at(-1)).toBeLessThan(
      env.api.api.post.mock.invocationCallOrder[0]!,
    );
  });
});
