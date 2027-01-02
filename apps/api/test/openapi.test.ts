import { describe, expect, it } from "vitest";
import { buildOpenApi } from "../src/openapi.js";

describe("OpenAPI spec", () => {
  const spec = buildOpenApi() as {
    openapi: string;
    info: { title: string };
    paths: Record<string, Record<string, unknown>>;
    components: Record<string, unknown>;
  };

  it("es OpenAPI 3.1 con los metadatos correctos", () => {
    expect(spec.openapi).toBe("3.1.0");
    expect(spec.info.title).toBe("TolochaRadio API");
  });

  it("declara todos los endpoints requeridos", () => {
    const expected = [
      "/health",
      "/config",
      "/auth/register",
      "/auth/login",
      "/auth/refresh",
      "/auth/logout",
      "/auth/forgot-password",
      "/auth/reset-password",
      "/users/me",
      "/users/me/password",
      "/stations",
      "/stations/{id}",
      "/stations/countries",
      "/stations/languages",
      "/stations/tags",
      "/favorites",
      "/favorites/{stationId}",
      "/history",
      "/stats/me",
      "/stats/me/top",
      "/stats/me/timeline",
      "/stats/me/habits",
      "/stats/me/genres",
      "/stats/me/countries",
      "/stats/me/recent",
      "/playback/{stationId}",
      "/playback/{stationId}/live",
      "/playback/{stationId}/hls",
      "/playback/{stationId}/status",
      "/playback/{stationId}/now-playing",
      "/podcasts/search",
      "/podcasts/top",
      "/podcasts/resolve",
      "/podcasts/episodes/search",
      "/podcasts/subscriptions",
      "/podcasts/subscriptions/bulk",
      "/podcasts/subscriptions/opml",
      "/podcasts/subscriptions/{podcastId}",
      "/podcasts/{podcastId}",
      "/podcasts/{podcastId}/episodes",
      "/podcasts/episodes/{episodeId}/playback",
      "/podcasts/episodes/{episodeId}/download",
      "/podcasts/episodes/{episodeId}/stream",
      "/podcasts/episodes/{episodeId}/progress",
      "/podcasts/episodes/{episodeId}/dismiss",
      "/podcasts/queue",
      "/podcasts/queue/count",
      "/podcasts/queue/order",
      "/podcasts/queue/current",
      "/podcasts/queue/{episodeId}",
      "/podcasts/stats",
      "/podcasts/lists",
      "/podcasts/lists/{listId}",
      "/podcasts/lists/{listId}/items",
      "/podcasts/lists/{listId}/items/{episodeId}",
      "/podcasts/lists/{listId}/order",
      "/podcasts/lists/{listId}/play",
      "/podcasts/shares",
      "/podcasts/shares/{shareId}",
      "/shares/{token}",
      "/shares/{token}/episodes",
      "/shares/{token}/episodes/{episodeId}/stream",
    ];
    for (const path of expected) {
      expect(spec.paths).toHaveProperty(path);
    }
  });

  it("documenta los parametros firmados del proxy de subrecursos HLS", () => {
    const hlsGet = spec.paths["/playback/{stationId}/hls"]!.get! as {
      parameters?: Array<{ name: string; required?: boolean }>;
    };
    const names = (hlsGet.parameters ?? []).map((parameter) => parameter.name);
    expect(names).toEqual(expect.arrayContaining(["stationId", "u", "d", "s"]));
  });

  it("define el esquema bearerAuth y la respuesta de error", () => {
    const security = spec.components as {
      securitySchemes: Record<string, { type: string; scheme?: string }>;
    };
    expect(security.securitySchemes.bearerAuth!.type).toBe("http");
    expect(security.securitySchemes.bearerAuth!.scheme).toBe("bearer");
    expect(spec.components).toHaveProperty("schemas.Error");
  });

  it("protege las rutas privadas y deja pulicas las de catalogo", () => {
    const favoritesGet = spec.paths["/favorites"]!.get! as { security?: unknown };
    expect(favoritesGet.security).toBeDefined();
    const stationsGet = spec.paths["/stations"]!.get! as { security?: unknown };
    expect(Array.isArray(stationsGet.security) && stationsGet.security.length === 0).toBe(true);
    const countriesGet = spec.paths["/stations/countries"]!.get! as { security?: unknown };
    expect(Array.isArray(countriesGet.security) && countriesGet.security.length === 0).toBe(true);
    const languagesGet = spec.paths["/stations/languages"]!.get! as { security?: unknown };
    expect(Array.isArray(languagesGet.security) && languagesGet.security.length === 0).toBe(true);
    const tagsGet = spec.paths["/stations/tags"]!.get! as { security?: unknown };
    expect(Array.isArray(tagsGet.security) && tagsGet.security.length === 0).toBe(true);
  });

  it("documenta los endpoints de estadisticas con autenticacion y parametros", () => {
    const paths = [
      "/stats/me/top",
      "/stats/me/timeline",
      "/stats/me/habits",
      "/stats/me/genres",
      "/stats/me/countries",
      "/stats/me/recent",
    ];
    for (const path of paths) {
      const get = spec.paths[path]!.get! as { security?: unknown };
      expect(get.security).toBeDefined();
    }

    const topGet = spec.paths["/stats/me/top"]!.get! as {
      parameters?: Array<{ name: string; schema?: { default?: unknown } }>;
    };
    expect((topGet.parameters ?? []).map((parameter) => parameter.name)).toEqual(
      expect.arrayContaining(["from", "to", "limit"]),
    );

    const timelineGet = spec.paths["/stats/me/timeline"]!.get! as {
      parameters?: Array<{ name: string; schema?: { enum?: string[]; default?: unknown } }>;
    };
    const granularity = (timelineGet.parameters ?? []).find(
      (parameter) => parameter.name === "granularity",
    );
    expect(granularity?.schema?.enum).toEqual(["day", "week", "month"]);
    expect(granularity?.schema?.default).toBe("day");

    const resetRadio = spec.paths["/stats/me"]!.delete! as { security?: unknown };
    expect(resetRadio.security).toBeDefined();
    const resetPodcasts = spec.paths["/podcasts/stats"]!.delete! as { security?: unknown };
    expect(resetPodcasts.security).toBeDefined();
  });

  it("documenta el vaciado de la cola con keepEpisodeId", () => {
    const queueDelete = spec.paths["/podcasts/queue"]!.delete! as {
      parameters?: Array<{ name: string; in: string; schema?: { type?: string } }>;
    };
    const keep = (queueDelete.parameters ?? []).find(
      (parameter) => parameter.name === "keepEpisodeId",
    );
    expect(keep?.in).toBe("query");
    expect(keep?.schema?.type).toBe("integer");
  });

  it("documenta las listas con autenticación, esquemas y campos de configuración", () => {
    const listPaths = Object.entries(spec.paths).filter(([path]) => path.startsWith("/podcasts/lists"));
    for (const [, operations] of listPaths) {
      for (const operation of Object.values(operations) as Array<{ security?: unknown[] }>) {
        expect(operation.security).toHaveLength(1);
      }
    }
    expect(spec.components).toHaveProperty("schemas.PodcastList");
    expect(spec.components).toHaveProperty("schemas.PodcastListSummary");
    expect(spec.components).toHaveProperty("schemas.SmartListRules");
    expect(spec.components).toHaveProperty("schemas.PodcastListPreview");
    const schemas = (spec.components as { schemas: Record<string, { required?: string[] }> })
      .schemas;
    expect(schemas.PodcastListSummary!.required).toEqual(
      expect.arrayContaining(["kind", "rules"]),
    );
    expect(spec.paths["/podcasts/lists/preview"]).toBeDefined();
    expect(JSON.stringify(spec.paths)).toContain("LIST_SMART_READONLY");
    const config = JSON.stringify(spec.paths["/config"]);
    for (const field of ["podcastLists", "podcastSmartLists", "podcastListsMax", "podcastListItemsMax"]) {
      expect(config).toContain(field);
    }
  });

  it("documenta el episodio en reproducción y sus operaciones", () => {
    const path = spec.paths["/podcasts/queue/current"] as Record<
      "get" | "put" | "delete",
      { security?: unknown; parameters?: Array<{ name: string; required?: boolean }> }
    >;
    for (const method of ["get", "put", "delete"] as const) {
      expect(path[method]?.security).toBeDefined();
    }
    expect(path.delete.parameters).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: "episodeId", required: true })]),
    );
    const schemas = (spec.components as { schemas: Record<string, { required?: string[] }> })
      .schemas;
    expect(schemas.PodcastQueue!.required).toContain("current");
  });

  it("documenta la emisión y descarga firmada del archivo original", () => {
    const path = spec.paths["/podcasts/episodes/{episodeId}/download"] as {
      post?: { security?: unknown };
      get?: {
        security?: unknown;
        parameters?: Array<{ name: string }>;
        responses?: Record<string, { headers?: Record<string, unknown> }>;
      };
    };
    expect(path.post?.security).toBeDefined();
    expect(path.get?.security).toEqual([]);
    expect((path.get?.parameters ?? []).map((parameter) => parameter.name)).toEqual(
      expect.arrayContaining(["episodeId", "u", "exp", "sig"]),
    );
    expect(path.get?.responses?.["200"]?.headers).toHaveProperty("Content-Disposition");
    expect(path.get?.responses?.["206"]?.headers).toHaveProperty("Content-Disposition");
  });

  it("documenta la gestión de enlaces con sesión y su consumo sin ella", () => {
    for (const [path, operations] of Object.entries(spec.paths)) {
      const expected = path.startsWith("/podcasts/shares") ? 1 : path.startsWith("/shares") ? 0 : null;
      if (expected === null) continue;
      for (const operation of Object.values(operations) as Array<{ security?: unknown[] }>) {
        expect(operation.security).toHaveLength(expected);
      }
    }
    for (const schema of ["PodcastShare", "SharedContent", "SharedEpisode"]) {
      expect(spec.components).toHaveProperty(`schemas.${schema}`);
    }
    const config = JSON.stringify(spec.paths["/config"]);
    for (const field of ["podcastSharing", "podcastSharesMax", "podcastShareDefaultDays", "podcastShareMaxDays"]) {
      expect(config).toContain(field);
    }
  });
});
