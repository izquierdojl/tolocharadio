import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PodcastEpisode, PodcastSummary, Station } from "../lib/types.js";

const playerState = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));

vi.mock("../hooks/useNowPlaying.js", () => ({ useNowPlaying: () => undefined }));
vi.mock("../stores/player.js", () => ({ usePlayerStore: () => playerState.current }));

import { PlayerBar } from "./PlayerBar.js";

const station: Station = {
  id: "s1",
  name: "Radio Tolocha",
  url: "https://example.org/live.mp3",
  homepage: null,
  favicon: null,
  country: "España",
  countryCode: "ES",
  language: "spanish",
  tags: [],
  codec: "MP3",
  bitrate: 128,
  isSsl: true,
  lastCheckOk: true,
  votes: null,
  clickCount: null,
  isCustom: false,
};

const podcast: PodcastSummary = {
  id: 2,
  feedUrl: "https://example.com/feed.xml",
  title: "Podcast de prueba",
  author: null,
  description: null,
  imageUrl: null,
  language: null,
  link: null,
  categories: [],
  lastFetchedAt: null,
  episodeCount: 1,
  isSubscribed: true,
};

const episode: PodcastEpisode = {
  id: 1,
  podcastId: 2,
  title: "Episodio de prueba",
  description: null,
  publishedAt: null,
  durationSec: 1800,
  imageUrl: null,
  episodeNumber: 1,
  seasonNumber: null,
  explicit: false,
  progress: null,
};

function baseState(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    kind: null,
    station: null,
    episode: null,
    podcast: null,
    isPlaying: false,
    isBuffering: false,
    status: "idle",
    error: null,
    toggle: () => {},
    dismiss: () => {},
    retry: () => {},
    seek: () => {},
    skip: () => {},
    currentTime: 0,
    duration: 0,
    playbackRate: 1,
    setPlaybackRate: () => {},
    volume: 0.8,
    muted: false,
    setVolume: () => {},
    toggleMute: () => {},
    nowPlaying: null,
    ...overrides,
  };
}

function renderPlayer(overrides: Record<string, unknown> = {}): string {
  playerState.current = baseState(overrides);
  return renderToStaticMarkup(<PlayerBar />);
}

describe("PlayerBar", () => {
  beforeEach(() => {
    playerState.current = baseState();
  });

  it("muestra el estado vacío como franja recta con silueta tenue integrada", () => {
    const html = renderPlayer();

    expect(html).toContain("border-t border-pine-800/80");
    expect(html).not.toContain("bottom-full");
    expect(html).toContain('data-mountain-backdrop=""');
    expect(html).toContain("pointer-events-none absolute inset-0");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("Elige una emisora para escuchar");
    expect(html).not.toContain('aria-label="Volumen"');
  });

  it("mantiene la fila única de radio con cabecera recta y silueta interior", () => {
    const html = renderPlayer({ kind: "radio", station, isPlaying: true });

    expect(html).toContain("border-t border-pine-800/80");
    expect(html).not.toContain("bottom-full");
    expect(html).toContain('data-mountain-backdrop=""');
    expect(html).toContain("Radio Tolocha");
    expect(html).toContain("EN DIRECTO");
    expect(html).toContain("Copiar enlace");
    expect(html).toContain('aria-label="Volumen"');
    expect(html).toContain('title="Pausar"');
    expect(html).not.toContain("Retroceder 15 segundos");
  });

  it("muestra podcast en dos filas con transporte y progreso integrados", () => {
    const html = renderPlayer({
      kind: "podcast",
      episode,
      podcast,
      currentTime: 60,
      duration: 1800,
    });

    expect(html).toContain("border-t border-pine-800/80");
    expect(html).not.toContain("bottom-full");
    expect(html).toContain('data-mountain-backdrop=""');
    expect(html).toContain("PODCAST");
    expect(html).toContain("Episodio de prueba");
    expect(html).toContain("Podcast de prueba");
    expect(html).toContain('aria-label="Retroceder 15 segundos"');
    expect(html).toContain('aria-label="Avanzar 30 segundos"');
    expect(html).toContain('aria-label="Posición del episodio"');
    expect(html).toContain('aria-label="Velocidad 1x"');
    expect(html).toContain("01:00");
    expect(html).toContain("30:00");
    expect(html).toContain("sm:grid-cols-[auto_minmax(0,1fr)_auto]");

    const title = html.indexOf("Episodio de prueba");
    const back = html.indexOf('aria-label="Retroceder 15 segundos"');
    const forward = html.indexOf('aria-label="Avanzar 30 segundos"');
    const progress = html.indexOf('aria-label="Posición del episodio"');
    expect(title).toBeGreaterThan(-1);
    expect(back).toBeGreaterThan(title);
    expect(forward).toBeGreaterThan(back);
    expect(progress).toBeGreaterThan(forward);
  });
});
