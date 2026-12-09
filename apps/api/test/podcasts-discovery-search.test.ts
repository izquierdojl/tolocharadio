import { afterEach, describe, expect, it, vi } from "vitest";
import { request, setupServer } from "./helpers.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

async function registerAndLogin(app: Parameters<typeof request>[0]) {
  const res = await request(app)
    .post("/api/v1/auth/register")
    .send({ email: "user@example.com", password: "Password123!", name: "Test" })
    .expect(201);
  return res.body.accessToken as string;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function itunesPodcast(overrides: Record<string, unknown> = {}) {
  return {
    collectionId: 100,
    wrapperType: "track",
    kind: "podcast",
    collectionName: "Historia",
    artistName: "Autora",
    feedUrl: "https://feed.example.org/historia.xml",
    artworkUrl600: "https://feed.example.org/historia.jpg",
    genres: ["Podcasts", "History"],
    releaseDate: "2026-03-29T00:00:00Z",
    trackCount: 50,
    ...overrides,
  };
}

function itunesEpisode(collectionId: number, releaseDate: string) {
  return { wrapperType: "podcastEpisode", collectionId, releaseDate };
}

function appleSearchMock(lookupStatus = 200) {
  return vi.fn(async (input: unknown) => {
    const url = String(input);
    if (url.startsWith("https://itunes.apple.com/search")) {
      return json({ results: [itunesPodcast()] });
    }
    if (url.startsWith("https://itunes.apple.com/lookup")) {
      if (lookupStatus !== 200) return json({}, lookupStatus);
      return json({
        results: [
          itunesPodcast(),
          itunesEpisode(100, "2026-03-08T00:00:00Z"),
          itunesEpisode(100, "2026-03-15T00:00:00Z"),
          itunesEpisode(100, "2026-03-22T00:00:00Z"),
          itunesEpisode(100, "2026-03-29T00:00:00Z"),
        ],
      });
    }
    return json({}, 404);
  });
}

async function withServer(
  env: Record<string, string>,
  fn: (srv: ReturnType<typeof setupServer>, token: string) => Promise<void>,
) {
  const srv = setupServer({ PODCASTS_ENABLED: "true", ...env });
  try {
    await fn(srv, await registerAndLogin(srv.app));
  } finally {
    srv.db.sqlite.close();
  }
}

describe("GET /podcasts/search (directorio)", () => {
  it("enriquece los resultados de Apple con fecha, episodios y cadencia", async () => {
    const fetchMock = appleSearchMock();
    vi.stubGlobal("fetch", fetchMock);
    await withServer({ PODCAST_DISCOVERY_PROVIDER: "itunes" }, async (srv, token) => {
      const res = await request(srv.app)
        .get("/api/v1/podcasts/search?q=historia")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

      expect(res.body.items).toHaveLength(1);
      expect(res.body.items[0]).toMatchObject({
        title: "Historia",
        feedUrl: "https://feed.example.org/historia.xml",
        latestEpisodeAt: Date.parse("2026-03-29T00:00:00Z"),
        episodeCount: 50,
        estimatedFrequency: "weekly",
      });

      const lookup = new URL(String(fetchMock.mock.calls[1]![0]));
      expect(lookup.pathname).toBe("/lookup");
      expect(lookup.searchParams.get("id")).toBe("100");
      expect(lookup.searchParams.get("entity")).toBe("podcastEpisode");
      expect(lookup.searchParams.get("limit")).toBe("4");
    });
  });

  it("mantiene la busqueda si falla el lookup de episodios", async () => {
    vi.stubGlobal("fetch", appleSearchMock(500));
    await withServer({ PODCAST_DISCOVERY_PROVIDER: "itunes" }, async (srv, token) => {
      const res = await request(srv.app)
        .get("/api/v1/podcasts/search?q=historia")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

      expect(res.body.items[0]).toMatchObject({
        title: "Historia",
        latestEpisodeAt: Date.parse("2026-03-29T00:00:00Z"),
        episodeCount: 50,
        estimatedFrequency: null,
      });
    });
  });

  it("deja a null los datos de actividad ausentes", async () => {
    const fetchMock = vi.fn(async (input: unknown) => {
      const url = String(input);
      if (url.startsWith("https://itunes.apple.com/search")) {
        return json({
          results: [itunesPodcast({ releaseDate: undefined, trackCount: undefined })],
        });
      }
      if (url.startsWith("https://itunes.apple.com/lookup")) {
        return json({
          results: [itunesPodcast({ releaseDate: undefined, trackCount: undefined })],
        });
      }
      return json({}, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
    await withServer({ PODCAST_DISCOVERY_PROVIDER: "itunes" }, async (srv, token) => {
      const res = await request(srv.app)
        .get("/api/v1/podcasts/search?q=historia")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

      expect(res.body.items[0]).toMatchObject({
        title: "Historia",
        latestEpisodeAt: null,
        episodeCount: null,
        estimatedFrequency: null,
      });
    });
  });

  it("mapea la actividad de Podcast Index sin estimar cadencia", async () => {
    const fetchMock = vi.fn(async (_input: unknown) =>
      json({
        feeds: [
          {
            url: "https://feed.example.org/sociedad.xml",
            title: "Sociedad",
            author: "Autora",
            artwork: "https://feed.example.org/sociedad.jpg",
            description: "Un podcast",
            categories: { 1: "Society" },
            newestItemPubdate: 1_700_000_000,
            episodeCount: 42,
          },
        ],
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await withServer(
      {
        PODCAST_DISCOVERY_PROVIDER: "podcastindex",
        PODCASTINDEX_API_KEY: "key",
        PODCASTINDEX_API_SECRET: "secret",
      },
      async (srv, token) => {
        const res = await request(srv.app)
          .get("/api/v1/podcasts/search?q=sociedad")
          .set("Authorization", `Bearer ${token}`)
          .expect(200);

        expect(res.body.items[0]).toMatchObject({
          title: "Sociedad",
          latestEpisodeAt: 1_700_000_000_000,
          episodeCount: 42,
          estimatedFrequency: null,
        });
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(String(fetchMock.mock.calls[0]![0])).toContain(
          "https://api.podcastindex.org/api/1.0/search/byterm",
        );
      },
    );
  });

  it("sirve la segunda busqueda desde cache sin repetir el lookup", async () => {
    const fetchMock = appleSearchMock();
    vi.stubGlobal("fetch", fetchMock);
    await withServer({ PODCAST_DISCOVERY_PROVIDER: "itunes" }, async (srv, token) => {
      const first = await request(srv.app)
        .get("/api/v1/podcasts/search?q=historia")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);
      const calls = fetchMock.mock.calls.length;

      const second = await request(srv.app)
        .get("/api/v1/podcasts/search?q=historia")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

      expect(fetchMock.mock.calls.length).toBe(calls);
      expect(first.body.items[0].estimatedFrequency).toBe("weekly");
      expect(second.body.items[0].estimatedFrequency).toBe("weekly");
    });
  });
});
