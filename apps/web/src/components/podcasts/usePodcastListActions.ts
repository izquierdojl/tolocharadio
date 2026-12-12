import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { deletePodcastList, updatePodcastList } from "../../lib/api.js";
import type { SmartListRules } from "../../lib/types.js";

function showError(err: unknown, fallback: string): void {
  toast.error(err instanceof Error ? err.message : fallback);
}

/// Edición y borrado, compartidos por el listado y el detalle.
export function usePodcastListActions(options: { onSaved?: () => void; onDeleted?: () => void }) {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["podcast-lists"] });
  };

  const save = useMutation({
    mutationFn: (input: {
      listId: number;
      name: string;
      description: string | null;
      rules?: SmartListRules;
    }) =>
      updatePodcastList(input.listId, {
        name: input.name,
        description: input.description,
        ...(input.rules ? { rules: input.rules } : {}),
      }),
    onSuccess: ({ list }) => {
      queryClient.setQueryData(["podcast-list", list.id], { list });
      refresh();
      options.onSaved?.();
    },
    onError: (err) => showError(err, "No se pudo guardar la lista"),
  });

  const remove = useMutation({
    mutationFn: deletePodcastList,
    onSuccess: () => {
      refresh();
      toast.success("Lista borrada");
      options.onDeleted?.();
    },
    onError: (err) => showError(err, "No se pudo borrar la lista"),
  });

  return { save, remove };
}
