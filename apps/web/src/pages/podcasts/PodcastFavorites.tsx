import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Heart, SearchX } from "lucide-react";
import { fetchPodcastFavorites } from "../../lib/api.js";
import { EpisodeRow } from "../../components/podcasts/EpisodeRow.js";
import { usePodcastSummaries } from "../../components/podcasts/usePodcastSummaries.js";
import { EmptyState } from "../../components/EmptyState.js";
import { SearchInput } from "../../components/SearchInput.js";
import { RowSkeleton } from "../../components/Skeleton.js";
import { btnPrimary, btnRetry } from "../../components/uiClasses.js";
import { filterByTitle } from "../../lib/textMatch.js";

export function PodcastFavorites() {
  const favoritesQuery = useQuery({
    queryKey: ["podcast-favorites"],
    queryFn: fetchPodcastFavorites,
  });
  const [term, setTerm] = useState("");
  const allItems = useMemo(() => favoritesQuery.data?.items ?? [], [favoritesQuery.data]);
  const items = useMemo(() => filterByTitle(allItems, term), [allItems, term]);
  const podcasts = usePodcastSummaries(allItems.map((episode) => episode.podcastId));

  return (
    <section className="flex flex-col gap-6">
      <div>
        <Link
          to="/podcasts"
          className="mb-1 inline-flex items-center gap-1 text-sm text-muted transition hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Podcasts
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Episodios favoritos</h1>
        <p className="text-sm text-muted">Los episodios de podcast que has guardado.</p>
      </div>

      <SearchInput
        id="filtrar-favoritos"
        value={term}
        onChange={setTerm}
        placeholder="Filtrar por título"
        ariaLabel="Filtrar episodios favoritos por título"
        className="w-full sm:w-72"
      />

      {favoritesQuery.isLoading ? (
        <div role="status">
          <span className="sr-only">Cargando favoritos…</span>
          <div className="grid gap-2 xl:grid-cols-2" aria-hidden="true">
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
          </div>
        </div>
      ) : favoritesQuery.isError ? (
        <EmptyState
          variant="error"
          icon={<AlertTriangle className="size-7" />}
          title="No se pudieron cargar los favoritos"
          description={
            favoritesQuery.error instanceof Error
              ? favoritesQuery.error.message
              : "No se pudieron cargar los favoritos"
          }
          action={
            <button type="button" onClick={() => void favoritesQuery.refetch()} className={btnRetry}>
              Reintentar
            </button>
          }
        />
      ) : items.length === 0 && term.trim() ? (
        <EmptyState
          icon={<SearchX className="size-7" />}
          title="Sin resultados"
          description={`No hay episodios favoritos que coincidan con «${term.trim()}».`}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Heart className="size-7" />}
          title="Sin episodios favoritos"
          description="Marca episodios con el corazón desde cualquier podcast para encontrarlos aquí."
          action={
            <Link
              to="/podcasts/descubrir"
              className={btnPrimary}
            >
              Descubrir podcasts
            </Link>
          }
        />
      ) : (
        <div className="grid gap-2 xl:grid-cols-2">
          {items.map((episode) => {
            const podcast = podcasts.get(episode.podcastId);
            return podcast ? (
              <EpisodeRow key={episode.id} episode={episode} podcast={podcast} showPodcast />
            ) : null;
          })}
        </div>
      )}
    </section>
  );
}
