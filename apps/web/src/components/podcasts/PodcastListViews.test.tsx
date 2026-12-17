import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { defaultSmartListRules } from "../../lib/smartLists.js";
import type { PodcastEpisode, PodcastList, PodcastListSummary } from "../../lib/types.js";
import { AddToListPanel } from "./AddToListMenu.js";
import { ListCards, ListDetailView } from "./PodcastListViews.js";

// Las filas delegan en estos módulos, que requieren audio o un proveedor de datos.
vi.mock("./useEpisodePlayback.js", () => ({
  useEpisodePlayback: () => ({
    isCurrent: false,
    isPlaying: false,
    isFailed: false,
    playTitle: "Reproducir",
    handlePlay: () => {},
  }),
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

const summary: PodcastListSummary = {
  id: 3,
  name: "Viaje",
  description: "Para el coche",
  kind: "manual",
  rules: null,
  revision: 1,
  episodeCount: 1,
  createdAt: 1,
  updatedAt: 1,
};

const noop = () => {};

function renderDetail(items: PodcastEpisode[], overrides: Partial<PodcastList> = {}): string {
  const list: PodcastList = { ...summary, items, ...overrides };
  return renderToStaticMarkup(
    <MemoryRouter>
      <ListDetailView
        list={list}
        podcasts={new Map()}
        orderKey="1"
        playPending={false}
        onPlay={noop}
        onReorder={noop}
        onRemove={noop}
        onEdit={noop}
        onDelete={noop}
      />
    </MemoryRouter>,
  );
}

/** Etiqueta de apertura del botón que contiene `text`. */
function buttonOf(html: string, text: string): string {
  const button = html.split("<button").find((part) => part.includes(text)) ?? "";
  return button.slice(0, button.indexOf(">"));
}

describe("Listado de listas", () => {
  const render = (lists: PodcastListSummary[]) =>
    renderToStaticMarkup(
      <MemoryRouter>
        <ListCards lists={lists} onEdit={noop} onDelete={noop} />
      </MemoryRouter>,
    );

  it("muestra nombre, recuento y acciones, enlazando al detalle", () => {
    const html = render([summary]);
    expect(html).toContain('href="/podcasts/listas/3"');
    expect(html).toContain("1 episodio");
    expect(html).toContain('aria-label="Editar la lista Viaje"');
    expect(html).toContain('aria-label="Borrar la lista Viaje"');
  });

  it("tiene estado vacío", () => {
    expect(render([])).toContain("Todavía no tienes listas");
  });
});

describe("Detalle de una lista", () => {
  it("muestra los episodios en orden, reordenables y con «quitar de la lista»", () => {
    const html = renderDetail([episode(1, "Alfa"), episode(2, "Beta")]);
    expect(html.indexOf("Alfa")).toBeLessThan(html.indexOf("Beta"));
    expect(html).toContain('aria-label="Reordenar Alfa"');
    expect(html).toContain('aria-label="Quitar de la lista"');
    expect(html).not.toContain("Quitar de la cola");
    expect(buttonOf(html, "Reproducir lista")).not.toContain("disabled=");
  });

  it("muestra la fecha de publicación del episodio en una lista manual", () => {
    const html = renderDetail([
      { ...episode(1, "Alfa"), publishedAt: Date.UTC(2026, 10, 17) },
      episode(2, "Beta"),
    ]);
    expect(html).toContain("Podcast · 17 nov 2026 · 10:00");
    expect(html).toContain('title="Podcast · 17 nov 2026 · 10:00"');
  });

  it("sin fecha: la fila conserva «podcast · duración» sin separadores vacíos", () => {
    const html = renderDetail([episode(1, "Alfa")]);
    expect(html).toContain("Podcast · 10:00");
    expect(html).not.toContain("Podcast ·  ·");
    expect(html).not.toContain("Invalid Date");
  });

  it("vacía: estado vacío y «Reproducir lista» deshabilitado", () => {
    const html = renderDetail([]);
    expect(html).toContain("Esta lista está vacía");
    expect(buttonOf(html, "Reproducir lista")).toContain("disabled=");
  });

  it("inteligente: resumen de reglas, sin quitar ni reordenar, con reproducción", () => {
    const html = renderDetail([episode(1, "Alfa")], {
      kind: "smart",
      rules: { ...defaultSmartListRules(), publishedWithinDays: 7 },
    });
    expect(html).toContain("Lista inteligente");
    expect(html).toContain("últimos 7 días");
    expect(html).not.toContain('aria-label="Quitar de la lista"');
    expect(html).not.toContain('aria-label="Reordenar episodio"');
    expect(buttonOf(html, "Reproducir lista")).not.toContain("disabled=");
  });

  it("inteligente: muestra la fecha de publicación de sus episodios evaluados", () => {
    const html = renderDetail(
      [{ ...episode(1, "Alfa"), publishedAt: Date.UTC(2026, 10, 17) }],
      { kind: "smart", rules: defaultSmartListRules() },
    );
    expect(html).toContain("Podcast · 17 nov 2026 · 10:00");
  });

  it("inteligente vacía: ninguna regla coincide ahora y reproducir deshabilitado", () => {
    const html = renderDetail([], {
      kind: "smart",
      rules: defaultSmartListRules(),
    });
    expect(html).toContain("Sin episodios ahora");
    expect(html).toContain("Ninguna regla coincide ahora mismo");
    expect(buttonOf(html, "Reproducir lista")).toContain("disabled=");
  });
});

describe("Menú «Añadir a lista»", () => {
  const render = (lists: PodcastListSummary[] | undefined) =>
    renderToStaticMarkup(<AddToListPanel lists={lists} onToggle={noop} onCreate={noop} />);

  it("marca las listas que ya tienen el episodio", () => {
    const html = render([
      { ...summary, containsEpisode: true },
      { ...summary, id: 4, name: "Cena", containsEpisode: false },
    ]);
    expect(html.match(/aria-checked="true"/g)).toHaveLength(1);
    expect(html.match(/aria-checked="false"/g)).toHaveLength(1);
  });

  it("no ofrece las listas inteligentes", () => {
    const html = render([
      { ...summary, id: 8, name: "Automática", kind: "smart", rules: defaultSmartListRules() },
      { ...summary, id: 4, name: "Cena", containsEpisode: false },
    ]);
    expect(html).not.toContain("Automática");
    expect(html.match(/aria-checked=/g)).toHaveLength(1);
  });

  it("sin listas permite crear una", () => {
    const html = render([]);
    expect(html).toContain("Todavía no tienes listas");
    expect(html).toContain('aria-label="Nombre de la nueva lista"');
  });
});
