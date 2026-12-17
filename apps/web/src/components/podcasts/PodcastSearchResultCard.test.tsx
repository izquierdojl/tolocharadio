import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { PodcastSearchResult } from "../../lib/types.js";
import { isInteractiveCardTarget } from "../../lib/cardInteraction.js";
import { PodcastSearchResultCard } from "./PodcastSearchResultCard.js";

const NOW = new Date(Date.UTC(2026, 11, 9, 12, 0, 0));

const base: PodcastSearchResult = {
  title: "Historia",
  author: "Autora",
  feedUrl: "https://feed.example.org/historia.xml",
  imageUrl: null,
  categories: ["Comedia"],
  description: "Un podcast de historia",
  latestEpisodeAt: Date.UTC(2026, 10, 18),
  episodeCount: 32,
  estimatedFrequency: "weekly",
};

function render(
  result: PodcastSearchResult,
  onPreview?: (feedUrl: string) => void,
): string {
  return renderToStaticMarkup(
    <PodcastSearchResultCard
      result={result}
      onSubscribe={() => undefined}
      onPreview={onPreview}
      pending={false}
    />,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("PodcastSearchResultCard", () => {
  it("muestra fecha, antigüedad, episodios y frecuencia", () => {
    const html = render(base);
    expect(html).toContain("Últ. episodio 18 nov 2026");
    expect(html).toContain("hace 3 semanas");
    expect(html).toContain("32 episodios");
    expect(html).toContain("~semanal");
    expect(html).toContain("Suscribirse");
  });

  it("omite la frecuencia cuando no está disponible", () => {
    const html = render({ ...base, estimatedFrequency: null });
    expect(html).toContain("Últ. episodio 18 nov 2026");
    expect(html).toContain("32 episodios");
    expect(html).not.toContain("~semanal");
  });

  it("omite la línea de actividad sin datos", () => {
    const html = render({
      ...base,
      latestEpisodeAt: null,
      episodeCount: null,
      estimatedFrequency: null,
    });
    expect(html).toContain("Historia");
    expect(html).toContain("Suscribirse");
    expect(html).not.toContain("Últ. episodio");
    expect(html).not.toContain("episodios");
    expect(html).not.toContain("Sin actividad reciente");
  });

  it("tolera respuestas antiguas sin los campos de actividad", () => {
    const legacy = {
      ...base,
      latestEpisodeAt: undefined,
      episodeCount: undefined,
      estimatedFrequency: undefined,
    } as unknown as PodcastSearchResult;
    const html = render(legacy);
    expect(html).not.toContain("Últ. episodio");
    expect(html).not.toContain("episodios");
    expect(html).toContain("Suscribirse");
  });

  it("avisa cuando el último episodio tiene más de un año", () => {
    const html = render({ ...base, latestEpisodeAt: Date.UTC(2024, 0, 1) });
    expect(html).toContain("Sin actividad reciente");
    expect(html).toContain("text-brand");
  });

  it("usa singular con un solo episodio", () => {
    const html = render({ ...base, episodeCount: 1 });
    expect(html).toContain("1 episodio");
    expect(html).not.toContain("1 episodios");
  });

  it("permite que la línea de actividad se ajuste en pantallas estrechas", () => {
    const html = render({
      ...base,
      estimatedFrequency: "several-per-week",
    });
    expect(html).toContain("flex flex-wrap items-center");
    expect(html).toContain("~varias veces por semana");
  });

  it("convierte el título en un botón accesible para abrir la previsualización", () => {
    const html = render(base, () => undefined);
    expect(html).toContain("cursor-pointer");
    expect(html).toMatch(/<button[^>]*title="Historia"[^>]*>Historia<\/button>/);
  });

  it("ignora los clics originados en controles internos de la tarjeta", () => {
    expect(isInteractiveCardTarget(null)).toBe(false);
    expect(isInteractiveCardTarget({ closest: () => null } as unknown as EventTarget)).toBe(false);
    expect(
      isInteractiveCardTarget({ closest: () => ({ tagName: "BUTTON" }) } as unknown as EventTarget),
    ).toBe(true);
  });
});
