import { describe, expect, it } from "vitest";
import {
  applyQueueOrder,
  filterQueueByTitle,
  nextQueueEpisode,
  parseOpmlFeedUrls,
} from "./podcastQueue.js";
import type { PodcastEpisode } from "./types.js";

function episode(id: number): PodcastEpisode {
  return {
    id,
    podcastId: 1,
    title: `Episodio ${id}`,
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

describe("nextQueueEpisode", () => {
  it("devuelve el primer episodio distinto del terminado", () => {
    expect(nextQueueEpisode([episode(1), episode(2)], 1)?.id).toBe(2);
  });

  it("devuelve null cuando la cola solo contiene el episodio terminado", () => {
    expect(nextQueueEpisode([episode(1)], 1)).toBeNull();
    expect(nextQueueEpisode([], 1)).toBeNull();
  });
});

describe("filterQueueByTitle", () => {
  const queue = {
    revision: 1,
    updatedAt: 1,
    limit: 200,
    current: episode(1),
    items: [episode(2), episode(12)],
  };

  it("devuelve la cola intacta sin término", () => {
    expect(filterQueueByTitle(queue, "  ")).toBe(queue);
  });

  it("filtra el episodio en reproducción igual que el resto", () => {
    const matching = filterQueueByTitle(queue, "episodio 1");
    expect(matching.current?.id).toBe(1);
    expect(matching.items.map((item) => item.id)).toEqual([12]);

    const other = filterQueueByTitle(queue, "episodio 2");
    expect(other.current).toBeNull();
    expect(other.items.map((item) => item.id)).toEqual([2]);
  });
});

describe("applyQueueOrder", () => {
  it("aplica el orden local sobre los episodios vigentes", () => {
    const items = [episode(1), episode(2), episode(3)];
    expect(applyQueueOrder(items, [3, 1, 2]).map((item) => item.id)).toEqual([3, 1, 2]);
  });

  it("omite IDs que ya no están en la cola del servidor", () => {
    const items = [episode(1), episode(2)];
    expect(applyQueueOrder(items, [2, 99, 1]).map((item) => item.id)).toEqual([2, 1]);
  });

  it("refleja campos actualizados como isFavorite sin cambiar el orden", () => {
    const updated = [{ ...episode(1), isFavorite: true }, episode(2)];
    const result = applyQueueOrder(updated, [2, 1]);
    expect(result.map((item) => item.id)).toEqual([2, 1]);
    expect(result.find((item) => item.id === 1)?.isFavorite).toBe(true);
  });
});

describe("parseOpmlFeedUrls", () => {
  it("extrae feeds con comillas dobles o simples y elimina duplicados", () => {
    const opml = `<?xml version="1.0" encoding="UTF-8"?>
      <opml version="2.0"><body>
        <outline text="A" xmlUrl="https://a.example.org/feed.xml" />
        <outline text='B' xmlUrl='https://b.example.org/rss' />
        <outline text="A bis" xmlUrl="https://a.example.org/feed.xml" />
        <outline text="Sin feed" />
      </body></opml>`;
    expect(parseOpmlFeedUrls(opml)).toEqual([
      "https://a.example.org/feed.xml",
      "https://b.example.org/rss",
    ]);
  });

  it("devuelve una lista vacía si el documento no tiene feeds", () => {
    expect(parseOpmlFeedUrls("<opml><body /></opml>")).toEqual([]);
  });
});
