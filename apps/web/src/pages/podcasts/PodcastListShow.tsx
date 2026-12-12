import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { fetchPodcastList, removeEpisodeFromList, reorderPodcastList } from "../../lib/api.js";
import { reorderErrorMessage } from "../../lib/podcastLists.js";
import { startPodcastList } from "../../stores/playPodcastList.js";
import { ConfirmDialog } from "../../components/ConfirmDialog.js";
import { ListFormDialog } from "../../components/podcasts/ListFormDialog.js";
import { SmartListFormDialog } from "../../components/podcasts/SmartListFormDialog.js";
import { ListDetailView } from "../../components/podcasts/PodcastListViews.js";
import { usePodcastListActions } from "../../components/podcasts/usePodcastListActions.js";
import { usePodcastSummaries } from "../../components/podcasts/usePodcastSummaries.js";
import { EmptyState } from "../../components/EmptyState.js";
import { RowSkeleton } from "../../components/Skeleton.js";
import { btnRetry } from "../../components/uiClasses.js";

export function PodcastListShow() {
  const listId = Number(useParams().listId);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const listQuery = useQuery({
    queryKey: ["podcast-list", listId],
    queryFn: () => fetchPodcastList(listId),
  });
  const list = listQuery.data?.list;
  const podcasts = usePodcastSummaries(list?.items.map((episode) => episode.podcastId) ?? []);

  const refreshList = () => {
    void queryClient.invalidateQueries({ queryKey: ["podcast-list", listId] });
    void queryClient.invalidateQueries({ queryKey: ["podcast-lists"] });
  };

  const reorder = useMutation({
    mutationFn: (input: { baseRevision: number; episodeIds: number[] }) =>
      reorderPodcastList(listId, input.baseRevision, input.episodeIds),
    onSuccess: (data) => queryClient.setQueryData(["podcast-list", listId], data),
    onError: (err) => {
      toast.error(reorderErrorMessage(err));
      refreshList();
    },
  });

  const removeItem = useMutation({
    mutationFn: (episodeId: number) => removeEpisodeFromList(listId, episodeId),
    onSuccess: (data) => {
      queryClient.setQueryData(["podcast-list", listId], data);
      void queryClient.invalidateQueries({ queryKey: ["podcast-lists"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "No se pudo quitar el episodio"),
  });

  const play = useMutation({
    mutationFn: () => startPodcastList(listId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["podcast-queue"] });
      void queryClient.invalidateQueries({ queryKey: ["podcast-queue-count"] });
      void queryClient.invalidateQueries({ queryKey: ["podcast-home"] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "No se pudo reproducir la lista"),
  });

  const { save, remove } = usePodcastListActions({
    onSaved: () => setEditing(false),
    onDeleted: () => navigate("/podcasts/listas", { replace: true }),
  });

  return (
    <section className="flex flex-col gap-6">
      <Link
        to="/podcasts/listas"
        className="-mb-4 inline-flex items-center gap-1 self-start text-sm text-muted transition hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Listas
      </Link>

      {listQuery.isLoading ? (
        <div role="status">
          <span className="sr-only">Cargando lista…</span>
          <div className="flex flex-col gap-2" aria-hidden="true">
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
          </div>
        </div>
      ) : !list ? (
        <EmptyState
          variant="error"
          icon={<AlertTriangle className="size-7" />}
          title="No se pudo cargar la lista"
          description={
            listQuery.error instanceof Error ? listQuery.error.message : "No se pudo cargar la lista"
          }
          action={
            <button type="button" onClick={() => void listQuery.refetch()} className={btnRetry}>
              Reintentar
            </button>
          }
        />
      ) : (
        <ListDetailView
          list={list}
          podcasts={podcasts}
          orderKey={`${list.revision}-${listQuery.dataUpdatedAt}`}
          playPending={play.isPending}
          onPlay={() => play.mutate()}
          onReorder={(episodeIds) =>
            reorder.mutate({ baseRevision: list.revision, episodeIds })
          }
          onRemove={(episodeId) => removeItem.mutate(episodeId)}
          onEdit={() => setEditing(true)}
          onDelete={() => setDeleting(true)}
        />
      )}

      {editing && list && list.kind === "smart" ? (
        <SmartListFormDialog
          title="Editar lista inteligente"
          submitLabel="Guardar"
          initialName={list.name}
          initialDescription={list.description}
          initialRules={list.rules}
          pending={save.isPending}
          onSubmit={(values) => save.mutate({ listId, ...values })}
          onCancel={() => setEditing(false)}
        />
      ) : editing && list ? (
        <ListFormDialog
          title="Editar lista"
          submitLabel="Guardar"
          initialName={list.name}
          initialDescription={list.description}
          pending={save.isPending}
          onSubmit={(values) => save.mutate({ listId, ...values })}
          onCancel={() => setEditing(false)}
        />
      ) : null}

      <ConfirmDialog
        open={deleting}
        title="Borrar lista"
        description={`Se borrará «${list?.name ?? ""}». Los episodios, la cola y tu progreso no cambian.`}
        confirmLabel="Borrar"
        destructive
        pending={remove.isPending}
        onConfirm={() => remove.mutate(listId)}
        onCancel={() => setDeleting(false)}
      />
    </section>
  );
}
