import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PodcastSummary } from "../../lib/types.js";
import { PodcastMultiSelect } from "./PodcastMultiSelect.js";

function podcast(id: number, title: string): PodcastSummary {
  return {
    id,
    feedUrl: `https://example.org/${id}.xml`,
    title,
    author: null,
    description: null,
    imageUrl: null,
    language: null,
    link: null,
    categories: [],
    lastFetchedAt: null,
    episodeCount: 0,
    isSubscribed: true,
  };
}

const noop = () => {};

describe("Selector múltiple de podcasts", () => {
  it("muestra los seleccionados como chips extraíbles y el buscador", () => {
    const html = renderToStaticMarkup(
      <PodcastMultiSelect
        podcasts={[podcast(1, "Planet Money"), podcast(2, "Historia semanal")]}
        selectedIds={[2]}
        onChange={noop}
      />,
    );
    expect(html).toContain("Historia semanal");
    expect(html).toContain('aria-label="Quitar Historia semanal"');
    expect(html).toContain('placeholder="Buscar por nombre…"');
    expect(html).toContain('role="combobox"');
  });

  it("sin selección no muestra chips", () => {
    const html = renderToStaticMarkup(
      <PodcastMultiSelect podcasts={[podcast(1, "Planet Money")]} selectedIds={[]} onChange={noop} />,
    );
    expect(html).not.toContain("Quitar");
    expect(html).toContain('placeholder="Buscar por nombre…"');
  });
});
