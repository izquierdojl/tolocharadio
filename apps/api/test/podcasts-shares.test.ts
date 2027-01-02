import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer, get as httpGet, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashToken } from "../src/lib/token.js";
import { request, setupServer, type TestServer } from "./helpers.js";

const DAY_MS = 86_400_000;
const FEED_SECRET = "feed-secreto-123";
const AUDIO_SECRET = "audio-secreto-456";
const SITE = "https://sitio.example.org/suscriptores";
const NOT_FOUND = { code: "SHARE_NOT_FOUND", status: 404 };

let srv: TestServer;
let token: string;
let fetchMock: ReturnType<typeof mockOrigin>;
const tempDirs: string[] = [];

function feed(name: string, count: number) {
  return {
    title: `Podcast ${name}`,
    author: "Autora",
    description: "Descripción del podcast",
    imageUrl: "https://img.example.org/portada.jpg",
    language: "es",
    link: SITE,
    categories: ["Historia"],
    episodes: Array.from({ length: count }, (_, i) => ({
      guid: `${name}-${i + 1}`,
      title: `${name} ${i + 1}`,
      description: `Descripción ${i + 1}`,
      audioUrl: `https://audio.example.org/${name}-${i + 1}.mp3?key=${AUDIO_SECRET}`,
      publishedAt: (i + 1) * 1000,
      durationSec: 1800,
      imageUrl: null,
      episodeNumber: i + 1,
      seasonNumber: 1,
      explicit: false,
    })),
  };
}

function ingest(name: string, count: number, server = srv) {
  const podcast = server.ctx.podcastCatalog.persistParsedFeed(
    `https://feeds.example.org/${name}.xml?auth=${FEED_SECRET}`,
    feed(name, count),
    { etag: null, lastModified: null },
  );
  const episodes = server.ctx.podcastCatalog.listEpisodesForUser(podcast.id, 1).items;
  return { podcast, episodes };
}

async function register(email: string, server = srv): Promise<string> {
  const res = await request(server.app)
    .post("/api/v1/auth/register")
    .send({ email, password: "Password123!", name: "Nombre Reservado" })
    .expect(201);
  return res.body.accessToken as string;
}

const create = (body: object, bearer = token, server = srv) =>
  request(server.app)
    .post("/api/v1/podcasts/shares")
    .set("Authorization", `Bearer ${bearer}`)
    .send(body);

const listShares = (bearer = token) =>
  request(srv.app).get("/api/v1/podcasts/shares").set("Authorization", `Bearer ${bearer}`);

const streamPath = (shareToken: string, episodeId: number) =>
  `/api/v1/shares/${shareToken}/episodes/${episodeId}/stream`;

const expire = (shareId: number) =>
  srv.db.sqlite
    .prepare("UPDATE podcast_shares SET expires_at = ? WHERE id = ?")
    .run(Date.now() - 1, shareId);

/** Origen de audio simulado: 206 si llega Range; si no, 200. */
function mockOrigin() {
  return vi.fn(async (_url: unknown, init?: RequestInit): Promise<Response> => {
    const range = ((init?.headers ?? {}) as Record<string, string>).Range;
    return range
      ? new Response("x".repeat(1024), {
          status: 206,
          headers: {
            "content-type": "audio/mpeg",
            "content-range": "bytes 0-1023/5000",
            "cache-control": "public, max-age=86400",
          },
        })
      : new Response("audio", { status: 200, headers: { "content-type": "audio/mpeg" } });
  });
}

beforeEach(async () => {
  fetchMock = mockOrigin();
  vi.stubGlobal("fetch", fetchMock);
  srv = setupServer();
  token = await register("comparte@example.com");
});

afterEach(() => {
  vi.unstubAllGlobals();
  srv.db.sqlite.close();
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("gestión de enlaces compartidos", () => {
  it("crea enlaces de episodio y de podcast con 30 días por defecto", async () => {
    const { podcast, episodes } = ingest("uno", 2);
    const before = Date.now();
    const res = await create({ episodeId: episodes[0]!.id }).expect(201);
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.body.share).toMatchObject({
      kind: "episode",
      podcastId: podcast.id,
      podcastTitle: "Podcast uno",
      episodeId: episodes[0]!.id,
      episodeTitle: episodes[0]!.title,
    });
    expect(res.body.path).toBe(`/compartido/${res.body.token}`);
    expect(res.body.share.expiresAt - res.body.share.createdAt).toBe(30 * DAY_MS);
    expect(res.body.share.createdAt).toBeGreaterThanOrEqual(before);

    const show = await create({ podcastId: podcast.id, expiresInDays: 7 }).expect(201);
    expect(show.body.share).toMatchObject({ kind: "podcast", episodeId: null });
    expect(show.body.share.expiresAt - show.body.share.createdAt).toBe(7 * DAY_MS);
  });

  it("crea un enlace distinto cada vez y guarda solo el resumen del token", async () => {
    const { episodes } = ingest("uno", 1);
    const first = await create({ episodeId: episodes[0]!.id }).expect(201);
    const second = await create({ episodeId: episodes[0]!.id }).expect(201);
    expect(first.body.token).not.toBe(second.body.token);
    // 128 bits en base64url son 22 caracteres.
    expect(first.body.token).toMatch(/^[\w-]{22,}$/);

    const rows = JSON.stringify(srv.db.sqlite.prepare("SELECT * FROM podcast_shares").all());
    expect(rows).not.toContain(first.body.token);
    expect(rows).toContain(hashToken(first.body.token));

    const list = JSON.stringify((await listShares().expect(200)).body);
    expect(list).not.toContain(first.body.token);
    expect(list).not.toContain(hashToken(first.body.token));
  });

  it("rechaza destinos y caducidades no válidos sin crear nada", async () => {
    const { podcast, episodes } = ingest("uno", 1);
    const episodeId = episodes[0]!.id;
    for (const body of [
      {},
      { episodeId, podcastId: podcast.id },
      { episodeId, expiresInDays: 0 },
      { episodeId, expiresInDays: 366 },
      { episodeId, expiresInDays: null },
    ]) {
      const res = await create(body).expect(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    }
    expect((await create({ episodeId: 9999 }).expect(404)).body.error.code).toBe("EPISODE_NOT_FOUND");
    expect((await create({ podcastId: 9999 }).expect(404)).body.error.code).toBe("PODCAST_NOT_FOUND");
    await request(srv.app).post("/api/v1/podcasts/shares").send({ episodeId }).expect(401);
    expect((await listShares().expect(200)).body.items).toEqual([]);
  });

  it("limita los enlaces vigentes sin contar los caducados", async () => {
    const { episodes } = ingest("uno", 1);
    const episodeId = episodes[0]!.id;
    const ids = Array.from(
      { length: 100 },
      () => srv.ctx.podcastShares.create(1, { episodeId }).share.id,
    );
    expect((await create({ episodeId }).expect(409)).body.error.code).toBe("SHARE_LIMIT_REACHED");
    expire(ids[0]!);
    await create({ episodeId }).expect(201);
    // Los caducados se purgan al crear.
    expect(srv.db.sqlite.prepare("SELECT count(*) AS n FROM podcast_shares").get()).toEqual({ n: 100 });
  });

  it("lista solo los propios vigentes, primero el más reciente", async () => {
    const { podcast, episodes } = ingest("uno", 1);
    const other = await register("otra@example.com");
    const expired = await create({ podcastId: podcast.id }).expect(201);
    const first = await create({ episodeId: episodes[0]!.id }).expect(201);
    const second = await create({ podcastId: podcast.id }).expect(201);
    await create({ podcastId: podcast.id }, other).expect(201);
    expire(expired.body.share.id);

    const res = await listShares().expect(200);
    expect(res.body.items.map((item: { id: number }) => item.id)).toEqual([
      second.body.share.id,
      first.body.share.id,
    ]);
  });

  it("retira un enlace propio pero no uno ajeno", async () => {
    const { podcast } = ingest("uno", 1);
    const other = await register("otra@example.com");
    const { body } = await create({ podcastId: podcast.id }).expect(201);
    const remove = (bearer: string) =>
      request(srv.app)
        .delete(`/api/v1/podcasts/shares/${body.share.id}`)
        .set("Authorization", `Bearer ${bearer}`);

    expect((await remove(other).expect(404)).body.error).toMatchObject(NOT_FOUND);
    await request(srv.app).get(`/api/v1/shares/${body.token}`).expect(200);

    await remove(token).expect(200);
    await request(srv.app).get(`/api/v1/shares/${body.token}`).expect(404);
    expect((await listShares().expect(200)).body.items).toEqual([]);
  });

  it("deja de funcionar al eliminar la cuenta que lo creó", async () => {
    const { podcast } = ingest("uno", 1);
    const { body } = await create({ podcastId: podcast.id }).expect(201);
    srv.db.sqlite.prepare("DELETE FROM users WHERE email = 'comparte@example.com'").run();
    await request(srv.app).get(`/api/v1/shares/${body.token}`).expect(404);
  });
});

describe("consulta pública de un enlace", () => {
  it("devuelve el episodio sin datos reservados", async () => {
    const { episodes } = ingest("uno", 2);
    const { body } = await create({ episodeId: episodes[0]!.id }).expect(201);
    const res = await request(srv.app).get(`/api/v1/shares/${body.token}`).expect(200);
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.body).toMatchObject({
      kind: "episode",
      expiresAt: body.share.expiresAt,
      podcast: { title: "Podcast uno" },
      episode: { id: episodes[0]!.id, title: "uno 2" },
    });
    await request(srv.app)
      .get(`/api/v1/shares/${body.token}/episodes`)
      .expect(404)
      .expect((r) => expect(r.body.error).toMatchObject(NOT_FOUND));
  });

  it("pagina los episodios activos del podcast e incluye los nuevos", async () => {
    const { podcast, episodes } = ingest("uno", 3);
    srv.db.sqlite
      .prepare("UPDATE podcast_episodes SET removed_at = 1 WHERE id = ?")
      .run(episodes[2]!.id);
    const { body } = await create({ podcastId: podcast.id }).expect(201);
    const page = (query: string) =>
      request(srv.app).get(`/api/v1/shares/${body.token}/episodes${query}`);
    const titles = (res: { body: { items: Array<{ title: string }> } }) =>
      res.body.items.map((item) => item.title);

    const first = await page("?limit=1").expect(200);
    expect(titles(first)).toEqual(["uno 3"]);
    expect(first.body.pagination).toEqual({ offset: 0, limit: 1, hasMore: true });
    const second = await page("?limit=1&offset=1").expect(200);
    expect(titles(second)).toEqual(["uno 2"]);
    expect(second.body.pagination.hasMore).toBe(false);
    await page("?limit=0").expect(400);
    await page("?offset=-1").expect(400);

    ingest("uno", 4);
    expect(titles(await page("").expect(200))[0]).toBe("uno 4");
    await request(srv.app).get(streamPath(body.token, episodes[2]!.id)).expect(200);
  });

  it("no publica la URL del feed, del audio o del sitio ni datos del usuario", async () => {
    const { podcast, episodes } = ingest("uno", 2);
    const shares = [
      await create({ podcastId: podcast.id }).expect(201),
      await create({ episodeId: episodes[0]!.id }).expect(201),
    ];
    const bodies = [
      await request(srv.app).get(`/api/v1/shares/${shares[0]!.body.token}`).expect(200),
      await request(srv.app).get(`/api/v1/shares/${shares[0]!.body.token}/episodes`).expect(200),
      await request(srv.app).get(`/api/v1/shares/${shares[1]!.body.token}`).expect(200),
    ].map((res) => JSON.stringify(res.body));
    for (const text of bodies) {
      for (const secret of [FEED_SECRET, AUDIO_SECRET, SITE, "Nombre Reservado", "comparte@example.com", "progress", "isFavorite"]) {
        expect(text).not.toContain(secret);
      }
    }
  });

  it("responde igual ante un token caducado, mal formado o desconocido", async () => {
    const { podcast } = ingest("uno", 1);
    const { body } = await create({ podcastId: podcast.id }).expect(201);
    expire(body.share.id);
    const expired = await request(srv.app).get(`/api/v1/shares/${body.token}`).expect(404);
    const unknown = await request(srv.app).get(`/api/v1/shares/${"a".repeat(64)}`).expect(404);
    const malformed = await request(srv.app).get("/api/v1/shares/x").expect(404);
    expect(expired.body).toEqual(unknown.body);
    expect(malformed.body).toEqual(unknown.body);
    expect(unknown.body.error).toMatchObject(NOT_FOUND);
  });

  it("no acepta el token como credencial", async () => {
    const { podcast } = ingest("uno", 1);
    const { body } = await create({ podcastId: podcast.id }).expect(201);
    await request(srv.app)
      .get(`/api/v1/podcasts/${podcast.id}`)
      .set("Authorization", `Bearer ${body.token}`)
      .expect(401);
  });
});

describe("audio compartido", () => {
  it("sirve rangos sin caché, también con HEAD y en modo redirect", async () => {
    const redirect = setupServer({ PODCAST_STREAM_MODE: "redirect" });
    try {
      const bearer = await register("redirect@example.com", redirect);
      const { episodes } = ingest("uno", 1, redirect);
      const { body } = await create({ episodeId: episodes[0]!.id }, bearer, redirect).expect(201);
      const path = streamPath(body.token, episodes[0]!.id);
      const res = await request(redirect.app).get(path).set("Range", "bytes=0-1023").expect(206);
      expect(res.headers["content-range"]).toBe("bytes 0-1023/5000");
      expect(res.headers["cache-control"]).toBe("private, no-store");
      expect(res.headers.location).toBeUndefined();
      await request(redirect.app).head(path).expect(200);
    } finally {
      redirect.db.sqlite.close();
    }
  });

  it("impide ejecutar el HTML que devuelva un origen malicioso", async () => {
    const { episodes } = ingest("uno", 1);
    const { body } = await create({ episodeId: episodes[0]!.id }).expect(201);
    fetchMock.mockResolvedValueOnce(
      new Response("<script>alert(1)</script>", { headers: { "content-type": "text/html" } }),
    );
    const res = await request(srv.app).get(streamPath(body.token, episodes[0]!.id)).expect(200);
    expect(res.headers["content-security-policy"]).toBe("sandbox");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("no sale de su alcance ni contacta con el origen", async () => {
    const one = ingest("uno", 2);
    const two = ingest("dos", 1);
    const episode = await create({ episodeId: one.episodes[0]!.id }).expect(201);
    const show = await create({ podcastId: one.podcast.id }).expect(201);
    for (const path of [
      streamPath(episode.body.token, one.episodes[1]!.id),
      streamPath(show.body.token, two.episodes[0]!.id),
    ]) {
      expect((await request(srv.app).get(path).expect(404)).body.error).toMatchObject(NOT_FOUND);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("deja de servir audio al retirar el enlace", async () => {
    const { episodes } = ingest("uno", 1);
    const { body } = await create({ episodeId: episodes[0]!.id }).expect(201);
    const path = streamPath(body.token, episodes[0]!.id);
    await request(srv.app).get(path).set("Range", "bytes=0-1023").expect(206);
    srv.ctx.podcastShares.revoke(1, body.share.id);
    expect((await request(srv.app).get(path).expect(404)).body.error).toMatchObject(NOT_FOUND);
  });

  it("no altera progreso, cola ni estadísticas", async () => {
    const { episodes } = ingest("uno", 1);
    const { body } = await create({ episodeId: episodes[0]!.id }).expect(201);
    await request(srv.app).get(streamPath(body.token, episodes[0]!.id)).expect(200);
    for (const table of [
      "podcast_progress",
      "podcast_listen_sessions",
      "user_podcast_stats_hourly",
      "podcast_queue_items",
      "history",
    ]) {
      expect(srv.db.sqlite.prepare(`SELECT count(*) AS n FROM ${table}`).get()).toEqual({ n: 0 });
    }
  });

  it("responde 503 si falla el origen y libera la plaza", async () => {
    const { episodes } = ingest("uno", 1);
    const { body } = await create({ episodeId: episodes[0]!.id }).expect(201);
    const path = streamPath(body.token, episodes[0]!.id);
    for (let i = 0; i < 11; i++) {
      fetchMock.mockRejectedValueOnce(new Error("sin conexión"));
      const res = await request(srv.app).get(path).expect(503);
      expect(res.body.error.code).toBe("STREAM_UNAVAILABLE");
    }
    await request(srv.app).get(path).expect(200);
  });

  it("limita a 10 las transmisiones simultáneas y libera las interrumpidas", async () => {
    const { episodes } = ingest("uno", 1);
    const { body } = await create({ episodeId: episodes[0]!.id }).expect(201);
    fetchMock.mockImplementation(
      async () =>
        new Response(
          new ReadableStream({ start: (controller) => controller.enqueue(new Uint8Array(16)) }),
          { headers: { "content-type": "audio/mpeg" } },
        ),
    );
    const server = createServer((req, res) => void srv.app(req, res)).listen(0);
    const open: IncomingMessage[] = [];
    try {
      const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}${streamPath(body.token, episodes[0]!.id)}`;
      const connect = () =>
        new Promise<IncomingMessage>((done, fail) => {
          httpGet(url, { agent: false }, done).on("error", fail);
        });
      for (let i = 0; i < 10; i++) open.push(await connect());
      expect(open.map((res) => res.statusCode)).toEqual(Array(10).fill(200));

      const busy = await connect();
      busy.resume();
      expect(busy.statusCode).toBe(429);
      expect(busy.headers["retry-after"]).toBe("60");
      expect(fetchMock).toHaveBeenCalledTimes(10);

      open.pop()!.destroy();
      await vi.waitFor(async () => {
        const res = await connect();
        open.push(res);
        expect(res.statusCode).toBe(200);
      });
    } finally {
      for (const res of open) res.destroy();
      server.closeAllConnections();
      await new Promise((done) => server.close(done));
    }
  });
});

describe("desactivación de los enlaces compartidos", () => {
  it.each([
    [{ PODCAST_SHARING_ENABLED: "false" }, "SHARING_DISABLED"],
    [{ PODCASTS_ENABLED: "false" }, "PODCASTS_DISABLED"],
  ])("con %o responde %s en la gestión y en lo público", async (env, code) => {
    const off = setupServer(env);
    try {
      const bearer = await register("apagado@example.com", off);
      const { podcast } = ingest("uno", 1, off);
      const shared = off.ctx.podcastShares.create(1, { podcastId: podcast.id });
      for (const res of [
        await create({ podcastId: podcast.id }, bearer, off).expect(403),
        await request(off.app).get(`/api/v1/shares/${shared.token}`).expect(403),
      ]) {
        expect(res.body.error.code).toBe(code);
      }
      // Al reactivar la función, el enlace sigue siendo válido.
      off.config.podcastsEnabled = true;
      off.config.podcastSharingEnabled = true;
      await request(off.app).get(`/api/v1/shares/${shared.token}`).expect(200);
    } finally {
      off.db.sqlite.close();
    }
  });
});

describe("HTML de /compartido/:token", () => {
  async function setupPage() {
    const dir = mkdtempSync(join(tmpdir(), "tolocha-compartido-"));
    tempDirs.push(dir);
    writeFileSync(
      join(dir, "index.html"),
      "<!doctype html><html><head><title>TolochaRadio</title></head><body></body></html>",
    );
    srv.db.sqlite.close();
    srv = setupServer({ STATIC_DIR: dir });
    token = await register("pagina@example.com");
  }

  it("añade cabeceras y vista previa a un enlace vigente", async () => {
    await setupPage();
    const { episodes } = ingest("uno", 1);
    const { body } = await create({ episodeId: episodes[0]!.id }).expect(201);
    const res = await request(srv.app).get(body.path).expect(200);
    expect(res.headers["referrer-policy"]).toBe("no-referrer");
    expect(res.headers["x-robots-tag"]).toBe("noindex, nofollow");
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.headers["content-type"]).toContain("text/html");
    expect(res.text).toContain('<meta property="og:title" content="uno 1" />');
    expect(res.text).toContain('content="Podcast uno · Descripción 1"');
    expect(res.text).toContain('property="og:image" content="https://img.example.org/portada.jpg"');
  });

  it("escapa un título malicioso", async () => {
    await setupPage();
    const { episodes } = ingest("uno", 1);
    srv.db.sqlite
      .prepare("UPDATE podcast_episodes SET title = ?")
      .run('"><script>alert(1)</script>$&');
    const { body } = await create({ episodeId: episodes[0]!.id }).expect(201);
    const res = await request(srv.app).get(body.path).expect(200);
    expect(res.text).not.toContain("<script>alert");
    expect(res.text).toContain(
      'content="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;$&amp;"',
    );
  });

  it("responde 404 genérico, con las mismas cabeceras, si no está vigente", async () => {
    await setupPage();
    const res = await request(srv.app).get("/compartido/desconocido").expect(404);
    expect(res.text).toContain("<title>TolochaRadio</title>");
    expect(res.text).not.toContain("og:title");
    expect(res.headers["referrer-policy"]).toBe("no-referrer");
    expect(res.headers["x-robots-tag"]).toBe("noindex, nofollow");
    expect(res.headers["cache-control"]).toBe("no-store");
  });
});

describe("poda de episodios con enlace compartido", () => {
  it("conserva el del enlace vigente y elimina el del caducado", () => {
    const { podcast, episodes } = ingest("uno", 2);
    const kept = episodes[0]!;
    const dropped = episodes[1]!;
    srv.ctx.podcastShares.create(1, { episodeId: kept.id });
    expire(srv.ctx.podcastShares.create(1, { episodeId: dropped.id }).share.id);

    const many = feed("nuevo", 500);
    many.episodes.forEach((episode, i) => (episode.publishedAt = 1_000_000 + i));
    srv.ctx.podcastCatalog.persistParsedFeed(podcast.feedUrl, many, { etag: null, lastModified: null });

    const ids = srv.db.sqlite
      .prepare("SELECT id FROM podcast_episodes WHERE podcast_id = ?")
      .all(podcast.id)
      .map((row) => (row as { id: number }).id);
    expect(ids).toContain(kept.id);
    expect(ids).not.toContain(dropped.id);
  });
});
