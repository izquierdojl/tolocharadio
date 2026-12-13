import { AlertTriangle, Check, History as HistoryIcon } from "lucide-react";
import { usePodcastStatsRecent } from "../../hooks/usePodcastStats.js";
import { formatDurationMs, type PodcastStatsRecent } from "../../lib/stats.js";
import { formatAbsoluteDate, timeAgo } from "../../lib/time.js";
import { EmptyState } from "../EmptyState.js";
import { RowSkeleton } from "../Skeleton.js";
import { btnRetry, progressBar, progressTrack } from "../uiClasses.js";
import { PodcastCover } from "./PodcastCover.js";

export function RecentEpisodesList({ items }: { items: PodcastStatsRecent[] }) {
  const maxMs = Math.max(1, ...items.map((item) => item.listenedMs));

  return (
    <ul className="flex flex-col gap-2">
      {items.map((item, index) => (
        <li
          key={`${item.episodeId}-${item.startedAt}-${index}`}
          className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3"
        >
          <PodcastCover src={item.imageUrl} name={item.podcastTitle} className="size-10 shrink-0 rounded-lg border border-line" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-sm font-medium text-foreground" title={item.episodeTitle}>{item.episodeTitle}</span>
              <span className="shrink-0 text-xs tabular-nums text-muted">{formatDurationMs(item.listenedMs)}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs text-faint" title={item.podcastTitle}>{item.podcastTitle}</span>
              <span title={formatAbsoluteDate(item.startedAt)} className="shrink-0 text-xs text-faint">
                {timeAgo(item.startedAt)}
              </span>
            </div>
            {item.durationSec && item.durationSec > 0 ? (
              <div
                className={progressTrack}
                role="progressbar"
                aria-valuenow={Math.min(
                  100,
                  Math.round((item.listenedMs / (item.durationSec * 1000)) * 100),
                )}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${item.episodeTitle}: ${formatDurationMs(item.listenedMs)}`}
              >
                <div
                  className={progressBar}
                  style={{
                    width: `${Math.min(100, (item.listenedMs / (item.durationSec * 1000)) * 100)}%`,
                  }}
                />
              </div>
            ) : (
              <div className={progressTrack} aria-hidden="true">
                <div
                  className={progressBar}
                  style={{ width: `${Math.max(4, (item.listenedMs / maxMs) * 100)}%` }}
                />
              </div>
            )}
          </div>
          {item.completed ? (
            <span className="inline-flex shrink-0 items-center gap-1 text-xs text-success-text">
              <Check className="size-4" />
              Completado
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function RecentEpisodes() {
  const { data, isLoading, isError, refetch } = usePodcastStatsRecent(20);
  const items = data?.items ?? [];

  return (
    <section
      aria-label="Episodios recientes"
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-5"
    >
      <div className="flex flex-col gap-1">
        <h2 className="font-semibold text-foreground">Escuchas recientes</h2>
        <p className="text-sm text-muted">Tus últimas sesiones de podcast con su duración.</p>
      </div>

      {isLoading ? (
        <div role="status">
          <span className="sr-only">Cargando…</span>
          <div className="flex flex-col gap-2" aria-hidden="true">
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
          </div>
        </div>
      ) : isError ? (
        <EmptyState
          variant="error"
          compact
          icon={<AlertTriangle className="size-6" />}
          title="No se pudieron cargar las escuchas recientes"
          description="Inténtalo de nuevo en unos segundos."
          action={
            <button type="button" onClick={() => void refetch()} className={btnRetry}>
              Reintentar
            </button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<HistoryIcon className="size-7" />}
          title="Sin escuchas recientes"
          description="Cuando escuches episodios, aquí verás tus últimas sesiones."
        />
      ) : (
        <RecentEpisodesList items={items} />
      )}
    </section>
  );
}
