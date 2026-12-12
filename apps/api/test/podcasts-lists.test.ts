import { afterEach, describe, expect, it, vi } from "vitest";
import { request, setupServer, type TestServer } from "./helpers.js";

const open: TestServer[] = [];

afterEach(() => {
  vi.unstubAllGlobals();
  for (const srv of open.splice(0)) srv.db.sqlite.close();
});

const BASE = "/api/v1/podcasts/lists";

function feedXml(count: number): string {
  const items = Array.from(
    { length: count },
    (_, i) => `<item>
      <title>Episodio ${i + 1}</title>
      <guid>ep-list-${i + 1}</guid>
      <pubDate>${new Date(Date.UTC(2026, 9, 1) + i * 3_600_000).toUTCString()}</pubDate>
      <enclosure url="https://audio.example.org/${i + 1}.mp3" type="audio/mpeg" />
    </item>`,
  ).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Listas</title>${items}</channel></rss>`;
}

async function setup(episodeCount = 6) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(feedXml(episodeCount), { status: 200 })),
  );
  const srv = setupServer({ PODCASTS_ENABLED: "true" });
  open.push(srv);

  const register = async (email: string) => {
    const res = await request(srv.app)
      .post("/api/v1/auth/register")
      .send({ email, password: "Password123!", name: "Listas" })
      .expect(201);
    return { token: res.body.accessToken as string, id: res.body.user.id as number };
  };
  const user = await register("listas@example.com");

  const api = (method: "get" | "post" | "put" | "patch" | "delete", url: string, token = user.token) =>
    request(srv.app)[method](url).set("Authorization", `Bearer ${token}`);

  await api("post", "/api/v1/podcasts/resolve")
    .send({ feedUrl: "https://audio.example.org/feed.xml" })
    .expect(200);
  const rows = srv.db.sqlite
    .prepare("SELECT id FROM podcast_episodes ORDER BY published_at")
    .all() as Array<{ id: number }>;
  const episodes = rows.map((r) => r.id);

  const createList = async (name: string, episodeIds: number[] = []) => {
    const res = await api("post", BASE).send({ name }).expect(201);
    const listId = res.body.list.id as number;
    for (const episodeId of episodeIds) {
      await api("post", `${BASE}/${listId}/items`).send({ episodeId }).expect(201);
    }
    return listId;
  };

  const complete = (episodeId: number) =>
    srv.db.sqlite
      .prepare(
        "INSERT INTO podcast_progress (user_id, episode_id, position_sec, completed_at, updated_at) VALUES (?, ?, 0, 1, 1)",
      )
      .run(user.id, episodeId);

  const queueIds = async () => {
    const res = await api("get", "/api/v1/podcasts/queue").expect(200);
    return {
      current: (res.body.queue.current?.id ?? null) as number | null,
      items: (res.body.queue.items as Array<{ id: number }>).map((e) => e.id),
      revision: res.body.queue.revision as number,
    };
  };

  return { srv, api, user, register, episodes, createList, complete, queueIds };
}

const ids = (items: Array<{ id: number }>) => items.map((e) => e.id);

describe("gestión de listas", () => {
  it("crea, edita, ordena por nombre y borra", async () => {
    const { api, createList, episodes, queueIds } = await setup();

    const created = await api("post", BASE)
      .send({ name: "  Viaje  ", description: "Para el coche" })
      .expect(201);
    expect(created.body.list).toMatchObject({
      name: "Viaje",
      description: "Para el coche",
      revision: 0,
      episodeCount: 0,
      items: [],
    });
    const viaje = created.body.list.id as number;
    await createList("Ábaco");
    await createList("beta");

    const listed = await api("get", BASE).expect(200);
    expect(listed.body.lists.map((l: { name: string }) => l.name)).toEqual(["Ábaco", "beta", "Viaje"]);
    expect(listed.body.lists[0]).not.toHaveProperty("containsEpisode");

    const patched = await api("patch", `${BASE}/${viaje}`)
      .send({ name: "VIAJE", description: null })
      .expect(200);
    expect(patched.body.list).toMatchObject({ name: "VIAJE", description: null, revision: 0 });

    await api("post", `${BASE}/${viaje}/items`).send({ episodeId: episodes[0] }).expect(201);
    await api("post", "/api/v1/podcasts/queue").send({ episodeId: episodes[0] }).expect(201);
    await api("delete", `${BASE}/${viaje}`).expect(200, { ok: true });
    await api("get", `${BASE}/${viaje}`).expect(404);
    expect((await queueIds()).items).toEqual([episodes[0]]);
  });

  it("rechaza nombres repetidos, aunque cambien las mayúsculas", async () => {
    const { api, createList } = await setup();
    await createList("Canción");
    const other = await createList("Otra");

    const dup = await api("post", BASE).send({ name: "CANCIÓN" }).expect(409);
    expect(dup.body.error.code).toBe("LIST_NAME_TAKEN");
    await api("patch", `${BASE}/${other}`).send({ name: "canción" }).expect(409);
    const kept = await api("get", `${BASE}/${other}`).expect(200);
    expect(kept.body.list.name).toBe("Otra");
  });

  it("valida el nombre y la descripción", async () => {
    const { api } = await setup();
    for (const body of [{ name: "   " }, { name: "x".repeat(101) }, { name: "a", description: "y".repeat(501) }]) {
      const res = await api("post", BASE).send(body).expect(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    }
  });

  it("limita el número de listas", async () => {
    const { api, createList } = await setup();
    for (let i = 0; i < 50; i += 1) await createList(`Lista ${i}`);
    const res = await api("post", BASE).send({ name: "Una más" }).expect(400);
    expect(res.body.error.code).toBe("LISTS_LIMIT_REACHED");
  });

  it("oculta las listas ajenas y exige autenticación", async () => {
    const { srv, api, register, createList, episodes } = await setup();
    const listId = await createList("Privada", [episodes[0]!]);
    const other = await register("otro@example.com");

    const attempts = [
      api("get", `${BASE}/${listId}`, other.token),
      api("patch", `${BASE}/${listId}`, other.token).send({ name: "Mía" }),
      api("delete", `${BASE}/${listId}`, other.token),
      api("post", `${BASE}/${listId}/items`, other.token).send({ episodeId: episodes[1] }),
      api("delete", `${BASE}/${listId}/items/${episodes[0]}`, other.token),
      api("put", `${BASE}/${listId}/order`, other.token).send({ baseRevision: 1, episodeIds: [episodes[0]] }),
      api("post", `${BASE}/${listId}/play`, other.token),
    ];
    for (const attempt of attempts) {
      const res = await attempt.expect(404);
      expect(res.body.error.code).toBe("LIST_NOT_FOUND");
    }
    expect((await api("get", BASE, other.token).expect(200)).body.lists).toEqual([]);
    await request(srv.app).get(BASE).expect(401);
  });

  it("queda deshabilitado junto con los podcasts", async () => {
    const srv = setupServer({ PODCASTS_ENABLED: "false" });
    open.push(srv);
    const res = await request(srv.app).get(BASE).expect(403);
    expect(res.body.error.code).toBe("PODCASTS_DISABLED");
  });
});

describe("episodios de una lista", () => {
  it("añade y quita de forma idempotente", async () => {
    const { api, createList, episodes } = await setup();
    const [a, b] = episodes as [number, number];
    const listId = await createList("Viaje", [a, b]);

    const again = await api("post", `${BASE}/${listId}/items`).send({ episodeId: a }).expect(200);
    expect(ids(again.body.list.items)).toEqual([a, b]);
    expect(again.body.list.revision).toBe(2);

    const removed = await api("delete", `${BASE}/${listId}/items/${a}`).expect(200);
    expect(ids(removed.body.list.items)).toEqual([b]);
    expect(removed.body.list.revision).toBe(3);
    const twice = await api("delete", `${BASE}/${listId}/items/${a}`).expect(200);
    expect(twice.body.list.revision).toBe(3);
  });

  it("devuelve progreso y favorito, y conserva terminados y no suscritos", async () => {
    const { api, createList, complete, episodes } = await setup();
    const [a] = episodes as [number];
    const listId = await createList("Viaje", [a]);
    complete(a);
    await api("post", "/api/v1/podcasts/favorites").send({ episodeId: a }).expect(201);

    const res = await api("get", `${BASE}/${listId}`).expect(200);
    expect(res.body.list.items[0]).toMatchObject({ id: a, isFavorite: true });
    expect(res.body.list.items[0].progress.completed).toBe(true);
    expect(res.body.list.episodeCount).toBe(1);
  });

  it("rechaza un episodio inexistente y una lista llena", async () => {
    const { api, createList, episodes } = await setup(201);
    const listId = await createList("Llena");
    await api("post", `${BASE}/${listId}/items`).send({ episodeId: 999_999 }).expect(404);
    for (const episodeId of episodes.slice(0, 200)) {
      await api("post", `${BASE}/${listId}/items`).send({ episodeId }).expect(201);
    }
    const res = await api("post", `${BASE}/${listId}/items`)
      .send({ episodeId: episodes[200] })
      .expect(400);
    expect(res.body.error.code).toBe("LIST_ITEMS_LIMIT_REACHED");
  });

  it("indica en qué listas está un episodio", async () => {
    const { api, createList, episodes } = await setup();
    await createList("A", [episodes[0]!]);
    await createList("B");
    const res = await api("get", `${BASE}?episodeId=${episodes[0]}`).expect(200);
    expect(res.body.lists.map((l: { containsEpisode: boolean }) => l.containsEpisode)).toEqual([
      true,
      false,
    ]);
    await api("get", `${BASE}?episodeId=no`).expect(400);
  });

  it("reordena con revisión vigente y rechaza las obsoletas o incompletas", async () => {
    const { api, createList, episodes } = await setup();
    const [a, b, c] = episodes as [number, number, number];
    const listId = await createList("Viaje", [a, b, c]);
    const order = (baseRevision: number, episodeIds: number[]) =>
      api("put", `${BASE}/${listId}/order`).send({ baseRevision, episodeIds });

    const ok = await order(3, [c, a, b]).expect(200);
    expect(ids(ok.body.list.items)).toEqual([c, a, b]);
    expect(ok.body.list.revision).toBe(4);

    const stale = await order(3, [a, b, c]).expect(409);
    expect(stale.body.error.code).toBe("LIST_CONFLICT");
    await order(4, [a, b]).expect(400);
    await order(4, [a, a, b]).expect(400);
    await order(4, [a, b, episodes[3]!]).expect(400);
    const kept = await api("get", `${BASE}/${listId}`).expect(200);
    expect(ids(kept.body.list.items)).toEqual([c, a, b]);
  });
});

describe("reproducir una lista", () => {
  it("la inserta delante de la cola sin modificar la lista", async () => {
    const { api, createList, episodes, queueIds } = await setup();
    const [l1, l2, x, a, b, c] = episodes as [number, number, number, number, number, number];
    for (const episodeId of [a, b, c]) {
      await api("post", "/api/v1/podcasts/queue").send({ episodeId }).expect(201);
    }
    await api("put", "/api/v1/podcasts/queue/current").send({ episodeId: x }).expect(200);
    const listId = await createList("Viaje", [l1, l2, b]);
    const before = await queueIds();

    const res = await api("post", `${BASE}/${listId}/play`).expect(200);
    expect(res.body.queue.current.id).toBe(l1);
    expect(ids(res.body.queue.items)).toEqual([l2, b, x, a, c]);
    expect(res.body.queue.revision).toBe(before.revision + 1);
    expect((await queueIds()).items).toEqual([l2, b, x, a, c]);

    const list = await api("get", `${BASE}/${listId}`).expect(200);
    expect(ids(list.body.list.items)).toEqual([l1, l2, b]);
  });

  it("no duplica el episodio que sonaba si está en la lista", async () => {
    const { api, createList, episodes, queueIds } = await setup();
    const [a, b, c] = episodes as [number, number, number];
    await api("post", "/api/v1/podcasts/queue").send({ episodeId: c }).expect(201);
    await api("put", "/api/v1/podcasts/queue/current").send({ episodeId: b }).expect(200);
    const listId = await createList("Viaje", [a, b]);

    await api("post", `${BASE}/${listId}/play`).expect(200);
    expect(await queueIds()).toMatchObject({ current: a, items: [b, c] });
  });

  it("salta los terminados y descarta el actual terminado", async () => {
    const { api, createList, complete, episodes, queueIds } = await setup();
    const [a, b, c, x] = episodes as [number, number, number, number];
    await api("put", "/api/v1/podcasts/queue/current").send({ episodeId: x }).expect(200);
    const listId = await createList("Viaje", [a, b, c]);
    complete(a);
    complete(x);

    await api("post", `${BASE}/${listId}/play`).expect(200);
    expect(await queueIds()).toMatchObject({ current: b, items: [c] });
  });

  it("encola la lista entera si todos están terminados", async () => {
    const { api, createList, complete, episodes, queueIds } = await setup();
    const [a, b] = episodes as [number, number];
    const listId = await createList("Viaje", [a, b]);
    complete(a);
    complete(b);

    await api("post", `${BASE}/${listId}/play`).expect(200);
    expect(await queueIds()).toMatchObject({ current: a, items: [b] });
  });

  it("rechaza una lista vacía sin tocar la cola", async () => {
    const { api, createList, queueIds } = await setup();
    const listId = await createList("Vacía");
    const before = await queueIds();
    const res = await api("post", `${BASE}/${listId}/play`).expect(400);
    expect(res.body.error.code).toBe("LIST_EMPTY");
    expect(await queueIds()).toEqual(before);
  });

  it("no cambia la cola si la lista no cabe", async () => {
    const { srv, api, createList, episodes, queueIds } = await setup();
    const [a, b, c, d] = episodes as [number, number, number, number];
    srv.config.podcastQueueMax = 2;
    await api("post", "/api/v1/podcasts/queue").send({ episodeId: c }).expect(201);
    await api("post", "/api/v1/podcasts/queue").send({ episodeId: d }).expect(201);
    const listId = await createList("Viaje", [a, b]);
    const before = await queueIds();

    const res = await api("post", `${BASE}/${listId}/play`).expect(400);
    expect(res.body.error.code).toBe("QUEUE_LIMIT_REACHED");
    expect(await queueIds()).toEqual(before);
  });
});

describe("listas inteligentes", () => {
  const podcastIdOf = (srv: TestServer) =>
    (srv.db.sqlite.prepare("SELECT id FROM podcasts").get() as { id: number }).id;

  type Setup = Awaited<ReturnType<typeof setup>>;
  const createSmart = (api: Setup["api"], name: string, rules: Record<string, unknown>) =>
    api("post", BASE).send({ name, kind: "smart", rules });

  it("crea una lista inteligente y la evalúa con podcastIds explícitos sin suscripción", async () => {
    const { srv, api, episodes } = await setup();
    const podcastId = podcastIdOf(srv);
    const res = await createSmart(api, "Novedades", { version: 1, podcastIds: [podcastId] }).expect(201);
    expect(res.body.list).toMatchObject({ kind: "smart", revision: 0 });
    expect(res.body.list.rules).toMatchObject({ version: 1, subscribedOnly: true, limit: 200 });
    // sort por defecto: recientes primero
    expect(ids(res.body.list.items)).toEqual([...episodes].reverse());
    expect(res.body.list.episodeCount).toBe(episodes.length);
  });

  it("por defecto solo incluye suscripciones", async () => {
    const { srv, api } = await setup();
    const preview = await api("post", `${BASE}/preview`)
      .send({ rules: { version: 1, subscribedOnly: true } })
      .expect(200);
    expect(preview.body.totalCount).toBe(0);

    await api("post", "/api/v1/podcasts/subscriptions").send({ podcastId: podcastIdOf(srv) }).expect(201);
    const after = await api("post", `${BASE}/preview`)
      .send({ rules: { version: 1, subscribedOnly: true } })
      .expect(200);
    expect(after.body.totalCount).toBe(6);
  });

  it("rechaza reglas en manuales, inválidas o con podcast inexistente", async () => {
    const { api } = await setup();
    const manual = await api("post", BASE).send({ name: "M", rules: { version: 1 } }).expect(400);
    expect(manual.body.error.code).toBe("VALIDATION_ERROR");

    const invalid: Array<Record<string, unknown>> = [
      { version: 2 },
      { version: 1, campo: 1 },
      { version: 1, limit: 0 },
      { version: 1, limit: 201 },
      { version: 1, minDurationSec: 10, maxDurationSec: 5 },
      { version: 1, podcastIds: [999_999] },
      { version: 1, publishedWithinDays: 0 },
      { version: 1, status: "raro" },
    ];
    for (const rules of invalid) {
      const res = await createSmart(api, "X", rules).expect(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    }
    expect((await api("get", BASE).expect(200)).body.lists).toEqual([]);
  });

  it("filtra por ventana, categoría, texto, estado, favorito y duración", async () => {
    const { srv, api, complete, episodes } = await setup();
    const [a, b, c] = episodes as [number, number, number];
    const now = Date.now();
    srv.db.sqlite.prepare("UPDATE podcast_episodes SET published_at=? WHERE id=?").run(now - 3 * 86_400_000, a);
    srv.db.sqlite.prepare("UPDATE podcast_episodes SET published_at=? WHERE id=?").run(now - 10 * 86_400_000, b);
    srv.db.sqlite.prepare("UPDATE podcasts SET categories=? ").run(JSON.stringify(["Historia"]));
    srv.db.sqlite.prepare("UPDATE podcast_episodes SET duration_sec=1800 WHERE id=?").run(c);
    complete(a);
    await api("post", "/api/v1/podcasts/favorites").send({ episodeId: a }).expect(201);

    const windowed = await api("post", `${BASE}/preview`)
      .send({ rules: { version: 1, subscribedOnly: false, publishedWithinDays: 7 } })
      .expect(200);
    expect(ids(windowed.body.items)).toEqual([a]);

    const byCategory = await api("post", `${BASE}/preview`)
      .send({ rules: { version: 1, subscribedOnly: false, categories: ["historía"] } })
      .expect(200);
    expect(byCategory.body.totalCount).toBe(6);

    const byCategoryMiss = await api("post", `${BASE}/preview`)
      .send({ rules: { version: 1, subscribedOnly: false, categories: ["Deportes"] } })
      .expect(200);
    expect(byCategoryMiss.body.totalCount).toBe(0);

    const byText = await api("post", `${BASE}/preview`)
      .send({ rules: { version: 1, subscribedOnly: false, q: "episodio 3" } })
      .expect(200);
    expect(ids(byText.body.items)).toEqual([c]);

    const combined = await api("post", `${BASE}/preview`)
      .send({
        rules: {
          version: 1,
          subscribedOnly: false,
          status: "completed",
          favoritesOnly: true,
          minDurationSec: 100,
        },
      })
      .expect(200);
    // a está completado y es favorito, pero su duración es nula: la cota lo excluye
    expect(combined.body.totalCount).toBe(0);
    srv.db.sqlite.prepare("UPDATE podcast_episodes SET duration_sec=1800 WHERE id=?").run(a);
    const combined2 = await api("post", `${BASE}/preview`)
      .send({
        rules: {
          version: 1,
          subscribedOnly: false,
          status: "completed",
          favoritesOnly: true,
          minDurationSec: 100,
        },
      })
      .expect(200);
    expect(ids(combined2.body.items)).toEqual([a]);
  });

  it("acota por limit, ordena y calcula containsEpisode sobre el resultado visible", async () => {
    const { srv, api, episodes } = await setup();
    const podcastId = podcastIdOf(srv);
    const created = await createSmart(api, "Top", {
      version: 1,
      podcastIds: [podcastId],
      sort: "oldest",
      limit: 2,
    }).expect(201);
    expect(ids(created.body.list.items)).toEqual(episodes.slice(0, 2));
    expect(created.body.list.episodeCount).toBe(2);

    const belongs = await api("get", `${BASE}?episodeId=${episodes[0]}`).expect(200);
    const outside = await api("get", `${BASE}?episodeId=${episodes[5]}`).expect(200);
    expect(belongs.body.lists[0].containsEpisode).toBe(true);
    expect(outside.body.lists[0].containsEpisode).toBe(false);
    expect(belongs.body.lists[0]).toMatchObject({ kind: "smart" });
  });

  it("es de solo lectura y editar reglas sube la revisión solo si cambian", async () => {
    const { srv, api, episodes } = await setup();
    const podcastId = podcastIdOf(srv);
    const created = await createSmart(api, "Smart", {
      version: 1,
      podcastIds: [podcastId],
      q: "episodio 1",
    }).expect(201);
    const listId = created.body.list.id as number;

    for (const attempt of [
      api("post", `${BASE}/${listId}/items`).send({ episodeId: episodes[1] }),
      api("delete", `${BASE}/${listId}/items/${episodes[0]}`),
      api("put", `${BASE}/${listId}/order`).send({ baseRevision: 0, episodeIds: [episodes[0]!] }),
    ]) {
      const res = await attempt.expect(400);
      expect(res.body.error.code).toBe("LIST_SMART_READONLY");
    }

    const sameRules = await api("patch", `${BASE}/${listId}`)
      .send({ rules: { version: 1, podcastIds: [podcastId], q: "episodio 1" } })
      .expect(200);
    expect(sameRules.body.list.revision).toBe(0);

    const changed = await api("patch", `${BASE}/${listId}`)
      .send({ rules: { version: 1, podcastIds: [podcastId], q: "episodio 2" } })
      .expect(200);
    expect(changed.body.list.revision).toBe(1);
    expect(ids(changed.body.list.items)).toEqual([episodes[1]]);

    const badRules = await api("patch", `${BASE}/${listId}`)
      .send({ rules: { version: 9 } })
      .expect(400);
    expect(badRules.body.error.code).toBe("VALIDATION_ERROR");
    const kept = await api("get", `${BASE}/${listId}`).expect(200);
    expect(kept.body.list.revision).toBe(1);

    const kindChange = await api("patch", `${BASE}/${listId}`).send({ kind: "manual" }).expect(400);
    expect(kindChange.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("previsualiza sin guardar y reproduce la lista evaluada", async () => {
    const { srv, api, episodes, queueIds } = await setup();
    const podcastId = podcastIdOf(srv);
    const rules = { version: 1, podcastIds: [podcastId], sort: "oldest", limit: 3 };
    const preview = await api("post", `${BASE}/preview`).send({ rules }).expect(200);
    expect(preview.body).toMatchObject({ totalCount: 6, limit: 3 });
    expect(ids(preview.body.items)).toEqual(episodes.slice(0, 3));
    expect((await api("get", BASE).expect(200)).body.lists).toEqual([]);

    const created = await createSmart(api, "Para oír", rules).expect(201);
    const listId = created.body.list.id as number;
    await api("post", `${BASE}/${listId}/play`).expect(200);
    expect(await queueIds()).toMatchObject({
      current: episodes[0],
      items: episodes.slice(1, 3),
    });
    const after = await api("get", `${BASE}/${listId}`).expect(200);
    expect(ids(after.body.list.items)).toEqual(episodes.slice(0, 3));
    expect(after.body.list.revision).toBe(0);
  });

  it("responde LIST_EMPTY al reproducir una inteligente sin resultados", async () => {
    const { srv, api } = await setup();
    const created = await createSmart(api, "Vacía smart", {
      version: 1,
      podcastIds: [podcastIdOf(srv)],
      q: "noexiste",
    }).expect(201);
    const res = await api("post", `${BASE}/${created.body.list.id}/play`).expect(400);
    expect(res.body.error.code).toBe("LIST_EMPTY");
  });
});
