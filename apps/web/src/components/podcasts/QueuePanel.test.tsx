import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PodcastEpisode, PodcastQueue, PodcastSummary } from "../../lib/types.js";
import { QueuePanel } from "./QueuePanel.js";

const playingId = vi.hoisted(() => ({ value: null as number | null }));

// La fila delega en estos módulos, que requieren audio o un proveedor de datos.
vi.mock("./useEpisodePlayback.js", () => ({
  useEpisodePlayback: (episode: PodcastEpisode) => {
    const isPlaying = playingId.value === episode.id;
    return {
      isCurrent: isPlaying,
      isPlaying,
      isFailed: false,
      playTitle: isPlaying ? "Pausar" : "Reproducir",
      handlePlay: () => {},
    };
  },
}));
vi.mock("./useEpisodeFavorite.js", () => ({
  useEpisodeFavorite: () => ({ isFavorite: false, pending: false, toggle: () => {} }),
}));
vi.mock("./EpisodeDownloadButton.js", () => ({ EpisodeDownloadButton: () => null }));

function episode(id: number, title: string): PodcastEpisode {
  return {
    id,
    podcastId: 1,
    title,
    description: null,
    publishedAt: null,
    durationSec: 600,
    imageUrl: null,
    episodeNumber: null,
    seasonNumber: null,
    explicit: false,
    progress: null,
  };
}

const alfa = episode(1, "Alfa");
const beta = episode(2, "Beta");
const gamma = episode(3, "Gamma");

function render(
  queue: Pick<PodcastQueue, "current" | "items">,
  reorderEnabled = true,
): string {
  return renderToStaticMarkup(
    <QueuePanel
      queue={{ revision: 1, updatedAt: 1, limit: 200, ...queue }}
      podcasts={new Map<number, PodcastSummary>()}
      onReorder={() => {}}
      onRemove={() => {}}
      onRemoveCurrent={() => {}}
      reorderEnabled={reorderEnabled}
    />,
  );
}

/** Texto de la sección que encabeza `heading`, hasta la siguiente sección. */
function section(html: string, heading: string): string {
  return html.split("<section").find((part) => part.includes(`>${heading}</h2>`)) ?? "";
}

const positions = (html: string) =>
  [...html.matchAll(/text-xs text-faint">(\d+)<\/span>/g)].map((match) => Number(match[1]));

describe("Episodio en reproducción en la vista de cola", () => {
  it("lo muestra en cabeza y numera desde 1 los de a continuación", () => {
    const html = render({ current: alfa, items: [beta, gamma] });
    const head = section(html, "En reproducción");
    const next = section(html, "A continuación");

    expect(html.indexOf("En reproducción")).toBeLessThan(html.indexOf("A continuación"));
    expect(head).toContain("Alfa");
    expect(head).not.toContain("Beta");
    expect(next).not.toContain("Alfa");
    expect(next.indexOf("Beta")).toBeLessThan(next.indexOf("Gamma"));
    expect(positions(html)).toEqual([1, 2]);
  });

  it("ofrece reproducir y quitar en la cabecera, sin arrastre", () => {
    const head = section(render({ current: alfa, items: [beta] }), "En reproducción");

    expect(head).toContain('aria-label="Reproducir"');
    expect(head).toContain('aria-label="Quitar de la cola"');
    expect(head).not.toContain("Reordenar episodio");
  });

  it.each([
    ["sonando", 1, "Pausar"],
    ["en pausa", null, "Reproducir"],
  ])("sigue en cabeza %s", (_label, playing, action) => {
    playingId.value = playing;
    const head = section(render({ current: alfa, items: [beta] }), "En reproducción");
    playingId.value = null;

    expect(head).toContain("Alfa");
    expect(head).toContain(`aria-label="${action}"`);
  });

  it("avisa de que no hay más episodios cuando solo queda el actual", () => {
    const html = render({ current: alfa, items: [] });

    expect(section(html, "En reproducción")).toContain("Alfa");
    expect(html).toContain("No hay más episodios en cola");
    expect(html).not.toContain("Tu cola está vacía");
  });

  it("no muestra ese aviso mientras se filtra", () => {
    expect(render({ current: alfa, items: [] }, false)).not.toContain(
      "No hay más episodios en cola",
    );
  });

  it("sin episodio en reproducción solo lista los de a continuación", () => {
    const html = render({ current: null, items: [beta] });

    expect(html).not.toContain("En reproducción");
    expect(positions(html)).toEqual([1]);
  });

  it("muestra la cola vacía cuando no hay nada", () => {
    expect(render({ current: null, items: [] })).toContain("Tu cola está vacía");
  });
});
