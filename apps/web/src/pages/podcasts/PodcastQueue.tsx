import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowLeft, ListMusic, SearchX, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  ApiError,
  clearPodcastQueue,
  fetchPodcastQueue,
  removeEpisodeFromQueue,
  reorderPodcastQueue,
} from "../../lib/api.js";
import { filterQueueByTitle } from "../../lib/podcastQueue.js";
import { ConfirmDialog } from "../../components/ConfirmDialog.js";
import { QueuePanel } from "../../components/podcasts/QueuePanel.js";
import { SearchInput } from "../../components/SearchInput.js";
import { usePodcastSummaries } from "../../components/podcasts/usePodcastSummaries.js";
import { EmptyState } from "../../components/EmptyState.js";
import { RowSkeleton } from "../../components/Skeleton.js";
import { btnRetry } from "../../components/uiClasses.js";
import { usePlayerStore } from "../../stores/player.js";

export function PodcastQueue() {
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [term, setTerm] = useState("");
  const removeCurrent = usePlayerStore((s) => s.removeCurrent);
  // El episodio en reproducción puede haber cambiado en otro dispositivo.
  const queueQuery = useQuery({
    queryKey: ["podcast-queue"],
    queryFn: fetchPodcastQueue,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

  const queue = queueQuery.data?.queue;
  const filteredQueue = useMemo(
    () => (queue ? filterQueueByTitle(queue, term) : queue),
    [queue, term],
  );
  const podcasts = usePodcastSummaries(
    queue
      ? [...(queue.current ? [queue.current] : []), ...queue.items].map(
          (episode) => episode.podcastId,
        )
      : [],
  );
  const clearableCount = queue?.items.length ?? 0;
  const noMatches =
    Boolean(term.trim()) && !filteredQueue?.current && (filteredQueue?.items.length ?? 0) === 0;

  const reorderMutation = useMutation({
    mutationFn: (input: { baseRevision: number; episodeIds: number[] }) =>
      reorderPodcastQueue(input.baseRevision, input.episodeIds),
    onSuccess: ({ queue: updated }) => {
      queryClient.setQueryData(["podcast-queue"], { queue: updated });
      void queryClient.invalidateQueries({ queryKey: ["podcast-home"] });
      void queryClient.invalidateQueries({ queryKey: ["podcast-queue-count"] });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === "QUEUE_CONFLICT") {
        toast.error("La cola cambió en otro dispositivo. Se ha recargado.");
      } else {
        toast.error(err instanceof Error ? err.message : "No se pudo reordenar la cola");
      }
      void queryClient.invalidateQueries({ queryKey: ["podcast-queue"] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: ({ episodeId, isCurrent }: { episodeId: number; isCurrent: boolean }) =>
      isCurrent ? removeCurrent(episodeId) : removeEpisodeFromQueue(episodeId),
    onSuccess: ({ queue: updated }) => {
      queryClient.setQueryData(["podcast-queue"], { queue: updated });
      void queryClient.invalidateQueries({ queryKey: ["podcast-home"] });
      void queryClient.invalidateQueries({ queryKey: ["podcast-queue-count"] });
      toast.success("Episodio quitado de la cola");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "No se pudo quitar el episodio");
    },
  });

  const clearMutation = useMutation({
    mutationFn: clearPodcastQueue,
    onSuccess: ({ queue: updated }) => {
      queryClient.setQueryData(["podcast-queue"], { queue: updated });
      void queryClient.invalidateQueries({ queryKey: ["podcast-home"] });
      void queryClient.invalidateQueries({ queryKey: ["podcast-queue-count"] });
      setConfirmOpen(false);
      toast.success("Cola vaciada");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "No se pudo vaciar la cola");
    },
  });

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/podcasts"
            className="mb-1 inline-flex items-center gap-1 text-sm text-muted transition hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Podcasts
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Cola de reproducción</h1>
          <p className="text-sm text-muted">En reproducción y a continuación</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {queue ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm text-soft">
              <ListMusic className="size-4" />
              {queue.items.length} / {queue.limit}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={!queue || clearableCount === 0 || clearMutation.isPending}
            title="Vaciar la cola"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm text-muted transition hover:border-danger-text/60 hover:bg-rose-500/10 hover:text-danger-text disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:bg-transparent disabled:hover:text-muted"
          >
            <Trash2 className="size-4" />
            Vaciar cola
          </button>
        </div>
      </div>

      <SearchInput
        id="filtrar-cola"
        value={term}
        onChange={setTerm}
        placeholder="Filtrar por título"
        ariaLabel="Filtrar episodios de la cola por título"
        className="w-full sm:w-72"
      />

      {queueQuery.isLoading ? (
        <div role="status">
          <span className="sr-only">Cargando cola…</span>
          <div className="flex flex-col gap-2" aria-hidden="true">
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
          </div>
        </div>
      ) : queueQuery.isError ? (
        <EmptyState
          variant="error"
          icon={<AlertTriangle className="size-7" />}
          title="No se pudo cargar la cola"
          description={
            queueQuery.error instanceof Error ? queueQuery.error.message : "No se pudo cargar la cola"
          }
          action={
            <button type="button" onClick={() => void queueQuery.refetch()} className={btnRetry}>
              Reintentar
            </button>
          }
        />
      ) : !queue ? null : noMatches ? (
        <EmptyState
          icon={<SearchX className="size-7" />}
          title="Sin resultados"
          description={`No hay episodios en la cola que coincidan con «${term.trim()}».`}
        />
      ) : (
        <QueuePanel
          queue={filteredQueue ?? queue}
          podcasts={podcasts}
          reorderEnabled={!term.trim()}
          onReorder={(episodeIds) =>
            reorderMutation.mutate({ baseRevision: queue.revision, episodeIds })
          }
          onRemove={(episodeId) => removeMutation.mutate({ episodeId, isCurrent: false })}
          onRemoveCurrent={(episodeId) => removeMutation.mutate({ episodeId, isCurrent: true })}
        />
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Vaciar la cola"
        description={`Se quitarán ${clearableCount} ${
          clearableCount === 1 ? "episodio" : "episodios"
        } a continuación. El episodio en reproducción se conserva.`}
        confirmLabel="Vaciar cola"
        pending={clearMutation.isPending}
        destructive
        onConfirm={() => clearMutation.mutate()}
        onCancel={() => setConfirmOpen(false)}
      />
    </section>
  );
}
