import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { createPodcastList, fetchPodcastLists } from "../../lib/api.js";
import type { PodcastListSummary } from "../../lib/types.js";
import { ConfirmDialog } from "../../components/ConfirmDialog.js";
import { ListFormDialog } from "../../components/podcasts/ListFormDialog.js";
import { SmartListFormDialog } from "../../components/podcasts/SmartListFormDialog.js";
import { ListCards } from "../../components/podcasts/PodcastListViews.js";
import { usePodcastListActions } from "../../components/podcasts/usePodcastListActions.js";
import { EmptyState } from "../../components/EmptyState.js";
import { RowSkeleton } from "../../components/Skeleton.js";
import { btnPrimary, btnRetry, btnSecondary } from "../../components/uiClasses.js";

export function PodcastLists() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [creatingSmart, setCreatingSmart] = useState(false);
  const [editing, setEditing] = useState<PodcastListSummary | null>(null);
  const [deleting, setDeleting] = useState<PodcastListSummary | null>(null);

  const listsQuery = useQuery({ queryKey: ["podcast-lists"], queryFn: () => fetchPodcastLists() });

  const create = useMutation({
    mutationFn: createPodcastList,
    onSuccess: ({ list }) => {
      void queryClient.invalidateQueries({ queryKey: ["podcast-lists"] });
      navigate(`/podcasts/listas/${list.id}`);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "No se pudo crear la lista"),
  });

  const { save, remove } = usePodcastListActions({
    onSaved: () => setEditing(null),
    onDeleted: () => setDeleting(null),
  });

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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Listas</h1>
            <p className="text-sm text-muted">Agrupa episodios y escúchalos cuando quieras.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCreatingSmart(true)}
              className={btnSecondary}
            >
              <Sparkles className="size-4" />
              Lista inteligente
            </button>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className={btnPrimary}
            >
              <Plus className="size-4" />
              Nueva lista
            </button>
          </div>
        </div>
      </div>

      {listsQuery.isLoading ? (
        <div role="status">
          <span className="sr-only">Cargando listas…</span>
          <div className="grid gap-2 xl:grid-cols-2" aria-hidden="true">
            <RowSkeleton />
            <RowSkeleton />
          </div>
        </div>
      ) : listsQuery.isError ? (
        <EmptyState
          variant="error"
          icon={<AlertTriangle className="size-7" />}
          title="No se pudieron cargar las listas"
          description={
            listsQuery.error instanceof Error
              ? listsQuery.error.message
              : "No se pudieron cargar las listas"
          }
          action={
            <button type="button" onClick={() => void listsQuery.refetch()} className={btnRetry}>
              Reintentar
            </button>
          }
        />
      ) : (
        <ListCards lists={listsQuery.data?.lists ?? []} onEdit={setEditing} onDelete={setDeleting} />
      )}

      {creating ? (
        <ListFormDialog
          title="Nueva lista"
          submitLabel="Crear"
          pending={create.isPending}
          onSubmit={(values) => create.mutate(values)}
          onCancel={() => setCreating(false)}
        />
      ) : null}

      {creatingSmart ? (
        <SmartListFormDialog
          title="Nueva lista inteligente"
          submitLabel="Crear"
          pending={create.isPending}
          onSubmit={(values) => create.mutate({ ...values, kind: "smart" })}
          onCancel={() => setCreatingSmart(false)}
        />
      ) : null}

      {editing && editing.kind === "smart" ? (
        <SmartListFormDialog
          title="Editar lista inteligente"
          submitLabel="Guardar"
          initialName={editing.name}
          initialDescription={editing.description}
          initialRules={editing.rules}
          pending={save.isPending}
          onSubmit={(values) => save.mutate({ listId: editing.id, ...values })}
          onCancel={() => setEditing(null)}
        />
      ) : editing ? (
        <ListFormDialog
          title="Editar lista"
          submitLabel="Guardar"
          initialName={editing.name}
          initialDescription={editing.description}
          pending={save.isPending}
          onSubmit={(values) => save.mutate({ listId: editing.id, ...values })}
          onCancel={() => setEditing(null)}
        />
      ) : null}

      <ConfirmDialog
        open={deleting !== null}
        title="Borrar lista"
        description={`Se borrará «${deleting?.name ?? ""}». Los episodios, la cola y tu progreso no cambian.`}
        confirmLabel="Borrar"
        destructive
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
        onCancel={() => setDeleting(null)}
      />
    </section>
  );
}
