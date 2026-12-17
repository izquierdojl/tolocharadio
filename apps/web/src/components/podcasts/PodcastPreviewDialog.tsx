import { useId, useRef, useState, type RefObject } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { AlertTriangle, Check, Loader2, Pause, Play, RotateCcw, Rss, X } from "lucide-react";
import { toast } from "sonner";
import { resolvePodcastFeed, subscribePodcast } from "../../lib/api.js";
import type { PodcastEpisode, PodcastEpisodePage, PodcastSummary } from "../../lib/types.js";
import { formatEpisodeDate, formatEpisodeDuration } from "../../lib/podcastFormat.js";
import { useDialogFocusTrap } from "../../hooks/useDialogFocusTrap.js";
import { EmptyState } from "../EmptyState.js";
import { RowSkeleton } from "../Skeleton.js";
import { badge, btnPrimary, btnRetry, btnSecondary, progressBar, progressTrack } from "../uiClasses.js";
import { PodcastCover } from "./PodcastCover.js";
import { useEpisodePlayback } from "./useEpisodePlayback.js";

const PREVIEW_EPISODE_LIMIT = 10;

export interface PodcastPreviewData {
  podcast: PodcastSummary;
  episodes: PodcastEpisode[];
}

export interface PreviewEpisodeRowViewProps {
  episode: PodcastEpisode;
  playTitle: string;
  isPlaying: boolean;
  isFailed: boolean;
  onPlay: () => void;
}

/** Fila compacta de episodio en la previsualización: solo reproducir/pausar/reintentar. */
export function PreviewEpisodeRowView({
  episode,
  playTitle,
  isPlaying,
  isFailed,
  onPlay,
}: PreviewEpisodeRowViewProps): React.JSX.Element {
  const published = formatEpisodeDate(episode.publishedAt);
  const duration = formatEpisodeDuration(episode.durationSec ?? episode.progress?.durationSec);
  const progress = episode.progress;
  const totalDuration = progress?.durationSec ?? episode.durationSec ?? 0;
  const progressPct =
    progress && !progress.completed && progress.positionSec > 0 && totalDuration > 0
      ? Math.min(100, Math.round((progress.positionSec / totalDuration) * 100))
      : null;

  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-foreground" title={episode.title}>
          {episode.title}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs tabular-nums text-faint">
          {published ? <span>{published}</span> : null}
          {duration ? <span>{duration}</span> : null}
          {progress?.completed ? <span className="text-success-text">Completado</span> : null}
        </p>
        {progressPct !== null ? (
          <div className={`mt-1.5 ${progressTrack}`}>
            <div className={progressBar} style={{ width: `${progressPct}%` }} />
          </div>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onPlay}
        title={playTitle}
        aria-label={playTitle}
        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-pine-700 px-3 py-2 text-xs font-medium text-pine-100 transition hover:bg-pine-600"
      >
        {isFailed ? (
          <RotateCcw className="size-3.5" />
        ) : isPlaying ? (
          <Pause className="size-3.5" />
        ) : (
          <Play className="size-3.5" />
        )}
        {playTitle}
      </button>
    </div>
  );
}

function PreviewEpisodeRow({
  episode,
  podcast,
}: {
  episode: PodcastEpisode;
  podcast: PodcastSummary;
}): React.JSX.Element {
  const playback = useEpisodePlayback(episode, podcast);
  return (
    <PreviewEpisodeRowView
      episode={episode}
      playTitle={playback.playTitle}
      isPlaying={playback.isPlaying}
      isFailed={playback.isFailed}
      onPlay={playback.handlePlay}
    />
  );
}

export interface PodcastPreviewDialogViewProps {
  loading?: boolean;
  error?: string | null;
  data?: PodcastPreviewData | null;
  isSubscribed?: boolean;
  subscribePending?: boolean;
  onClose: () => void;
  onRetry?: () => void;
  onSubscribe?: () => void;
  panelRef?: RefObject<HTMLDivElement | null>;
}

export function PodcastPreviewDialogView({
  loading = false,
  error = null,
  data = null,
  isSubscribed = false,
  subscribePending = false,
  onClose,
  onRetry,
  onSubscribe,
  panelRef,
}: PodcastPreviewDialogViewProps): React.JSX.Element {
  const titleId = useId();
  const episodes = data?.episodes.slice(0, PREVIEW_EPISODE_LIMIT) ?? [];
  const showingData = !loading && !error && data !== null;

  return (
    <div
      className="fade-enter fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
    >
      <div
        ref={panelRef}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-line bg-surface-raised shadow-lg sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <h2 id={titleId} className="min-w-0 truncate text-sm font-semibold text-foreground">
            Previsualización
          </h2>
          <button
            type="button"
            data-dialog-close
            onClick={onClose}
            aria-label="Cerrar previsualización"
            title="Cerrar"
            className="flex size-11 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-surface-soft hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5">
          {loading ? (
            <div role="status">
              <span className="sr-only">Cargando podcast…</span>
              <div className="grid gap-2" aria-hidden="true">
                <RowSkeleton />
                <RowSkeleton />
                <RowSkeleton />
              </div>
            </div>
          ) : error ? (
            <EmptyState
              compact
              variant="error"
              icon={<AlertTriangle className="size-6" />}
              title="No se pudo cargar el podcast"
              description={error}
              action={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {onRetry ? (
                    <button type="button" onClick={onRetry} className={btnRetry}>
                      Reintentar
                    </button>
                  ) : null}
                  <button type="button" onClick={onClose} className={btnSecondary}>
                    Cerrar
                  </button>
                </div>
              }
            />
          ) : showingData && data ? (
            <div className="flex flex-col gap-5">
              <header className="flex flex-col gap-4 sm:flex-row">
                <div className="size-24 shrink-0 overflow-hidden rounded-xl bg-surface-soft">
                  <PodcastCover
                    src={data.podcast.imageUrl}
                    name={data.podcast.title}
                    alt=""
                    className="size-full"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <h3 className="break-words text-xl font-bold leading-tight text-foreground">
                    {data.podcast.title}
                  </h3>
                  {data.podcast.author ? (
                    <p className="text-sm text-muted">{data.podcast.author}</p>
                  ) : null}
                  {data.podcast.description ? (
                    <p className="line-clamp-3 text-sm text-soft">{data.podcast.description}</p>
                  ) : null}
                  {data.podcast.categories.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {data.podcast.categories.slice(0, 4).map((category) => (
                        <span key={category} className={badge}>
                          {category}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </header>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSubscribe?.()}
                  disabled={isSubscribed || subscribePending}
                  className={isSubscribed ? btnSecondary : btnPrimary}
                >
                  {subscribePending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : isSubscribed ? (
                    <Check className="size-4" />
                  ) : (
                    <Rss className="size-4" />
                  )}
                  {isSubscribed ? "Suscrito" : subscribePending ? "Suscribiendo…" : "Suscribirse"}
                </button>
                <Link
                  to={`/podcasts/${data.podcast.id}`}
                  onClick={onClose}
                  className={btnSecondary}
                >
                  Ver todos
                </Link>
              </div>

              <section className="flex flex-col gap-2" aria-label="Últimos episodios">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-faint">
                  Últimos episodios
                </h3>
                {episodes.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line-strong bg-surface-soft px-4 py-6 text-center text-sm text-muted">
                    Todavía no hay episodios disponibles.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {episodes.map((episode) => (
                      <li key={episode.id}>
                        <PreviewEpisodeRow episode={episode} podcast={data.podcast} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function PodcastPreviewDialog({
  feedUrl,
  onClose,
}: {
  feedUrl: string;
  onClose: () => void;
}): React.JSX.Element {
  const panelRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const [subscribedFeed, setSubscribedFeed] = useState<string | null>(null);

  useDialogFocusTrap(panelRef, true, onClose, {
    initialSelector: "[data-dialog-close]",
  });

  const previewQuery = useQuery({
    queryKey: ["podcast-preview", feedUrl],
    queryFn: () => resolvePodcastFeed(feedUrl),
    enabled: feedUrl.length > 0,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const subscribeMutation = useMutation({
    mutationFn: (input: { podcastId: number }) => subscribePodcast({ podcastId: input.podcastId }),
    onSuccess: () => {
      setSubscribedFeed(feedUrl);
      queryClient.setQueryData<{ podcast: PodcastSummary; episodes: PodcastEpisodePage }>(
        ["podcast-preview", feedUrl],
        (current) =>
          current
            ? { ...current, podcast: { ...current.podcast, isSubscribed: true } }
            : current,
      );
      const title = previewQuery.data?.podcast.title;
      toast.success(title ? `Te has suscrito a ${title}` : "Suscripción añadida");
      void queryClient.invalidateQueries({ queryKey: ["podcast-subscriptions"] });
      void queryClient.invalidateQueries({ queryKey: ["podcast-home"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "No se pudo completar la suscripción");
    },
  });

  const loading = previewQuery.isPending || (previewQuery.isFetching && !previewQuery.data);
  const error =
    previewQuery.isError && !loading
      ? previewQuery.error instanceof Error
        ? previewQuery.error.message
        : "No se pudo cargar el podcast"
      : null;
  const previewData = previewQuery.data
    ? {
        podcast: previewQuery.data.podcast,
        episodes: previewQuery.data.episodes.items,
      }
    : null;
  const podcast = previewQuery.data?.podcast;
  const isSubscribed = Boolean(podcast?.isSubscribed) || subscribedFeed === feedUrl;

  return (
    <PodcastPreviewDialogView
      loading={loading}
      error={error}
      data={previewData}
      isSubscribed={isSubscribed}
      subscribePending={subscribeMutation.isPending}
      panelRef={panelRef}
      onClose={onClose}
      onRetry={() => void previewQuery.refetch()}
      onSubscribe={() => {
        if (podcast) subscribeMutation.mutate({ podcastId: podcast.id });
      }}
    />
  );
}
