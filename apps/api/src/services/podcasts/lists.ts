import { and, asc, eq, max, sql } from "drizzle-orm";
import type { Config } from "../../config/env.js";
import type { DB } from "../../db/client.js";
import { podcastEpisodes, podcastListItems, podcastLists } from "../../db/schema.js";
import { badRequest, conflict, notFound } from "../../errors.js";
import { toEpisodeItem, type PodcastCatalogService, type PodcastEpisodeItem } from "./catalog.js";

const NAME_MAX = 100;
const DESCRIPTION_MAX = 500;

export interface PodcastListSummary {
  id: number;
  name: string;
  description: string | null;
  revision: number;
  episodeCount: number;
  createdAt: number;
  updatedAt: number;
  /** Solo cuando se consulta el listado con `episodeId`. */
  containsEpisode?: boolean;
}

export interface PodcastListDetail extends PodcastListSummary {
  items: PodcastEpisodeItem[];
}

type ListRow = typeof podcastLists.$inferSelect;
type Transaction = Parameters<Parameters<DB["transaction"]>[0]>[0];

function normalizeName(raw: string): string {
  const name = raw.trim().normalize("NFC");
  if (name.length < 1 || name.length > NAME_MAX) {
    throw badRequest(
      "VALIDATION_ERROR",
      `El nombre de la lista debe tener entre 1 y ${NAME_MAX} caracteres`,
    );
  }
  return name;
}

function normalizeDescription(raw: string | null | undefined): string | null {
  const description = raw?.trim() ?? "";
  if (description.length > DESCRIPTION_MAX) {
    throw badRequest(
      "VALIDATION_ERROR",
      `La descripción no puede superar los ${DESCRIPTION_MAX} caracteres`,
    );
  }
  return description || null;
}

function itemFilter(listId: number, episodeId: number) {
  return and(eq(podcastListItems.listId, listId), eq(podcastListItems.episodeId, episodeId));
}

function bumpRevision(tx: Transaction, listId: number, now: number): void {
  tx.update(podcastLists)
    .set({ revision: sql`${podcastLists.revision} + 1`, updatedAt: now })
    .where(eq(podcastLists.id, listId))
    .run();
}

export class PodcastListsService {
  constructor(
    private readonly db: DB,
    private readonly config: Config,
    private readonly catalog: PodcastCatalogService,
    private readonly now: () => number = Date.now,
  ) {}

  list(userId: number, episodeId?: number): PodcastListSummary[] {
    const rows = this.db.select().from(podcastLists).where(eq(podcastLists.userId, userId)).all();
    rows.sort((a, b) => a.name.localeCompare(b.name, "es", { sensitivity: "base" }) || a.id - b.id);

    return rows.map((row) => {
      const summary = this.toSummary(row);
      if (episodeId === undefined) return summary;
      const found = this.db
        .select({ episodeId: podcastListItems.episodeId })
        .from(podcastListItems)
        .where(itemFilter(row.id, episodeId))
        .get();
      return { ...summary, containsEpisode: Boolean(found) };
    });
  }

  get(userId: number, listId: number): PodcastListDetail {
    const row = this.requireList(userId, listId);
    const rows = this.db
      .select({ episode: podcastEpisodes })
      .from(podcastListItems)
      .innerJoin(podcastEpisodes, eq(podcastListItems.episodeId, podcastEpisodes.id))
      .where(eq(podcastListItems.listId, listId))
      .orderBy(asc(podcastListItems.position))
      .all();

    const episodeIds = rows.map((r) => r.episode.id);
    const progressMap = this.catalog.loadUserProgressMap(userId, episodeIds);
    const favoritesSet = this.catalog.loadUserFavoritesSet(userId, episodeIds);

    return {
      ...this.toSummary(row),
      items: rows.map((r) =>
        toEpisodeItem(r.episode, progressMap.get(r.episode.id) ?? null, favoritesSet.has(r.episode.id)),
      ),
    };
  }

  create(userId: number, input: { name: string; description?: string | null }): PodcastListDetail {
    const name = normalizeName(input.name);
    const description = normalizeDescription(input.description);

    const id = this.db.transaction((tx) => {
      this.ensureNameFree(userId, name);
      const count = tx
        .select({ value: sql<number>`COUNT(*)` })
        .from(podcastLists)
        .where(eq(podcastLists.userId, userId))
        .get();
      if (Number(count?.value ?? 0) >= this.config.podcastListsMax) {
        throw badRequest(
          "LISTS_LIMIT_REACHED",
          `Puedes tener un máximo de ${this.config.podcastListsMax} listas`,
        );
      }
      const now = this.now();
      return tx
        .insert(podcastLists)
        .values({ userId, name, description, createdAt: now, updatedAt: now })
        .returning({ id: podcastLists.id })
        .get().id;
    });

    return this.get(userId, id);
  }

  update(
    userId: number,
    listId: number,
    input: { name?: string; description?: string | null },
  ): PodcastListDetail {
    this.requireList(userId, listId);
    const changes: { name?: string; description?: string | null } = {};
    if (input.name !== undefined) changes.name = normalizeName(input.name);
    if (input.description !== undefined) {
      changes.description = normalizeDescription(input.description);
    }

    this.db.transaction((tx) => {
      if (changes.name !== undefined) this.ensureNameFree(userId, changes.name, listId);
      tx.update(podcastLists)
        .set({ ...changes, updatedAt: this.now() })
        .where(eq(podcastLists.id, listId))
        .run();
    });

    return this.get(userId, listId);
  }

  delete(userId: number, listId: number): { ok: true } {
    this.requireList(userId, listId);
    this.db.delete(podcastLists).where(eq(podcastLists.id, listId)).run();
    return { ok: true };
  }

  addItem(
    userId: number,
    listId: number,
    episodeId: number,
  ): { added: boolean; list: PodcastListDetail } {
    this.requireList(userId, listId);
    this.catalog.getEpisodeRow(episodeId);

    const added = this.db.transaction((tx) => {
      const existing = tx
        .select({ episodeId: podcastListItems.episodeId })
        .from(podcastListItems)
        .where(itemFilter(listId, episodeId))
        .get();
      if (existing) return false;

      const stats = tx
        .select({ count: sql<number>`COUNT(*)`, last: max(podcastListItems.position) })
        .from(podcastListItems)
        .where(eq(podcastListItems.listId, listId))
        .get();
      if (Number(stats?.count ?? 0) >= this.config.podcastListItemsMax) {
        throw badRequest(
          "LIST_ITEMS_LIMIT_REACHED",
          `Una lista permite un máximo de ${this.config.podcastListItemsMax} episodios`,
        );
      }

      const now = this.now();
      tx.insert(podcastListItems)
        .values({ listId, episodeId, position: Number(stats?.last ?? -1) + 1, addedAt: now })
        .run();
      bumpRevision(tx, listId, now);
      return true;
    });

    return { added, list: this.get(userId, listId) };
  }

  removeItem(userId: number, listId: number, episodeId: number): PodcastListDetail {
    this.requireList(userId, listId);
    this.db.transaction((tx) => {
      const removed = tx.delete(podcastListItems).where(itemFilter(listId, episodeId)).run();
      if (removed.changes > 0) bumpRevision(tx, listId, this.now());
    });
    return this.get(userId, listId);
  }

  reorder(
    userId: number,
    listId: number,
    baseRevision: number,
    episodeIds: number[],
  ): PodcastListDetail {
    const row = this.requireList(userId, listId);
    if (row.revision !== baseRevision) {
      throw conflict(
        "LIST_CONFLICT",
        "La lista se ha modificado en otra sesión; recarga para continuar",
      );
    }

    if (new Set(episodeIds).size !== episodeIds.length) {
      throw badRequest("VALIDATION_ERROR", "La lista no puede contener episodios duplicados");
    }

    const stored = new Set(this.episodeIds(userId, listId));
    if (stored.size !== episodeIds.length || episodeIds.some((id) => !stored.has(id))) {
      throw badRequest(
        "LIST_MISMATCH",
        "El orden enviado debe incluir exactamente los episodios de la lista",
      );
    }

    this.db.transaction((tx) => {
      episodeIds.forEach((episodeId, position) => {
        tx.update(podcastListItems).set({ position }).where(itemFilter(listId, episodeId)).run();
      });
      bumpRevision(tx, listId, this.now());
    });

    return this.get(userId, listId);
  }

  /// Episodios de la lista, en orden.
  episodeIds(userId: number, listId: number): number[] {
    this.requireList(userId, listId);
    return this.db
      .select({ episodeId: podcastListItems.episodeId })
      .from(podcastListItems)
      .where(eq(podcastListItems.listId, listId))
      .orderBy(asc(podcastListItems.position))
      .all()
      .map((r) => r.episodeId);
  }

  /// Una lista ajena responde igual que una inexistente.
  private requireList(userId: number, listId: number): ListRow {
    const row = this.db
      .select()
      .from(podcastLists)
      .where(and(eq(podcastLists.id, listId), eq(podcastLists.userId, userId)))
      .get();
    if (!row) throw notFound("LIST_NOT_FOUND", "La lista no existe");
    return row;
  }

  /// La comparación se hace en JavaScript: `lower()` de SQLite solo cubre ASCII.
  private ensureNameFree(userId: number, name: string, exceptListId?: number): void {
    const wanted = name.toLocaleLowerCase("es");
    const taken = this.db
      .select({ id: podcastLists.id, name: podcastLists.name })
      .from(podcastLists)
      .where(eq(podcastLists.userId, userId))
      .all()
      .some((r) => r.id !== exceptListId && r.name.toLocaleLowerCase("es") === wanted);
    if (taken) throw conflict("LIST_NAME_TAKEN", "Ya tienes una lista con ese nombre");
  }

  private toSummary(row: ListRow): PodcastListSummary {
    const count = this.db
      .select({ value: sql<number>`COUNT(*)` })
      .from(podcastListItems)
      .where(eq(podcastListItems.listId, row.id))
      .get();
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      revision: row.revision,
      episodeCount: Number(count?.value ?? 0),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
