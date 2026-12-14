import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { createDb } from "../src/db/client.js";
import { applyMigrations, migrationsFolderPath } from "../src/db/migrate.js";
import { setupServer } from "./helpers.js";
import {
  favorites,
  history,
  playbackSessions,
  userStationStatsHourly,
  users,
} from "../src/db/schema.js";

describe("db schema", () => {
  it("aplica las migraciones y permite insertar usuarios", async () => {
    const server = setupServer();
    const [user] = await server.ctx.db
      .insert(users)
      .values({ email: "db@example.com", passwordHash: "x", createdAt: 1 })
      .returning();
    expect(user!.email).toBe("db@example.com");
  });

  it("inicializa el corte de estadisticas de podcasts y permite actualizarlo", async () => {
    const server = setupServer();
    const [user] = await server.ctx.db
      .insert(users)
      .values({ email: "db-reset@example.com", passwordHash: "x", createdAt: 1 })
      .returning();
    expect(user!.podcastStatsResetAt).toBe(0);

    const resetAt = Date.UTC(2026, 10, 20, 12, 0);
    await server.ctx.db
      .update(users)
      .set({ podcastStatsResetAt: resetAt })
      .where(eq(users.id, user!.id));

    const [updated] = await server.ctx.db
      .select()
      .from(users)
      .where(eq(users.id, user!.id));
    expect(updated!.podcastStatsResetAt).toBe(resetAt);
  });

  it("hace unico el par (usuario, emisora) en favoritos", async () => {
    const server = setupServer();
    const [user] = await server.ctx.db.insert(users).values({ email: "db2@example.com", passwordHash: "x", createdAt: 1 }).returning();
    await server.ctx.db.insert(favorites).values({ userId: user!.id, stationId: "abc", snapshot: "{}", createdAt: 1 });
    await expect(
      server.ctx.db.insert(favorites).values({ userId: user!.id, stationId: "abc", snapshot: "{}", createdAt: 2 }),
    ).rejects.toThrow();
    await server.ctx.db.insert(favorites).values({ userId: user!.id, stationId: "def", snapshot: "{}", createdAt: 3 });
  });

  it("hace unico el par (usuario, emisora) en historial", async () => {
    const server = setupServer();
    const [user] = await server.ctx.db.insert(users).values({ email: "db3@example.com", passwordHash: "x", createdAt: 1 }).returning();
    await server.ctx.db.insert(history).values({ userId: user!.id, stationId: "abc", snapshot: "v1", playedAt: 1 });
    await expect(
      server.ctx.db.insert(history).values({ userId: user!.id, stationId: "abc", snapshot: "v2", playedAt: 2 }),
    ).rejects.toThrow(/UNIQUE/);
    await server.ctx.db.insert(history).values({ userId: user!.id, stationId: "def", snapshot: "v1", playedAt: 3 });
  });

  it("acumula total_ms por bucket con upsert incremental", async () => {
    const server = setupServer();
    const [user] = await server.ctx.db.insert(users).values({ email: "db4@example.com", passwordHash: "x", createdAt: 1 }).returning();
    const target = [
      userStationStatsHourly.userId,
      userStationStatsHourly.stationId,
      userStationStatsHourly.bucket,
    ];

    await server.ctx.db
      .insert(userStationStatsHourly)
      .values({ userId: user!.id, stationId: "abc", bucket: "2026-10-01T10", totalMs: 1000 });
    await server.ctx.db
      .insert(userStationStatsHourly)
      .values({ userId: user!.id, stationId: "abc", bucket: "2026-10-01T10", totalMs: 500 })
      .onConflictDoUpdate({
        target,
        set: { totalMs: sql`${userStationStatsHourly.totalMs} + ${500}` },
      });
    await server.ctx.db
      .insert(userStationStatsHourly)
      .values({ userId: user!.id, stationId: "abc", bucket: "2026-10-01T11", totalMs: 250 })
      .onConflictDoUpdate({
        target,
        set: { totalMs: sql`${userStationStatsHourly.totalMs} + ${250}` },
      });

    const rows = await server.ctx.db.select().from(userStationStatsHourly);
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.bucket === "2026-10-01T10")!.totalMs).toBe(1500);
    expect(rows.find((r) => r.bucket === "2026-10-01T11")!.totalMs).toBe(250);
  });

  it("borra estadisticas y sesiones en cascada al eliminar el usuario", async () => {
    const server = setupServer();
    const [user] = await server.ctx.db.insert(users).values({ email: "db5@example.com", passwordHash: "x", createdAt: 1 }).returning();
    await server.ctx.db
      .insert(userStationStatsHourly)
      .values({ userId: user!.id, stationId: "abc", bucket: "2026-10-01T10", totalMs: 1000 });
    await server.ctx.db.insert(playbackSessions).values({
      userId: user!.id,
      stationId: "abc",
      snapshot: "{}",
      source: "direct",
      startedAt: 1,
      endedAt: 2,
      durationMs: 1000,
    });

    await server.ctx.db.delete(users).where(eq(users.id, user!.id));

    expect(await server.ctx.db.select().from(userStationStatsHourly)).toHaveLength(0);
    expect(await server.ctx.db.select().from(playbackSessions)).toHaveLength(0);
  });

  it("añade el episodio en reproducción sin perder la cola preexistente", () => {
    // Base en el esquema anterior: se aplican las migraciones hasta la 0011.
    const previous = mkdtempSync(join(tmpdir(), "tolocha-migrations-"));
    const conn = createDb(":memory:");
    try {
      cpSync(migrationsFolderPath(), previous, { recursive: true });
      const journalPath = join(previous, "meta", "_journal.json");
      const journal = JSON.parse(readFileSync(journalPath, "utf8")) as {
        entries: Array<{ idx: number }>;
      };
      journal.entries = journal.entries.filter((entry) => entry.idx <= 11);
      writeFileSync(journalPath, JSON.stringify(journal));
      applyMigrations(conn.db, previous);

      conn.sqlite.exec(`
        INSERT INTO users (id, email, password_hash, created_at) VALUES (1, 'old@example.com', 'x', 1);
        INSERT INTO podcasts (id, feed_url, title, created_at)
          VALUES (1, 'https://example.org/feed.xml', 'Feed', 1);
        INSERT INTO podcast_episodes (id, podcast_id, guid, title, audio_url, created_at)
          VALUES (7, 1, 'g7', 'Siete', 'https://example.org/7.mp3', 1);
        INSERT INTO podcast_queue_state (user_id, revision, updated_at) VALUES (1, 4, 1);
        INSERT INTO podcast_queue_items (user_id, episode_id, position, added_at) VALUES (1, 7, 0, 1);
      `);

      applyMigrations(conn.db, migrationsFolderPath());

      const state = () =>
        conn.sqlite
          .prepare("SELECT revision, current_episode_id AS current FROM podcast_queue_state")
          .get();
      expect(state()).toEqual({ revision: 4, current: null });
      expect(conn.sqlite.prepare("SELECT episode_id FROM podcast_queue_items").all()).toEqual([
        { episode_id: 7 },
      ]);

      // Borrar el episodio referenciado anula el puntero en lugar de fallar.
      conn.sqlite.exec("UPDATE podcast_queue_state SET current_episode_id = 7");
      conn.sqlite.exec("DELETE FROM podcast_episodes WHERE id = 7");
      expect(state()).toEqual({ revision: 4, current: null });
    } finally {
      conn.sqlite.close();
      rmSync(previous, { recursive: true, force: true });
    }
  });

  it("migra usuarios existentes con defaultPodcastView en inicio", () => {
    // Base en el esquema anterior a default_podcast_view (migraciones hasta 0014).
    const previous = mkdtempSync(join(tmpdir(), "tolocha-migrations-"));
    const conn = createDb(":memory:");
    try {
      cpSync(migrationsFolderPath(), previous, { recursive: true });
      const journalPath = join(previous, "meta", "_journal.json");
      const journal = JSON.parse(readFileSync(journalPath, "utf8")) as {
        entries: Array<{ idx: number }>;
      };
      journal.entries = journal.entries.filter((entry) => entry.idx <= 14);
      writeFileSync(journalPath, JSON.stringify(journal));
      applyMigrations(conn.db, previous);

      conn.sqlite.exec(`
        INSERT INTO users (id, email, password_hash, created_at)
        VALUES (1, 'old@example.com', 'x', 1);
      `);

      applyMigrations(conn.db, migrationsFolderPath());

      expect(
        conn.sqlite
          .prepare("SELECT default_section AS section, default_view AS view, default_podcast_view AS podcast FROM users")
          .get(),
      ).toEqual({ section: "radio", view: "explorar", podcast: "inicio" });
    } finally {
      conn.sqlite.close();
      rmSync(previous, { recursive: true, force: true });
    }
  });
});

describe("db schema: listas de podcast", () => {
  it("borra en cascada las listas y sus elementos al eliminar el usuario", () => {
    const { db } = setupServer();
    db.sqlite.exec(`
      INSERT INTO users (id, email, password_hash, created_at) VALUES (1, 'l@example.com', 'x', 1);
      INSERT INTO podcasts (id, feed_url, title, created_at)
        VALUES (1, 'https://example.org/feed.xml', 'Feed', 1);
      INSERT INTO podcast_episodes (id, podcast_id, guid, title, audio_url, created_at)
        VALUES (7, 1, 'g7', 'Siete', 'https://example.org/7.mp3', 1);
      INSERT INTO podcast_lists (id, user_id, name, created_at, updated_at) VALUES (1, 1, 'Viaje', 1, 1);
      INSERT INTO podcast_list_items (list_id, episode_id, position, added_at) VALUES (1, 7, 0, 1);
      DELETE FROM users WHERE id = 1;
    `);
    expect(db.sqlite.prepare("SELECT * FROM podcast_lists").all()).toEqual([]);
    expect(db.sqlite.prepare("SELECT * FROM podcast_list_items").all()).toEqual([]);
  });
});
