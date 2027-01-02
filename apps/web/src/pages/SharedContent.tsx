import { useRef, useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Link2Off, Play, Volume2 } from "lucide-react";
import { ApiError, fetchSharedContent, fetchSharedEpisodes, sharedStreamUrl } from "../lib/api.js";
import { formatEpisodeDate, formatEpisodeDuration } from "../lib/podcastFormat.js";
import { parseShareStart, seekToShareStart } from "../lib/podcastShare.js";
import type {
  SharedContent as SharedContentData,
  SharedEpisode,
  SharedPodcast,
} from "../lib/types.js";
import { useAuthStore } from "../stores/auth.js";
import { EmptyState } from "../components/EmptyState.js";
import { EpisodeDetailBody } from "../components/podcasts/EpisodeDetailBody.js";
import { PodcastCover } from "../components/podcasts/PodcastCover.js";
import { btnRetry, btnSecondary, cardInteractive } from "../components/uiClasses.js";

interface SharedPlayerProps {
  src: string;
  title: string;
  startSec?: number;
  autoPlay?: boolean;
}

/// Reproductor propio: el de la aplicación publicaría cola y progreso con la sesión del visitante.
function SharedPlayer({ src, title, startSec = 0, autoPlay = false }: SharedPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <audio
        ref={audioRef}
        src={src}
        controls
        controlsList="nodownload"
        autoPlay={autoPlay}
        preload="metadata"
        aria-label={`Reproductor de ${title}`}
        onLoadedMetadata={(event) => {
          setFailed(false);
          seekToShareStart(event.currentTarget, startSec);
        }}
        onError={() => setFailed(true)}
        className="w-full"
      />
      {failed ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-danger-text">
          No se pudo cargar el audio. Puede que el enlace ya no esté disponible.
          <button type="button" onClick={() => audioRef.current?.load()} className={btnRetry}>
            Reintentar
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function SharedUnavailable() {
  return (
    <EmptyState
      variant="error"
      icon={<Link2Off className="size-7" />}
      title="Este enlace no está disponible"
      description="Puede que haya caducado o que lo hayan retirado. Pide uno nuevo a quien te lo envió."
    />
  );
}

export function SharedEpisodeView({
  token,
  episode,
  podcast,
  startSec,
}: {
  token: string;
  episode: SharedEpisode;
  podcast: SharedPodcast;
  startSec: number;
}) {
  return (
    <article className="flex flex-col gap-5 rounded-2xl border border-line bg-surface-raised p-4 sm:p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand">{podcast.title}</p>
      <SharedPlayer
        src={sharedStreamUrl(token, episode.id)}
        title={episode.title}
        startSec={startSec}
      />
      <EpisodeDetailBody
        episode={episode}
        podcast={podcast}
        titleId="shared-title"
        position={0}
        totalDuration={0}
      />
    </article>
  );
}

export function SharedPodcastView({
  token,
  podcast,
  episodes,
  loading,
  failed,
  onRetry,
  hasMore,
  loadingMore,
  onLoadMore,
}: {
  token: string;
  podcast: SharedPodcast;
  episodes: SharedEpisode[];
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
}) {
  const [current, setCurrent] = useState<SharedEpisode | null>(null);

  return (
    <>
      <header className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-4 sm:flex-row">
        <div className="aspect-square w-full max-w-36 shrink-0 overflow-hidden rounded-xl bg-surface-soft">
          <PodcastCover src={podcast.imageUrl} name={podcast.title} className="size-full" />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <h2 className="break-words text-2xl font-bold tracking-tight text-foreground">
            {podcast.title}
          </h2>
          {podcast.author ? <p className="text-sm text-muted">{podcast.author}</p> : null}
          {podcast.description ? (
            <p className="whitespace-pre-line break-words text-sm text-soft">
              {podcast.description}
            </p>
          ) : null}
        </div>
      </header>

      {current ? (
        <div className="sticky top-2 z-10 flex flex-col gap-2 rounded-2xl border border-line bg-surface-raised p-4 shadow-lg">
          <p className="truncate text-sm font-semibold text-foreground">{current.title}</p>
          <SharedPlayer
            key={current.id}
            src={sharedStreamUrl(token, current.id)}
            title={current.title}
            autoPlay
          />
        </div>
      ) : null}

      {failed ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-danger-text">
          No se pudieron cargar los episodios.
          <button type="button" onClick={onRetry} className={btnRetry}>
            Reintentar
          </button>
        </div>
      ) : null}
      {loading ? (
        <p role="status" className="text-sm text-faint">
          Cargando episodios…
        </p>
      ) : null}
      {!loading && !failed && episodes.length === 0 ? (
        <p className="text-sm text-muted">Este podcast no tiene episodios disponibles.</p>
      ) : null}

      <ul className="flex flex-col gap-2">
        {episodes.map((episode) => {
          const selected = current?.id === episode.id;
          return (
            <li
              key={episode.id}
              className={`flex items-start gap-3 rounded-xl bg-surface-raised p-3 ${cardInteractive}`}
            >
              <button
                type="button"
                onClick={() => setCurrent(episode)}
                aria-label={`Reproducir ${episode.title}`}
                aria-pressed={selected}
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-pine-700 text-pine-100 transition hover:bg-pine-600"
              >
                {selected ? <Volume2 className="size-5" /> : <Play className="ml-0.5 size-5" />}
              </button>
              <div className="min-w-0">
                <h3 className="break-words font-semibold text-foreground">{episode.title}</h3>
                <p className="flex flex-wrap gap-x-2 text-xs tabular-nums text-faint">
                  <span>{formatEpisodeDate(episode.publishedAt)}</span>
                  <span>{formatEpisodeDuration(episode.durationSec)}</span>
                </p>
                {episode.description ? (
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{episode.description}</p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      {hasMore ? (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={loadingMore}
          className={`${btnSecondary} self-center`}
        >
          {loadingMore ? "Cargando…" : "Cargar más"}
        </button>
      ) : null}
    </>
  );
}

function SharedPodcastContent({ token, podcast }: { token: string; podcast: SharedPodcast }) {
  const query = useInfiniteQuery({
    queryKey: ["shared-episodes", token],
    queryFn: ({ pageParam }) => fetchSharedEpisodes(token, pageParam),
    initialPageParam: 0,
    getNextPageParam: ({ pagination }) =>
      pagination.hasMore ? pagination.offset + pagination.limit : undefined,
  });

  return (
    <SharedPodcastView
      token={token}
      podcast={podcast}
      episodes={query.data?.pages.flatMap((page) => page.items) ?? []}
      loading={query.isPending}
      failed={query.isError}
      onRetry={() => void (query.data ? query.fetchNextPage() : query.refetch())}
      hasMore={query.hasNextPage && !query.isError}
      loadingMore={query.isFetchingNextPage}
      onLoadMore={() => void query.fetchNextPage()}
    />
  );
}

/// Marco de la página pública, sin la navegación de la aplicación.
export function SharedLayout({
  appPath,
  children,
}: {
  /** Ruta en la aplicación; solo para quien tiene sesión. */
  appPath: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-5 px-4 py-6">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-foreground">TolochaRadio</h1>
        {appPath ? (
          <Link to={appPath} className={btnSecondary}>
            Abrir en TolochaRadio
          </Link>
        ) : null}
      </div>
      <main className="flex flex-col gap-5">{children}</main>
    </div>
  );
}

function SharedBody({
  token,
  content,
  start,
}: {
  token: string;
  content: SharedContentData;
  start: string | null;
}) {
  return content.episode ? (
    <SharedEpisodeView
      token={token}
      episode={content.episode}
      podcast={content.podcast}
      startSec={parseShareStart(start, content.episode.durationSec)}
    />
  ) : (
    <SharedPodcastContent token={token} podcast={content.podcast} />
  );
}

export function SharedContent() {
  const { token = "" } = useParams<{ token: string }>();
  const [params] = useSearchParams();
  const authenticated = useAuthStore((s) => s.status === "authenticated");
  const query = useQuery({
    queryKey: ["shared-content", token],
    queryFn: () => fetchSharedContent(token),
    retry: false,
  });
  // Solo un 4xx significa que el enlace no sirve; lo demás puede ser pasajero.
  const unavailable = query.error instanceof ApiError && query.error.status < 500;

  return (
    <SharedLayout
      appPath={authenticated && query.data ? `/podcasts/${query.data.podcast.id}` : null}
    >
      {query.data ? (
        <SharedBody token={token} content={query.data} start={params.get("t")} />
      ) : unavailable ? (
        <SharedUnavailable />
      ) : query.isError ? (
        <EmptyState
          variant="error"
          icon={<Link2Off className="size-7" />}
          title="No se pudo abrir el enlace"
          description="Comprueba tu conexión e inténtalo de nuevo."
          action={
            <button type="button" onClick={() => void query.refetch()} className={btnRetry}>
              Reintentar
            </button>
          }
        />
      ) : (
        <p role="status" className="py-16 text-center text-faint">
          Cargando…
        </p>
      )}
    </SharedLayout>
  );
}
