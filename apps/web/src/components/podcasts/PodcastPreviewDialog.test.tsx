import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { PodcastEpisode, PodcastSummary } from "../../lib/types.js";

vi.mock("./useEpisodePlayback.js", () => ({
  useEpisodePlayback: () => ({
    isCurrent: false,
    isPlaying: false,
    isFailed: false,
    playTitle: "Reproducir",
    handlePlay: () => undefined,
  }),
}));

import {
  PodcastPreviewDialogView,
  PreviewEpisodeRowView,
  type PodcastPreviewDialogViewProps,
} from "./PodcastPreviewDialog.js";

const podcast: PodcastSummary = {
  id: 7,
  feedUrl: "https://example.org/feed.xml",
  title: "Historia de Tolocha",
  author: "Autora",
  description: "Un podcast sobre el valle.",
  imageUrl: null,
  language: "es",
  link: null,
  categories: ["Historia"],
  lastFetchedAt: null,
  episodeCount: 12,
  isSubscribed: false,
};

function makeEpisode(id: number, overrides: Partial<PodcastEpisode> = {}): PodcastEpisode {
  return {
    id,
    podcastId: podcast.id,
    title: `Tema ${id}`,
    description: null,
    publishedAt: Date.UTC(2026, 10, 17),
    durationSec: 1800,
    imageUrl: null,
    episodeNumber: id,
    seasonNumber: 1,
    explicit: false,
    progress: null,
    ...overrides,
  };
}

function renderView(props: Partial<PodcastPreviewDialogViewProps> = {}): string {
  return renderToStaticMarkup(
    <MemoryRouter>
      <PodcastPreviewDialogView onClose={() => undefined} {...props} />
    </MemoryRouter>,
  );
}

describe("PodcastPreviewDialogView", () => {
  it("muestra el estado de carga accesible", () => {
    const html = renderView({ loading: true });
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('role="status"');
    expect(html).toContain("Cargando podcast…");
    expect(html).toContain('aria-label="Cerrar previsualización"');
  });

  it("muestra el error con reintento y cierre sin desmontar el modal", () => {
    const html = renderView({ error: "El feed no responde", onRetry: () => undefined });
    expect(html).toContain("No se pudo cargar el podcast");
    expect(html).toContain("El feed no responde");
    expect(html).toContain("Reintentar");
    expect(html).toContain("Cerrar");
    expect(html).toContain('aria-modal="true"');
  });

  it("muestra la cabecera del podcast, la suscripción y el enlace a la ficha", () => {
    const html = renderView({
      data: { podcast, episodes: [makeEpisode(1)] },
    });
    expect(html).toContain("Historia de Tolocha");
    expect(html).toContain("Autora");
    expect(html).toContain("Un podcast sobre el valle.");
    expect(html).toContain("Historia");
    expect(html).toContain("Suscribirse");
    expect(html).toContain('href="/podcasts/7"');
    expect(html).toContain("Ver todos");
    expect(html).toContain("Últimos episodios");
  });

  it("limita la lista a los diez episodios más recientes", () => {
    const episodes = Array.from({ length: 12 }, (_, index) => makeEpisode(index + 1));
    const html = renderView({ data: { podcast, episodes } });
    expect(html).toContain("Tema 1");
    expect(html).toContain("Tema 10");
    expect(html).not.toContain("Tema 11");
    expect(html).not.toContain("Tema 12");
  });

  it("omite campos opcionales ausentes sin romper la vista", () => {
    const minimalPodcast: PodcastSummary = {
      ...podcast,
      author: null,
      description: null,
      imageUrl: null,
      categories: [],
    };
    const minimalEpisode = makeEpisode(1, {
      publishedAt: null,
      durationSec: null,
      progress: null,
    });
    const html = renderView({
      data: { podcast: minimalPodcast, episodes: [minimalEpisode] },
    });
    expect(html).toContain("Historia de Tolocha");
    expect(html).toContain("Tema 1");
    expect(html).not.toContain("undefined");
    expect(html).not.toContain("Invalid Date");
    expect(html).not.toContain("NaN");
  });

  it("muestra un vacío cuando el podcast no tiene episodios", () => {
    const html = renderView({ data: { podcast, episodes: [] } });
    expect(html).toContain("Todavía no hay episodios disponibles.");
  });

  it("muestra Suscrito deshabilitado cuando el podcast ya está suscrito", () => {
    const html = renderView({
      data: { podcast, episodes: [makeEpisode(1)] },
      isSubscribed: true,
    });
    expect(html).toContain("Suscrito");
    expect(html).not.toContain("Suscribirse");
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>.*Suscrito/s);
  });

  it("deshabilita el botón mientras la suscripción está en curso", () => {
    const html = renderView({
      data: { podcast, episodes: [makeEpisode(1)] },
      subscribePending: true,
    });
    expect(html).toContain("Suscribiendo…");
    expect(html).toContain('disabled=""');
  });
});

describe("PreviewEpisodeRowView", () => {
  function renderRow(overrides: Partial<Parameters<typeof PreviewEpisodeRowView>[0]> = {}): string {
    return renderToStaticMarkup(
      <PreviewEpisodeRowView
        episode={makeEpisode(1)}
        playTitle="Reproducir"
        isPlaying={false}
        isFailed={false}
        onPlay={() => undefined}
        {...overrides}
      />,
    );
  }

  it("muestra solo el control de reproducción y los datos del episodio", () => {
    const html = renderRow();
    expect(html).toContain("Tema 1");
    expect(html).toContain("17 nov 2026");
    expect(html).toContain("30:00");
    expect(html).toContain('aria-label="Reproducir"');
    expect(html).not.toContain("A la cola");
    expect(html).not.toContain("favoritos");
    expect(html).not.toContain("Descargar");
    expect(html).not.toContain("data-episode-title");
  });

  it("refleja los estados de pausa y reintento", () => {
    expect(renderRow({ playTitle: "Pausar", isPlaying: true })).toContain('aria-label="Pausar"');
    expect(renderRow({ playTitle: "Reintentar", isFailed: true })).toContain(
      'aria-label="Reintentar"',
    );
  });

  it("muestra el progreso parcial y el estado completado", () => {
    const partial = renderRow({
      episode: makeEpisode(1, {
        progress: {
          positionSec: 60,
          durationSec: 1800,
          completed: false,
          completedAt: null,
          updatedAt: 1,
        },
      }),
    });
    expect(partial).toContain("width:3%");

    const completed = renderRow({
      episode: makeEpisode(1, {
        progress: {
          positionSec: 1800,
          durationSec: 1800,
          completed: true,
          completedAt: 1,
          updatedAt: 1,
        },
      }),
    });
    expect(completed).toContain("Completado");
    expect(completed).not.toContain("width:");
  });
});
