import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Check, Podcast as PodcastIcon, Rss } from "lucide-react";
import { toast } from "sonner";
import {
  fetchPodcast,
  fetchPodcastEpisodes,
  subscribePodcast,
  unsubscribePodcast,
} from "../../lib/api.js";
import { ConfirmDialog } from "../../components/ConfirmDialog.js";
import { EpisodeRow } from "../../components/podcasts/EpisodeRow.js";
import { PodcastCover } from "../../components/podcasts/PodcastCover.js";
import { ShareButton } from "../../components/podcasts/ShareButton.js";
import { SearchInput } from "../../components/SearchInput.js";
import { EmptyState } from "../../components/EmptyState.js";
import { isSafeImageUrl } from "../../lib/artwork.js";
import { RowSkeleton, Skeleton } from "../../components/Skeleton.js";
import { btnPrimary, btnRetry, btnSecondary, badge, selectClass } from "../../components/uiClasses.js";

const PAGE_SIZE = 20;

const FILTERS = [
  { value: "all", label: "Todos" },
  { value: "unplayed", label: "Sin empezar" },
  { value: "in_progress", label: "En progreso" },
  { value: "completed", label: "Completados" },
] as const;

const SORTS = [
  { value: "recent", label: "Más recientes" },
  { value: "title", label: "Título" },
  { value: "duration", label: "Duración" },
] as const;

export function PodcastShow() {
  const { podcastId: rawPodcastId } = useParams<{ podcastId: string }>();
  const podcastId = Number(rawPodcastId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("all");
  const [sort, setSort] = useState<(typeof SORTS)[number]["value"]>("recent");
  const [searchTerm, setSearchTerm] = useState("");
  const [offset, setOffset] = useState(0);
  const [confirmUnsubscribeOpen, setConfirmUnsubscribeOpen] = useState(false);
  // URL de portada que falló: sin ella no se monta el halo ambiental.
  const [failedCover, setFailedCover] = useState<string | null>(null);

  const podcastQuery = useQuery({
    queryKey: ["podcast", podcastId],
    queryFn: () => fetchPodcast(podcastId),
    enabled: Number.isSafeInteger(podcastId) && podcastId > 0,
    staleTime: 5 * 60_000,
  });

  const episodesQuery = useQuery({
    queryKey: ["podcast-episodes", podcastId, filter, sort, searchTerm, offset],
    queryFn: () =>
      fetchPodcastEpisodes(podcastId, {
        filter,
        sort,
        q: searchTerm.trim() || undefined,
        offset,
        limit: PAGE_SIZE,
      }),
    enabled: Number.isSafeInteger(podcastId) && podcastId > 0,
    placeholderData: keepPreviousData,
  });

  const subscribeMutation = useMutation({
    mutationFn: async (subscribed: boolean) => {
      if (subscribed) {
        await unsubscribePodcast(podcastId);
      } else {
        await subscribePodcast({ podcastId });
      }
    },
    onSuccess: (_data, subscribed) => {
      toast.success(subscribed ? "Suscripción cancelada" : "Suscripción añadida");
      void queryClient.invalidateQueries({ queryKey: ["podcast", podcastId] });
      void queryClient.invalidateQueries({ queryKey: ["podcast-subscriptions"] });
      void queryClient.invalidateQueries({ queryKey: ["podcast-home"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "No se pudo actualizar la suscripción");
    },
    onSettled: () => setConfirmUnsubscribeOpen(false),
  });

  if (!Number.isSafeInteger(podcastId) || podcastId <= 0) {
    return <p className="text-sm text-danger-text">El podcast indicado no es válido.</p>;
  }

  if (podcastQuery.isLoading) {
    return (
      <div role="status" className="flex flex-col gap-6">
        <span className="sr-only">Cargando podcast…</span>
        <div aria-hidden="true" className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-4 sm:flex-row">
          <Skeleton className="aspect-square w-full max-w-44 shrink-0 rounded-xl" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-11 w-40" />
          </div>
        </div>
        <div aria-hidden="true" className="grid gap-2 xl:grid-cols-2">
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
        </div>
      </div>
    );
  }

  if (podcastQuery.isError || !podcastQuery.data) {
    return (
      <EmptyState
        variant="error"
        icon={<AlertTriangle className="size-7" />}
        title="No se pudo cargar el podcast"
        description={
          podcastQuery.error instanceof Error
            ? podcastQuery.error.message
            : "No se pudo cargar el podcast"
        }
        action={
          <button type="button" onClick={() => void podcastQuery.refetch()} className={btnRetry}>
            Reintentar
          </button>
        }
      />
    );
  }

  const podcast = podcastQuery.data.podcast;
  const page = episodesQuery.data;
  const showHalo = isSafeImageUrl(podcast.imageUrl) && failedCover !== podcast.imageUrl;

  return (
    <section className="flex flex-col gap-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted transition hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Volver
      </button>

      <header className="relative isolate flex flex-col gap-4 overflow-hidden rounded-2xl border border-line bg-surface-raised p-4 sm:flex-row">
        {showHalo ? (
          <>
            {/* Halo ambiental: la propia portada difuminada tras la cabecera, con velo para legibilidad. */}
            <img
              src={podcast.imageUrl ?? undefined}
              alt=""
              aria-hidden="true"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 -z-10 size-full scale-125 object-cover opacity-45 blur-3xl saturate-150"
            />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-surface-raised/55" />
          </>
        ) : null}
        <div className="aspect-square w-full max-w-44 shrink-0 overflow-hidden rounded-xl bg-surface-soft shadow-md">
          <PodcastCover
            src={podcast.imageUrl}
            name={podcast.title}
            alt={podcast.title}
            className="size-full"
            onError={() => setFailedCover(podcast.imageUrl)}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{podcast.title}</h1>
          {podcast.author ? <p className="text-sm text-muted">{podcast.author}</p> : null}
          {podcast.description ? (
            <p className="line-clamp-4 text-sm text-soft">{podcast.description}</p>
          ) : null}
          <div className="flex flex-wrap items-center gap-1.5">
            {podcast.categories.slice(0, 4).map((category) => (
              <span
                key={category}
                className={badge}
              >
                {category}
              </span>
            ))}
            <span className="text-xs text-faint">
              {podcast.episodeCount} {podcast.episodeCount === 1 ? "episodio" : "episodios"}
            </span>
          </div>
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                if (podcast.isSubscribed) setConfirmUnsubscribeOpen(true);
                else subscribeMutation.mutate(false);
              }}
              disabled={subscribeMutation.isPending}
              className={
                podcast.isSubscribed
                  ? "inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line-strong px-3 py-2 text-sm font-medium text-soft transition hover:border-danger-text hover:text-danger-text disabled:opacity-50"
                  : btnPrimary
              }
            >
              {podcast.isSubscribed ? <Check className="size-4" /> : <Rss className="size-4" />}
              {podcast.isSubscribed ? "Suscrito" : "Suscribirse"}
            </button>
            <ShareButton
              target={{ podcastId: podcast.id }}
              title={podcast.title}
              className={btnSecondary}
            />
            {podcast.link ? (
              <a
                href={podcast.link}
                target="_blank"
                rel="noopener noreferrer"
                className={btnSecondary}
              >
                Sitio web
              </a>
            ) : null}
          </div>
        </div>
      </header>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar episodios">
            {FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setFilter(option.value);
                  setOffset(0);
                }}
                aria-pressed={filter === option.value}
                className={`rounded-lg px-3 py-1.5 text-sm transition ${
                  filter === option.value
                    ? "bg-surface-soft text-foreground"
                    : "text-muted hover:bg-surface-soft hover:text-foreground"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              value={searchTerm}
              onChange={(value) => {
                setSearchTerm(value);
                setOffset(0);
              }}
              placeholder="Buscar episodios"
              ariaLabel="Buscar episodios por título"
              className="w-44 sm:w-56"
            />
            <select
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as (typeof SORTS)[number]["value"]);
                setOffset(0);
              }}
              aria-label="Ordenar episodios"
              className={selectClass}
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {episodesQuery.isLoading ? (
          <div role="status">
            <span className="sr-only">Cargando episodios…</span>
            <div className="grid gap-2 xl:grid-cols-2" aria-hidden="true">
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </div>
          </div>
        ) : episodesQuery.isError ? (
          <EmptyState
            variant="error"
            icon={<AlertTriangle className="size-7" />}
            title="No se pudieron cargar los episodios"
            description={
              episodesQuery.error instanceof Error
                ? episodesQuery.error.message
                : "No se pudieron cargar los episodios"
            }
            action={
              <button type="button" onClick={() => void episodesQuery.refetch()} className={btnRetry}>
                Reintentar
              </button>
            }
          />
        ) : !page || page.items.length === 0 ? (
          <EmptyState
            icon={<PodcastIcon className="size-7" />}
            title="Sin episodios"
            description={
              searchTerm.trim()
                ? "No hay episodios que coincidan con la búsqueda."
                : "No hay episodios con este filtro."
            }
          />
        ) : (
          <>
            <div className="grid gap-2 xl:grid-cols-2">
              {page.items.map((episode) => (
                <EpisodeRow key={episode.id} episode={episode} podcast={podcast} />
              ))}
            </div>
            {page.pagination.offset > 0 || page.pagination.hasMore ? (
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                  disabled={offset === 0}
                  className={btnSecondary}
                >
                  Anterior
                </button>
                <button
                  type="button"
                  onClick={() => setOffset(offset + PAGE_SIZE)}
                  disabled={!page.pagination.hasMore}
                  className={btnSecondary}
                >
                  Siguiente
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmUnsubscribeOpen}
        title="¿Cancelar la suscripción?"
        description={`Dejarás de seguir «${podcast.title}». Podrás volver a suscribirte cuando quieras.`}
        confirmLabel="Cancelar suscripción"
        cancelLabel="Mantener"
        pending={subscribeMutation.isPending}
        destructive
        onConfirm={() => subscribeMutation.mutate(true)}
        onCancel={() => setConfirmUnsubscribeOpen(false)}
      />
    </section>
  );
}
