import { describe, expect, it, vi } from "vitest";
import {
  buildShareUrl,
  canShareWithSystem,
  copyShareUrl,
  isPodcastSharingEnabled,
  parseShareStart,
  seekToShareStart,
  shareWithSystem,
} from "./podcastShare.js";
import type { PublicConfig } from "./types.js";

describe("enlace compartido", () => {
  it("compone la URL con el momento de inicio solo si se pide", () => {
    const origin = "https://radio.example.org";
    expect(buildShareUrl(origin, "/compartido/abc", null)).toBe(`${origin}/compartido/abc`);
    expect(buildShareUrl(origin, "/compartido/abc", 754.8)).toBe(`${origin}/compartido/abc?t=754`);
    expect(buildShareUrl(origin, "/compartido/abc", 0.4)).toBe(`${origin}/compartido/abc`);
  });

  it("interpreta ?t= e ignora los valores no válidos", () => {
    expect(parseShareStart("754", 1800)).toBe(754);
    expect(parseShareStart("754", null)).toBe(754);
    for (const raw of [null, "", "-5", "abc", "1.5", "1e3", "1800", "99999999"]) {
      expect(parseShareStart(raw, 1800)).toBe(0);
    }
  });

  it("sitúa el audio salvo que el inicio supere la duración real", () => {
    const audio = { currentTime: 0, duration: 1800 };
    seekToShareStart(audio, 754);
    expect(audio.currentTime).toBe(754);

    const short = { currentTime: 0, duration: 600 };
    seekToShareStart(short, 754);
    expect(short.currentTime).toBe(0);
  });

  it("depende de la capacidad publicada por el servidor", () => {
    const config = (podcastSharing?: boolean) =>
      ({ features: { podcastSharing } }) as unknown as PublicConfig;
    expect(isPodcastSharingEnabled(config(true))).toBe(true);
    expect(isPodcastSharingEnabled(config(false))).toBe(false);
    expect(isPodcastSharingEnabled(config())).toBe(false);
    expect(isPodcastSharingEnabled(undefined)).toBe(false);
  });
});

describe("menú de compartir del sistema", () => {
  const data = { title: "Episodio", url: "https://radio.example.org/compartido/abc" };

  it("entrega el título y el enlace", async () => {
    const share = vi.fn(async () => undefined);
    expect(canShareWithSystem({ share })).toBe(true);
    expect(await shareWithSystem({ share }, data)).toBe("shared");
    expect(share).toHaveBeenCalledWith(data);
  });

  it("distingue la cancelación del fallo", async () => {
    const rejects = (name: string) => ({
      share: () => Promise.reject(Object.assign(new Error(name), { name })),
    });
    expect(await shareWithSystem(rejects("AbortError"), data)).toBe("cancelled");
    expect(await shareWithSystem(rejects("NotAllowedError"), data)).toBe("failed");
  });

  it("detecta el navegador sin menú", () => {
    expect(canShareWithSystem({})).toBe(false);
  });
});

describe("copia al portapapeles", () => {
  it("informa de si se pudo copiar", async () => {
    const writeText = vi.fn(async () => undefined);
    expect(await copyShareUrl({ clipboard: { writeText } }, "enlace")).toBe(true);
    expect(writeText).toHaveBeenCalledWith("enlace");
    expect(await copyShareUrl({}, "enlace")).toBe(false);
    const denied = { writeText: () => Promise.reject(new Error("denegado")) };
    expect(await copyShareUrl({ clipboard: denied }, "enlace")).toBe(false);
  });
});
