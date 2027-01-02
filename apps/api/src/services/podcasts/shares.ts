import { and, count, desc, eq, gt, isNull, lte } from "drizzle-orm";
import type { Config } from "../../config/env.js";
import type { DB } from "../../db/client.js";
import { podcastEpisodes, podcasts, podcastShares } from "../../db/schema.js";
import { AppError, conflict, notFound } from "../../errors.js";
import { generateToken, hashToken } from "../../lib/token.js";
import type { PodcastCatalogService } from "./catalog.js";

const DAY_MS = 86_400_000;

export type PodcastShareKind = "episode" | "podcast";
export type PodcastShareTarget = { episodeId: number } | { podcastId: number };

type ShareRow = typeof podcastShares.$inferSelect;
type EpisodeRow = typeof podcastEpisodes.$inferSelect;

/** Vista del propietario. Nunca incluye el token ni su resumen. */
export interface PodcastShareView {
  id: number;
  kind: PodcastShareKind;
  podcastId: number;
  podcastTitle: string;
  episodeId: number | null;
  episodeTitle: string | null;
  createdAt: number;
  expiresAt: number;
}

/** Campos elegidos uno a uno: nada del feed, del audio original ni de usuarios. */
export interface PublicSharedPodcast {
  id: number;
  title: string;
  author: string | null;
  description: string | null;
  imageUrl: string | null;
  categories: string[];
  episodeCount: number;
}

export interface PublicSharedEpisode {
  id: number;
  title: string;
  description: string | null;
  publishedAt: number | null;
  durationSec: number | null;
  imageUrl: string | null;
  episodeNumber: number | null;
  seasonNumber: number | null;
  explicit: boolean;
}

export interface PublicShareView {
  kind: PodcastShareKind;
  expiresAt: number;
  podcast: PublicSharedPodcast;
  episode: PublicSharedEpisode | null;
}

const shareNotFound = () =>
  notFound("SHARE_NOT_FOUND", "El enlace no existe, ha caducado o se ha retirado");

function toPublicEpisode(row: EpisodeRow): PublicSharedEpisode {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    publishedAt: row.publishedAt,
    durationSec: row.durationSec,
    imageUrl: row.imageUrl,
    episodeNumber: row.episodeNumber,
    seasonNumber: row.seasonNumber,
    explicit: Boolean(row.explicit),
  };
}

export class PodcastSharesService {
  /** Transmisiones abiertas por enlace; basta memoria porque hay un solo proceso. */
  private readonly activeStreams = new Map<number, number>();

  constructor(
    private readonly db: DB,
    private readonly config: Config,
    private readonly catalog: PodcastCatalogService,
    private readonly now: () => number = Date.now,
  ) {}

  create(
    userId: number,
    target: PodcastShareTarget,
    expiresInDays: number = this.config.podcastShareDefaultDays,
  ): { share: PodcastShareView; token: string } {
    const episode = "episodeId" in target ? this.catalog.getEpisodeRow(target.episodeId) : null;
    const podcast = this.catalog.getPodcastRow(
      "episodeId" in target ? episode!.podcastId : target.podcastId,
    );
    const token = generateToken();
    const now = this.now();

    const row = this.db.transaction((tx) => {
      tx.delete(podcastShares).where(lte(podcastShares.expiresAt, now)).run();
      const active = tx
        .select({ value: count() })
        .from(podcastShares)
        .where(eq(podcastShares.userId, userId))
        .get();
      if ((active?.value ?? 0) >= this.config.podcastSharesMax) {
        throw conflict(
          "SHARE_LIMIT_REACHED",
          `Has alcanzado el límite de ${this.config.podcastSharesMax} enlaces activos`,
        );
      }
      return tx
        .insert(podcastShares)
        .values({
          userId,
          kind: episode ? "episode" : "podcast",
          podcastId: podcast.id,
          episodeId: episode?.id ?? null,
          tokenHash: hashToken(token),
          expiresAt: now + expiresInDays * DAY_MS,
          createdAt: now,
        })
        .returning()
        .get();
    });

    return { share: this.toView(row, podcast.title, episode?.title ?? null), token };
  }

  list(userId: number): PodcastShareView[] {
    return this.db
      .select({
        share: podcastShares,
        podcastTitle: podcasts.title,
        episodeTitle: podcastEpisodes.title,
      })
      .from(podcastShares)
      .innerJoin(podcasts, eq(podcasts.id, podcastShares.podcastId))
      .leftJoin(podcastEpisodes, eq(podcastEpisodes.id, podcastShares.episodeId))
      .where(and(eq(podcastShares.userId, userId), gt(podcastShares.expiresAt, this.now())))
      .orderBy(desc(podcastShares.createdAt), desc(podcastShares.id))
      .all()
      .map((row) => this.toView(row.share, row.podcastTitle, row.episodeTitle));
  }

  revoke(userId: number, shareId: number): void {
    const result = this.db
      .delete(podcastShares)
      .where(and(eq(podcastShares.id, shareId), eq(podcastShares.userId, userId)))
      .run();
    if (result.changes === 0) throw shareNotFound();
  }

  /** Enlace vigente para un token; el mismo error si es desconocido, caducado o retirado. */
  resolve(token: string): ShareRow {
    const row = this.db
      .select()
      .from(podcastShares)
      .where(
        and(eq(podcastShares.tokenHash, hashToken(token)), gt(podcastShares.expiresAt, this.now())),
      )
      .get();
    if (!row) throw shareNotFound();
    return row;
  }

  publicView(share: ShareRow): PublicShareView {
    const podcast = this.catalog.toSummary(this.catalog.getPodcastRow(share.podcastId));
    return {
      kind: share.kind as PodcastShareKind,
      expiresAt: share.expiresAt,
      podcast: {
        id: podcast.id,
        title: podcast.title,
        author: podcast.author,
        description: podcast.description,
        imageUrl: podcast.imageUrl,
        categories: podcast.categories,
        episodeCount: podcast.episodeCount,
      },
      episode:
        share.episodeId === null
          ? null
          : toPublicEpisode(this.catalog.getEpisodeRow(share.episodeId)),
    };
  }

  listEpisodes(
    share: ShareRow,
    { offset, limit }: { offset: number; limit: number },
  ): {
    items: PublicSharedEpisode[];
    pagination: { offset: number; limit: number; hasMore: boolean };
  } {
    if (share.kind !== "podcast") throw shareNotFound();
    const rows = this.db
      .select()
      .from(podcastEpisodes)
      .where(and(eq(podcastEpisodes.podcastId, share.podcastId), isNull(podcastEpisodes.removedAt)))
      .orderBy(desc(podcastEpisodes.publishedAt), desc(podcastEpisodes.id))
      .limit(limit + 1)
      .offset(offset)
      .all();
    return {
      items: rows.slice(0, limit).map(toPublicEpisode),
      pagination: { offset, limit, hasMore: rows.length > limit },
    };
  }

  /** Episodio que el enlace permite escuchar; fuera de su alcance se comporta como inexistente. */
  episodeInScope(share: ShareRow, episodeId: number): EpisodeRow {
    const scope =
      share.kind === "podcast"
        ? and(eq(podcastEpisodes.podcastId, share.podcastId), isNull(podcastEpisodes.removedAt))
        : eq(podcastEpisodes.id, share.episodeId ?? 0);
    const row = this.db
      .select()
      .from(podcastEpisodes)
      .where(and(eq(podcastEpisodes.id, episodeId), scope))
      .get();
    if (!row) throw shareNotFound();
    return row;
  }

  /** Ocupa una plaza de transmisión y devuelve cómo liberarla (idempotente). */
  acquireStream(shareId: number): () => void {
    const active = this.activeStreams.get(shareId) ?? 0;
    if (active >= this.config.podcastShareMaxStreams) {
      throw new AppError(
        429,
        "SHARE_BUSY",
        "Hay demasiadas personas escuchando este enlace. Inténtalo en unos minutos",
      );
    }
    this.activeStreams.set(shareId, active + 1);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      const remaining = (this.activeStreams.get(shareId) ?? 1) - 1;
      if (remaining > 0) this.activeStreams.set(shareId, remaining);
      else this.activeStreams.delete(shareId);
    };
  }

  private toView(
    row: ShareRow,
    podcastTitle: string,
    episodeTitle: string | null,
  ): PodcastShareView {
    return {
      id: row.id,
      kind: row.kind as PodcastShareKind,
      podcastId: row.podcastId,
      podcastTitle,
      episodeId: row.episodeId,
      episodeTitle,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
    };
  }
}
