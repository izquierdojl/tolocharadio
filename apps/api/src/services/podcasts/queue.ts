import { and, asc, eq, inArray, isNotNull, max, ne, sql } from "drizzle-orm";
import type { Config } from "../../config/env.js";
import type { DB } from "../../db/client.js";
import {
  podcastEpisodes,
  podcastProgress,
  podcastQueueItems,
  podcastQueueState,
} from "../../db/schema.js";
import { badRequest, conflict } from "../../errors.js";
import { toEpisodeItem, type PodcastCatalogService, type PodcastEpisodeItem } from "./catalog.js";

export interface PodcastQueueView {
  revision: number;
  updatedAt: number | null;
  /** Episodio en reproducción; nunca forma parte de `items`. */
  current: PodcastEpisodeItem | null;
  /** Episodios a continuación. */
  items: PodcastEpisodeItem[];
  limit: number;
}

export interface PodcastQueueCurrentView {
  revision: number;
  current: PodcastEpisodeItem | null;
}

export type QueueInsertPosition = "end" | "next";

type Transaction = Parameters<Parameters<DB["transaction"]>[0]>[0];

function bumpRevision(
  tx: Transaction,
  userId: number,
  now: number,
  changes: { currentEpisodeId?: number | null } = {},
): void {
  tx.update(podcastQueueState)
    .set({ ...changes, revision: sql`${podcastQueueState.revision} + 1`, updatedAt: now })
    .where(eq(podcastQueueState.userId, userId))
    .run();
}

function queueItemFilter(userId: number, episodeId: number) {
  return and(eq(podcastQueueItems.userId, userId), eq(podcastQueueItems.episodeId, episodeId));
}

/// Retira un episodio terminado tanto de «en reproducción» como de «a continuación».
/// Se ejecuta dentro de la transacción que registra el progreso.
export function removeCompletedEpisode(
  tx: Transaction,
  userId: number,
  episodeId: number,
  now: number,
): void {
  const removed = tx.delete(podcastQueueItems).where(queueItemFilter(userId, episodeId)).run();
  const state = tx
    .select({ currentEpisodeId: podcastQueueState.currentEpisodeId })
    .from(podcastQueueState)
    .where(eq(podcastQueueState.userId, userId))
    .get();
  const wasCurrent = state?.currentEpisodeId === episodeId;
  if (!wasCurrent && removed.changes === 0) return;
  bumpRevision(tx, userId, now, wasCurrent ? { currentEpisodeId: null } : {});
}

export class PodcastQueueService {
  constructor(
    private readonly db: DB,
    private readonly config: Config,
    private readonly catalog: PodcastCatalogService,
    private readonly now: () => number = Date.now,
  ) {}

  private ensureState(userId: number): typeof podcastQueueState.$inferSelect {
    const existing = this.db
      .select()
      .from(podcastQueueState)
      .where(eq(podcastQueueState.userId, userId))
      .get();
    if (existing) return existing;

    const created = this.db
      .insert(podcastQueueState)
      .values({ userId, revision: 0, updatedAt: this.now() })
      .onConflictDoNothing()
      .returning()
      .get();
    if (created) return created;

    return this.db
      .select()
      .from(podcastQueueState)
      .where(eq(podcastQueueState.userId, userId))
      .get()!;
  }

  get(userId: number): PodcastQueueView {
    const state = this.ensureState(userId);
    const rows = this.db
      .select({ episode: podcastEpisodes, position: podcastQueueItems.position })
      .from(podcastQueueItems)
      .innerJoin(podcastEpisodes, eq(podcastQueueItems.episodeId, podcastEpisodes.id))
      .where(eq(podcastQueueItems.userId, userId))
      .orderBy(asc(podcastQueueItems.position))
      .all();

    const episodeIds = rows.map((r) => r.episode.id);
    const progressMap = this.catalog.loadUserProgressMap(userId, episodeIds);
    const favoritesSet = this.catalog.loadUserFavoritesSet(userId, episodeIds);

    return {
      revision: state.revision,
      updatedAt: state.updatedAt,
      limit: this.config.podcastQueueMax,
      current: this.loadEpisode(userId, state.currentEpisodeId),
      items: rows.map((r) =>
        toEpisodeItem(r.episode, progressMap.get(r.episode.id) ?? null, favoritesSet.has(r.episode.id)),
      ),
    };
  }

  getCurrent(userId: number): PodcastQueueCurrentView {
    const state = this.ensureState(userId);
    return {
      revision: state.revision,
      current: this.loadEpisode(userId, state.currentEpisodeId),
    };
  }

  /// Convierte un episodio en «en reproducción». El anterior, si no está
  /// terminado, vuelve a «a continuación».
  setCurrent(
    userId: number,
    episodeId: number,
    previous: QueueInsertPosition = "next",
  ): PodcastQueueView {
    this.catalog.getEpisodeRow(episodeId);

    this.db.transaction((tx) => {
      const state = this.ensureState(userId);
      if (state.currentEpisodeId === episodeId) return;

      // Primero se saca el nuevo, de modo que libere hueco para el anterior.
      tx.delete(podcastQueueItems).where(queueItemFilter(userId, episodeId)).run();
      if (state.currentEpisodeId !== null) {
        this.requeue(tx, userId, state.currentEpisodeId, previous);
      }
      bumpRevision(tx, userId, this.now(), { currentEpisodeId: episodeId });
    });

    return this.get(userId);
  }

  /// Deja de reproducir `episodeId` si sigue siendo el actual; en otro caso no
  /// hace nada, para que un dispositivo atrasado no libere el de otro.
  releaseCurrent(userId: number, episodeId: number): PodcastQueueView {
    this.db.transaction((tx) => {
      const state = this.ensureState(userId);
      if (state.currentEpisodeId !== episodeId) return;

      this.requeue(tx, userId, episodeId, "next");
      bumpRevision(tx, userId, this.now(), { currentEpisodeId: null });
    });

    return this.get(userId);
  }

  /// Pone una selección delante de la cola: el primer episodio pasa a «en
  /// reproducción» y detrás quedan el resto, el que sonaba (si no está
  /// terminado) y la cola anterior. Los terminados de `episodeIds` se saltan,
  /// salvo que lo estén todos. Si no cabe, no se cambia nada.
  insertAtFront(userId: number, episodeIds: number[]): PodcastQueueView {
    this.db.transaction((tx) => {
      const state = this.ensureState(userId);
      const previous = state.currentEpisodeId;
      const completed = new Set(
        tx
          .select({ episodeId: podcastProgress.episodeId })
          .from(podcastProgress)
          .where(
            and(
              eq(podcastProgress.userId, userId),
              inArray(
                podcastProgress.episodeId,
                previous === null ? episodeIds : [...episodeIds, previous],
              ),
              isNotNull(podcastProgress.completedAt),
            ),
          )
          .all()
          .map((r) => r.episodeId),
      );

      const pending = episodeIds.filter((id) => !completed.has(id));
      const [head, ...rest] = pending.length > 0 ? pending : episodeIds;
      if (head === undefined) return;
      const selected = new Set([head, ...rest]);

      const requeued =
        previous !== null && !selected.has(previous) && !completed.has(previous) ? [previous] : [];
      const queued = tx
        .select()
        .from(podcastQueueItems)
        .where(eq(podcastQueueItems.userId, userId))
        .orderBy(asc(podcastQueueItems.position))
        .all();
      const next = [
        ...rest,
        ...requeued,
        ...queued.map((r) => r.episodeId).filter((id) => !selected.has(id) && id !== previous),
      ];
      if (next.length > this.config.podcastQueueMax) {
        throw badRequest(
          "QUEUE_LIMIT_REACHED",
          `La cola de reproducción permite un máximo de ${this.config.podcastQueueMax} episodios`,
        );
      }

      const now = this.now();
      const addedAt = new Map(queued.map((r) => [r.episodeId, r.addedAt]));
      tx.delete(podcastQueueItems).where(eq(podcastQueueItems.userId, userId)).run();
      next.forEach((episodeId, position) => {
        tx.insert(podcastQueueItems)
          .values({ userId, episodeId, position, addedAt: addedAt.get(episodeId) ?? now })
          .run();
      });
      bumpRevision(tx, userId, now, { currentEpisodeId: head });
    });

    return this.get(userId);
  }

  private loadEpisode(userId: number, episodeId: number | null): PodcastEpisodeItem | null {
    if (episodeId === null) return null;
    const episode = this.db
      .select()
      .from(podcastEpisodes)
      .where(eq(podcastEpisodes.id, episodeId))
      .get();
    if (!episode) return null;
    const progress = this.catalog.loadUserProgressMap(userId, [episodeId]).get(episodeId);
    const isFavorite = this.catalog.loadUserFavoritesSet(userId, [episodeId]).has(episodeId);
    return toEpisodeItem(episode, progress ?? null, isFavorite);
  }

  /// Devuelve a la cola un episodio sin terminar, si todavía cabe.
  private requeue(
    tx: Transaction,
    userId: number,
    episodeId: number,
    position: QueueInsertPosition,
  ): void {
    const progress = tx
      .select({ completedAt: podcastProgress.completedAt })
      .from(podcastProgress)
      .where(and(eq(podcastProgress.userId, userId), eq(podcastProgress.episodeId, episodeId)))
      .get();
    if (progress && progress.completedAt !== null) return;

    tx.delete(podcastQueueItems).where(queueItemFilter(userId, episodeId)).run();
    const row = tx
      .select({
        count: sql<number>`COUNT(*)`,
        last: max(podcastQueueItems.position),
      })
      .from(podcastQueueItems)
      .where(eq(podcastQueueItems.userId, userId))
      .get();
    if (Number(row?.count ?? 0) >= this.config.podcastQueueMax) return;

    if (position === "next") {
      tx.update(podcastQueueItems)
        .set({ position: sql`${podcastQueueItems.position} + 1` })
        .where(eq(podcastQueueItems.userId, userId))
        .run();
    }
    tx.insert(podcastQueueItems)
      .values({
        userId,
        episodeId,
        position: position === "next" ? 0 : Number(row?.last ?? -1) + 1,
        addedAt: this.now(),
      })
      .run();
  }

  summary(userId: number): {
    revision: number;
    count: number;
    limit: number;
    next: PodcastEpisodeItem | null;
  } {
    const view = this.get(userId);
    return {
      revision: view.revision,
      count: view.items.length,
      limit: view.limit,
      next: view.items[0] ?? null,
    };
  }

  countForUser(userId: number): number {
    const row = this.db
      .select({ value: sql<number>`COUNT(*)` })
      .from(podcastQueueItems)
      .where(eq(podcastQueueItems.userId, userId))
      .get();
    return Number(row?.value ?? 0);
  }

  add(
    userId: number,
    episodeId: number,
    position: QueueInsertPosition = "end",
  ): PodcastQueueView {
    this.catalog.getEpisodeRow(episodeId);

    return this.db.transaction((tx) => {
      const state = this.ensureState(userId);
      if (state.currentEpisodeId === episodeId) return this.get(userId);

      const existing = tx
        .select({ position: podcastQueueItems.position })
        .from(podcastQueueItems)
        .where(
          and(
            eq(podcastQueueItems.userId, userId),
            eq(podcastQueueItems.episodeId, episodeId),
          ),
        )
        .get();
      if (existing) {
        const now = this.now();
        let moved = false;

        if (position === "next" && existing.position !== 0) {
          tx.update(podcastQueueItems)
            .set({ position: sql`${podcastQueueItems.position} + 1` })
            .where(eq(podcastQueueItems.userId, userId))
            .run();
          tx.update(podcastQueueItems)
            .set({ position: 0 })
            .where(
              and(
                eq(podcastQueueItems.userId, userId),
                eq(podcastQueueItems.episodeId, episodeId),
              ),
            )
            .run();
          moved = true;
        } else if (position === "end") {
          const maxRow = tx
            .select({ value: max(podcastQueueItems.position) })
            .from(podcastQueueItems)
            .where(eq(podcastQueueItems.userId, userId))
            .get();
          const lastPosition = Number(maxRow?.value ?? -1);
          if (existing.position !== lastPosition) {
            tx.update(podcastQueueItems)
              .set({ position: lastPosition + 1 })
              .where(
                and(
                  eq(podcastQueueItems.userId, userId),
                  eq(podcastQueueItems.episodeId, episodeId),
                ),
              )
              .run();
            moved = true;
          }
        }

        if (moved) {
          tx.update(podcastQueueState)
            .set({ revision: sql`${podcastQueueState.revision} + 1`, updatedAt: now })
            .where(eq(podcastQueueState.userId, state.userId))
            .run();
        }

        return this.get(userId);
      }

      const countRow = tx
        .select({ value: sql<number>`COUNT(*)` })
        .from(podcastQueueItems)
        .where(eq(podcastQueueItems.userId, userId))
        .get();
      if (Number(countRow?.value ?? 0) >= this.config.podcastQueueMax) {
        throw badRequest(
          "QUEUE_LIMIT_REACHED",
          `La cola de reproducción permite un máximo de ${this.config.podcastQueueMax} episodios`,
        );
      }

      const now = this.now();

      if (position === "next") {
        tx.update(podcastQueueItems)
          .set({ position: sql`${podcastQueueItems.position} + 1` })
          .where(eq(podcastQueueItems.userId, userId))
          .run();
        tx.insert(podcastQueueItems)
          .values({ userId, episodeId, position: 0, addedAt: now })
          .run();
      } else {
        const maxRow = tx
          .select({ value: max(podcastQueueItems.position) })
          .from(podcastQueueItems)
          .where(eq(podcastQueueItems.userId, userId))
          .get();
        const nextPosition = Number(maxRow?.value ?? -1) + 1;
        tx.insert(podcastQueueItems)
          .values({ userId, episodeId, position: nextPosition, addedAt: now })
          .run();
      }

      tx.update(podcastQueueState)
        .set({ revision: sql`${podcastQueueState.revision} + 1`, updatedAt: now })
        .where(eq(podcastQueueState.userId, state.userId))
        .run();

      return this.get(userId);
    });
  }

  clear(userId: number, keepEpisodeId?: number): PodcastQueueView {
    const state = this.ensureState(userId);
    const now = this.now();

    this.db.transaction((tx) => {
      const kept =
        keepEpisodeId === undefined
          ? undefined
          : tx
              .select({ episodeId: podcastQueueItems.episodeId })
              .from(podcastQueueItems)
              .where(
                and(
                  eq(podcastQueueItems.userId, userId),
                  eq(podcastQueueItems.episodeId, keepEpisodeId),
                ),
              )
              .get();

      if (!kept || keepEpisodeId === undefined) {
        tx.delete(podcastQueueItems)
          .where(eq(podcastQueueItems.userId, userId))
          .run();
      } else {
        tx.delete(podcastQueueItems)
          .where(
            and(
              eq(podcastQueueItems.userId, userId),
              ne(podcastQueueItems.episodeId, keepEpisodeId),
            ),
          )
          .run();
        tx.update(podcastQueueItems)
          .set({ position: 0 })
          .where(
            and(
              eq(podcastQueueItems.userId, userId),
              eq(podcastQueueItems.episodeId, keepEpisodeId),
            ),
          )
          .run();
      }

      tx.update(podcastQueueState)
        .set({ revision: sql`${podcastQueueState.revision} + 1`, updatedAt: now })
        .where(eq(podcastQueueState.userId, state.userId))
        .run();
    });

    return this.get(userId);
  }

  remove(userId: number, episodeId: number): PodcastQueueView {
    const state = this.ensureState(userId);
    const now = this.now();
    this.db.transaction((tx) => {
      tx.delete(podcastQueueItems)
        .where(
          and(
            eq(podcastQueueItems.userId, userId),
            eq(podcastQueueItems.episodeId, episodeId),
          ),
        )
        .run();
      bumpRevision(
        tx,
        state.userId,
        now,
        state.currentEpisodeId === episodeId ? { currentEpisodeId: null } : {},
      );
    });
    return this.get(userId);
  }

  reorder(userId: number, baseRevision: number, episodeIds: number[]): PodcastQueueView {
    const state = this.ensureState(userId);
    if (state.revision !== baseRevision) {
      throw conflict(
        "QUEUE_CONFLICT",
        "La cola se ha modificado en otra sesion; recarga para continuar",
      );
    }

    const unique = new Set(episodeIds);
    if (unique.size !== episodeIds.length) {
      throw badRequest("VALIDATION_ERROR", "La cola no puede contener episodios duplicados");
    }

    const current = this.db
      .select({ episodeId: podcastQueueItems.episodeId })
      .from(podcastQueueItems)
      .where(eq(podcastQueueItems.userId, userId))
      .all()
      .map((r) => r.episodeId);

    if (current.length !== episodeIds.length) {
      throw badRequest(
        "QUEUE_MISMATCH",
        "El orden enviado debe incluir exactamente los episodios de la cola",
      );
    }
    const currentSet = new Set(current);
    for (const id of episodeIds) {
      if (!currentSet.has(id)) {
        throw badRequest(
          "QUEUE_MISMATCH",
          "El orden enviado debe incluir exactamente los episodios de la cola",
        );
      }
    }

    const now = this.now();
    this.db.transaction((tx) => {
      episodeIds.forEach((episodeId, index) => {
        tx.update(podcastQueueItems)
          .set({ position: index })
          .where(
            and(
              eq(podcastQueueItems.userId, userId),
              eq(podcastQueueItems.episodeId, episodeId),
            ),
          )
          .run();
      });
      tx.update(podcastQueueState)
        .set({ revision: sql`${podcastQueueState.revision} + 1`, updatedAt: now })
        .where(eq(podcastQueueState.userId, state.userId))
        .run();
    });

    return this.get(userId);
  }
}
