import { and, asc, eq, inArray, isNull, max, sql } from "drizzle-orm";
import type { Config } from "../../config/env.js";
import type { DB } from "../../db/client.js";
import {
  podcastEpisodes,
  podcastListItems,
  podcastLists,
  podcastSubscriptions,
  podcasts,
} from "../../db/schema.js";
import { badRequest, conflict, notFound } from "../../errors.js";
import {
  toEpisodeItem,
  type EpisodeFilter,
  type PodcastCatalogService,
  type PodcastEpisodeItem,
} from "./catalog.js";
import { normalizeSearchText, textMatches } from "./textMatch.js";

const NAME_MAX = 100;
const DESCRIPTION_MAX = 500;
const RULES_Q_MAX = 200;
const RULES_CATEGORY_MAX = 80;
const RULES_PODCAST_IDS_MAX = 200;
const RULES_WINDOW_DAYS_MAX = 365;
const DAY_MS = 86_400_000;

export type PodcastListKind = "manual" | "smart";
export type SmartListSort = "recent" | "oldest" | "title" | "duration_desc" | "duration_asc";

export interface SmartListRules {
  version: 1;
  subscribedOnly: boolean;
  podcastIds: number[];
  categories: string[];
  q: string | null;
  publishedWithinDays: number | null;
  status: EpisodeFilter;
  favoritesOnly: boolean;
  minDurationSec: number | null;
  maxDurationSec: number | null;
  seasonNumber: number | null;
  sort: SmartListSort;
  limit: number;
}

export interface PodcastListPreview {
  totalCount: number;
  limit: number;
  items: PodcastEpisodeItem[];
}

export interface PodcastListSummary {
  id: number;
  name: string;
  description: string | null;
  kind: PodcastListKind;
  /** Solo en listas inteligentes; nulo en las manuales. */
  rules: SmartListRules | null;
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
type EpisodeRow = typeof podcastEpisodes.$inferSelect;
type PodcastRow = typeof podcasts.$inferSelect;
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

function invalidRules(message: string): Error {
  return badRequest("VALIDATION_ERROR", `Reglas no válidas: ${message}`);
}

export function defaultSmartListRules(limit = 200): SmartListRules {
  return {
    version: 1,
    subscribedOnly: true,
    podcastIds: [],
    categories: [],
    q: null,
    publishedWithinDays: null,
    status: "all",
    favoritesOnly: false,
    minDurationSec: null,
    maxDurationSec: null,
    seasonNumber: null,
    sort: "recent",
    limit,
  };
}

function intField(
  raw: Record<string, unknown>,
  key: string,
  opts: { min: number; max: number; nullable?: boolean },
): number | null {
  const value = raw[key];
  if (value === undefined || (opts.nullable === true && value === null)) return null;
  if (typeof value !== "number" || !Number.isInteger(value) || value < opts.min || value > opts.max) {
    throw invalidRules(`«${key}» debe ser un entero entre ${opts.min} y ${opts.max}`);
  }
  return value;
}

/// Valida y normaliza reglas ajenas (API). Estricto: sin campos desconocidos.
export function normalizeSmartListRules(raw: unknown, maxLimit = 200): SmartListRules {
  if (raw === undefined) return defaultSmartListRules(maxLimit);
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw invalidRules("deben ser un objeto");
  }
  const input = raw as Record<string, unknown>;
  const allowed = new Set([
    "version",
    "subscribedOnly",
    "podcastIds",
    "categories",
    "q",
    "publishedWithinDays",
    "status",
    "favoritesOnly",
    "minDurationSec",
    "maxDurationSec",
    "seasonNumber",
    "sort",
    "limit",
  ]);
  for (const key of Object.keys(input)) {
    if (!allowed.has(key)) throw invalidRules(`campo desconocido «${key}»`);
  }
  if (input.version !== 1) throw invalidRules("«version» debe ser 1");

  const rules = defaultSmartListRules(maxLimit);

  if (input.subscribedOnly !== undefined) {
    if (typeof input.subscribedOnly !== "boolean") throw invalidRules("«subscribedOnly» debe ser booleano");
    rules.subscribedOnly = input.subscribedOnly;
  }
  if (input.favoritesOnly !== undefined) {
    if (typeof input.favoritesOnly !== "boolean") throw invalidRules("«favoritesOnly» debe ser booleano");
    rules.favoritesOnly = input.favoritesOnly;
  }

  if (input.podcastIds !== undefined) {
    if (!Array.isArray(input.podcastIds) || input.podcastIds.length > RULES_PODCAST_IDS_MAX) {
      throw invalidRules(`«podcastIds» debe ser una lista de como máximo ${RULES_PODCAST_IDS_MAX} ids`);
    }
    const seen = new Set<number>();
    for (const id of input.podcastIds) {
      if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) {
        throw invalidRules("«podcastIds» solo admite enteros positivos");
      }
      if (!seen.has(id)) {
        seen.add(id);
        rules.podcastIds.push(id);
      }
    }
  }

  if (input.categories !== undefined) {
    if (!Array.isArray(input.categories) || input.categories.length > 20) {
      throw invalidRules("«categories» debe ser una lista de como máximo 20 categorías");
    }
    const seen = new Set<string>();
    for (const category of input.categories) {
      if (typeof category !== "string") throw invalidRules("«categories» solo admite textos");
      const clean = category.trim().normalize("NFC");
      if (clean.length < 1 || clean.length > RULES_CATEGORY_MAX) {
        throw invalidRules(`cada categoría debe tener entre 1 y ${RULES_CATEGORY_MAX} caracteres`);
      }
      const key = normalizeSearchText(clean);
      if (!seen.has(key)) {
        seen.add(key);
        rules.categories.push(clean);
      }
    }
  }

  if (input.q !== undefined && input.q !== null) {
    if (typeof input.q !== "string" || input.q.trim().length > RULES_Q_MAX) {
      throw invalidRules(`«q» debe ser un texto de como máximo ${RULES_Q_MAX} caracteres`);
    }
    rules.q = input.q.trim() || null;
  }

  rules.publishedWithinDays = intField(input, "publishedWithinDays", {
    min: 1,
    max: RULES_WINDOW_DAYS_MAX,
    nullable: true,
  });
  rules.minDurationSec = intField(input, "minDurationSec", {
    min: 0,
    max: Number.MAX_SAFE_INTEGER,
    nullable: true,
  });
  rules.maxDurationSec = intField(input, "maxDurationSec", {
    min: 0,
    max: Number.MAX_SAFE_INTEGER,
    nullable: true,
  });
  if (
    rules.minDurationSec !== null &&
    rules.maxDurationSec !== null &&
    rules.minDurationSec > rules.maxDurationSec
  ) {
    throw invalidRules("«minDurationSec» no puede ser mayor que «maxDurationSec»");
  }
  rules.seasonNumber = intField(input, "seasonNumber", { min: 1, max: 10_000, nullable: true });

  if (input.status !== undefined) {
    if (!["all", "unplayed", "in_progress", "completed"].includes(input.status as string)) {
      throw invalidRules("«status» debe ser all, unplayed, in_progress o completed");
    }
    rules.status = input.status as EpisodeFilter;
  }
  if (input.sort !== undefined) {
    if (!["recent", "oldest", "title", "duration_desc", "duration_asc"].includes(input.sort as string)) {
      throw invalidRules("«sort» no es un orden válido");
    }
    rules.sort = input.sort as SmartListSort;
  }

  const limit = intField(input, "limit", { min: 1, max: maxLimit });
  if (limit !== null) rules.limit = limit;

  return rules;
}

function parseCategoriesJson(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function compareNullableNumbers(
  a: number | null,
  b: number | null,
  direction: "asc" | "desc",
): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return direction === "asc" ? a - b : b - a;
}

function sortEpisodes(rows: EpisodeRow[], sort: SmartListSort): EpisodeRow[] {
  const sorted = [...rows];
  switch (sort) {
    case "oldest":
      sorted.sort(
        (a, b) =>
          compareNullableNumbers(a.publishedAt, b.publishedAt, "asc") || a.id - b.id,
      );
      break;
    case "title":
      sorted.sort(
        (a, b) =>
          a.title.localeCompare(b.title, "es", { sensitivity: "base" }) || a.id - b.id,
      );
      break;
    case "duration_desc":
      sorted.sort(
        (a, b) =>
          compareNullableNumbers(a.durationSec, b.durationSec, "desc") || b.id - a.id,
      );
      break;
    case "duration_asc":
      sorted.sort(
        (a, b) =>
          compareNullableNumbers(a.durationSec, b.durationSec, "asc") || a.id - b.id,
      );
      break;
    default:
      sorted.sort(
        (a, b) =>
          compareNullableNumbers(a.publishedAt, b.publishedAt, "desc") || b.id - a.id,
      );
      break;
  }
  return sorted;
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

function listKind(row: ListRow): PodcastListKind {
  return row.kind === "smart" ? "smart" : "manual";
}

interface SmartEvaluation {
  totalCount: number;
  episodes: EpisodeRow[];
  items: PodcastEpisodeItem[];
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
      const summary = this.toSummary(row, userId);
      if (episodeId === undefined) return summary;
      const containsEpisode =
        listKind(row) === "smart"
          ? this.evaluateSmart(userId, this.storedRules(row), false).episodes.some(
              (episode) => episode.id === episodeId,
            )
          : Boolean(
              this.db
                .select({ episodeId: podcastListItems.episodeId })
                .from(podcastListItems)
                .where(itemFilter(row.id, episodeId))
                .get(),
            );
      return { ...summary, containsEpisode };
    });
  }

  get(userId: number, listId: number): PodcastListDetail {
    const row = this.requireList(userId, listId);
    if (listKind(row) === "smart") {
      const evaluation = this.evaluateSmart(userId, this.storedRules(row), true);
      return {
        ...this.toSummary(row, userId, evaluation.items.length),
        items: evaluation.items,
      };
    }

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
      ...this.toSummary(row, userId),
      items: rows.map((r) =>
        toEpisodeItem(r.episode, progressMap.get(r.episode.id) ?? null, favoritesSet.has(r.episode.id)),
      ),
    };
  }

  create(
    userId: number,
    input: { name: string; description?: string | null; kind?: PodcastListKind; rules?: unknown },
  ): PodcastListDetail {
    const name = normalizeName(input.name);
    const description = normalizeDescription(input.description);
    const kind = input.kind ?? "manual";
    let rules: SmartListRules | null = null;
    if (kind === "smart") {
      rules = this.normalizeAndValidateRules(input.rules);
    } else if (input.rules !== undefined) {
      throw badRequest("VALIDATION_ERROR", "Las reglas solo pueden usarse en listas inteligentes");
    }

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
        .values({
          userId,
          name,
          description,
          kind,
          rules: rules ? JSON.stringify(rules) : null,
          createdAt: now,
          updatedAt: now,
        })
        .returning({ id: podcastLists.id })
        .get().id;
    });

    return this.get(userId, id);
  }

  update(
    userId: number,
    listId: number,
    input: {
      name?: string;
      description?: string | null;
      kind?: PodcastListKind;
      rules?: unknown;
    },
  ): PodcastListDetail {
    const row = this.requireList(userId, listId);
    const kind = listKind(row);
    if (input.kind !== undefined && input.kind !== kind) {
      throw badRequest("VALIDATION_ERROR", "El tipo de una lista no se puede cambiar");
    }
    const changes: { name?: string; description?: string | null; rules?: string } = {};
    if (input.name !== undefined) changes.name = normalizeName(input.name);
    if (input.description !== undefined) {
      changes.description = normalizeDescription(input.description);
    }

    let rulesChanged = false;
    if (input.rules !== undefined) {
      if (kind !== "smart") {
        throw badRequest("VALIDATION_ERROR", "Las reglas solo pueden usarse en listas inteligentes");
      }
      const rules = this.normalizeAndValidateRules(input.rules);
      if (JSON.stringify(rules) !== JSON.stringify(this.storedRules(row))) {
        changes.rules = JSON.stringify(rules);
        rulesChanged = true;
      }
    }

    this.db.transaction((tx) => {
      if (changes.name !== undefined) this.ensureNameFree(userId, changes.name, listId);
      tx.update(podcastLists)
        .set({
          ...changes,
          ...(rulesChanged ? { revision: sql`${podcastLists.revision} + 1` } : {}),
          updatedAt: this.now(),
        })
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
    const row = this.requireList(userId, listId);
    this.requireManual(row);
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
    const row = this.requireList(userId, listId);
    this.requireManual(row);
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
    this.requireManual(row);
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

  /// Episodios de la lista, en orden. En las inteligentes: el resultado evaluado.
  episodeIds(userId: number, listId: number): number[] {
    const row = this.requireList(userId, listId);
    if (listKind(row) === "smart") {
      return this.evaluateSmart(userId, this.storedRules(row), false).episodes.map((e) => e.id);
    }
    return this.db
      .select({ episodeId: podcastListItems.episodeId })
      .from(podcastListItems)
      .where(eq(podcastListItems.listId, listId))
      .orderBy(asc(podcastListItems.position))
      .all()
      .map((r) => r.episodeId);
  }

  /// Vista previa sin guardar: total antes del límite e ítems visibles.
  preview(userId: number, rawRules: unknown): PodcastListPreview {
    const rules = this.normalizeAndValidateRules(rawRules);
    const evaluation = this.evaluateSmart(userId, rules, true);
    return { totalCount: evaluation.totalCount, limit: rules.limit, items: evaluation.items };
  }

  private normalizeAndValidateRules(raw: unknown): SmartListRules {
    const rules = normalizeSmartListRules(raw, this.config.podcastListItemsMax);
    this.ensurePodcastsExist(rules.podcastIds);
    return rules;
  }

  private ensurePodcastsExist(podcastIds: number[]): void {
    if (podcastIds.length === 0) return;
    const found = this.db
      .select({ id: podcasts.id })
      .from(podcasts)
      .where(inArray(podcasts.id, podcastIds))
      .all();
    if (found.length !== podcastIds.length) {
      throw invalidRules("«podcastIds» incluye un podcast que no existe");
    }
  }

  private requireManual(row: ListRow): void {
    if (listKind(row) === "smart") {
      throw badRequest(
        "LIST_SMART_READONLY",
        "Una lista inteligente se modifica cambiando sus reglas, no sus episodios",
      );
    }
  }

  /// Reglas guardadas de una lista inteligente; ante datos corruptos, las de defecto.
  private storedRules(row: ListRow): SmartListRules {
    if (listKind(row) !== "smart") return defaultSmartListRules(this.config.podcastListItemsMax);
    if (!row.rules) return defaultSmartListRules(this.config.podcastListItemsMax);
    try {
      return normalizeSmartListRules(JSON.parse(row.rules), this.config.podcastListItemsMax);
    } catch {
      return defaultSmartListRules(this.config.podcastListItemsMax);
    }
  }

  private evaluateSmart(userId: number, rules: SmartListRules, buildItems: boolean): SmartEvaluation {
    const candidates = this.smartCandidates(userId, rules);
    const now = this.now();
    const wantedCategories = rules.categories.map(normalizeSearchText);

    const basic = candidates.filter(({ episode, podcast }) => {
      if (rules.podcastIds.length > 0 && !rules.podcastIds.includes(episode.podcastId)) return false;
      if (
        rules.publishedWithinDays !== null &&
        (episode.publishedAt === null ||
          episode.publishedAt < now - rules.publishedWithinDays * DAY_MS)
      ) {
        return false;
      }
      if (rules.q !== null && !textMatches(rules.q, episode.title)) return false;
      if (wantedCategories.length > 0) {
        const own = parseCategoriesJson(podcast.categories).map(normalizeSearchText);
        if (!wantedCategories.some((wanted) => own.includes(wanted))) return false;
      }
      if (rules.minDurationSec !== null && (episode.durationSec === null || episode.durationSec < rules.minDurationSec)) {
        return false;
      }
      if (rules.maxDurationSec !== null && (episode.durationSec === null || episode.durationSec > rules.maxDurationSec)) {
        return false;
      }
      if (rules.seasonNumber !== null && episode.seasonNumber !== rules.seasonNumber) return false;
      return true;
    });

    const candidateIds = basic.map(({ episode }) => episode.id);
    const progressMap = this.catalog.loadUserProgressMap(userId, candidateIds);
    const favoritesSet = this.catalog.loadUserFavoritesSet(userId, candidateIds);

    const matched = basic.filter(({ episode }) => {
      if (rules.favoritesOnly && !favoritesSet.has(episode.id)) return false;
      const progress = progressMap.get(episode.id);
      switch (rules.status) {
        case "completed":
          return Boolean(progress?.completed);
        case "in_progress":
          return Boolean(progress && !progress.completed && progress.positionSec > 0);
        case "unplayed":
          return !progress || (!progress.completed && progress.positionSec === 0);
        default:
          return true;
      }
    });

    const sorted = sortEpisodes(
      matched.map(({ episode }) => episode),
      rules.sort,
    );
    const visible = sorted.slice(0, rules.limit);
    const items = buildItems
      ? visible.map((episode) =>
          toEpisodeItem(episode, progressMap.get(episode.id) ?? null, favoritesSet.has(episode.id)),
        )
      : [];

    return { totalCount: matched.length, episodes: visible, items };
  }

  private smartCandidates(
    userId: number,
    rules: SmartListRules,
  ): Array<{ episode: EpisodeRow; podcast: PodcastRow }> {
    if (rules.podcastIds.length > 0) {
      return this.db
        .select({ episode: podcastEpisodes, podcast: podcasts })
        .from(podcastEpisodes)
        .innerJoin(podcasts, eq(podcastEpisodes.podcastId, podcasts.id))
        .where(and(inArray(podcastEpisodes.podcastId, rules.podcastIds), isNull(podcastEpisodes.removedAt)))
        .all();
    }
    if (rules.subscribedOnly) {
      return this.db
        .select({ episode: podcastEpisodes, podcast: podcasts })
        .from(podcastEpisodes)
        .innerJoin(
          podcastSubscriptions,
          and(
            eq(podcastEpisodes.podcastId, podcastSubscriptions.podcastId),
            eq(podcastSubscriptions.userId, userId),
          ),
        )
        .innerJoin(podcasts, eq(podcastEpisodes.podcastId, podcasts.id))
        .where(isNull(podcastEpisodes.removedAt))
        .all();
    }
    return this.db
      .select({ episode: podcastEpisodes, podcast: podcasts })
      .from(podcastEpisodes)
      .innerJoin(podcasts, eq(podcastEpisodes.podcastId, podcasts.id))
      .where(isNull(podcastEpisodes.removedAt))
      .all();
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

  private toSummary(
    row: ListRow,
    userId: number,
    episodeCountOverride?: number,
  ): PodcastListSummary {
    let episodeCount = episodeCountOverride;
    if (episodeCount === undefined) {
      if (listKind(row) === "smart") {
        episodeCount = this.evaluateSmart(userId, this.storedRules(row), false).episodes.length;
      } else {
        const count = this.db
          .select({ value: sql<number>`COUNT(*)` })
          .from(podcastListItems)
          .where(eq(podcastListItems.listId, row.id))
          .get();
        episodeCount = Number(count?.value ?? 0);
      }
    }
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      kind: listKind(row),
      rules: listKind(row) === "smart" ? this.storedRules(row) : null,
      revision: row.revision,
      episodeCount,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
