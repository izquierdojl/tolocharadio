import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { createPodcastList, fetchPodcastLists } from "../../lib/api.js";
import type { PodcastListSummary } from "../../lib/types.js";
import { ConfirmDialog } from "../../components/ConfirmDialog.js";
import { ListFormDialog } from "../../components/podcasts/ListFormDialog.js";
import { SmartListFormDialog } from "../../components/podcasts/SmartListFormDialog.js";
import { ListCards } from "../../components/podcasts/PodcastListViews.js";
import { usePodcastListActions } from "../../components/podcasts/usePodcastListActions.js";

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
              className="inline-flex items-center gap-2 rounded-lg border border-line-strong px-4 py-2 text-sm font-medium text-foreground transition hover:border-pine-500"
            >
              <Sparkles className="size-4" />
              Lista inteligente
            </button>
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-pine-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-pine-500"
            >
              <Plus className="size-4" />
              Nueva lista
            </button>
          </div>
        </div>
      </div>

      {listsQuery.isLoading ? (
        <p className="py-10 text-center text-faint">Cargando listas…</p>
      ) : listsQuery.isError ? (
        <p className="text-sm text-rose-400">
          {listsQuery.error instanceof Error
            ? listsQuery.error.message
            : "No se pudieron cargar las listas"}
        </p>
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
