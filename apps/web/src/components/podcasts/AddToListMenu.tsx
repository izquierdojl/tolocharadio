import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown, ListVideo, Plus } from "lucide-react";
import { toast } from "sonner";
import { fetchPodcastLists } from "../../lib/api.js";
import { createListWithEpisode, toggleEpisodeInList } from "../../lib/podcastLists.js";
import type { PodcastListSummary } from "../../lib/types.js";

interface AddToListPanelProps {
  /** `undefined` mientras se cargan. */
  lists: PodcastListSummary[] | undefined;
  failed?: boolean;
  disabled?: boolean;
  onToggle: (list: PodcastListSummary) => void;
  onCreate: (name: string) => void;
}

/// Contenido del desplegable: las listas, marcando las que ya tienen el
/// episodio, y el alta de una nueva.
export function AddToListPanel({
  lists,
  failed = false,
  disabled = false,
  onToggle,
  onCreate,
}: AddToListPanelProps) {
  const [name, setName] = useState("");
  // Las listas inteligentes son de solo lectura: aquí no se ofrecen.
  const visibleLists = lists?.filter((list) => list.kind === "manual");

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    if (!name.trim()) return;
    onCreate(name.trim());
    setName("");
  };

  return (
    <>
      {failed ? (
        <p className="px-2.5 py-2 text-sm text-rose-400">No se pudieron cargar las listas</p>
      ) : visibleLists === undefined ? (
        <p className="px-2.5 py-2 text-sm text-faint">Cargando…</p>
      ) : visibleLists.length === 0 ? (
        <p className="px-2.5 py-2 text-sm text-muted">Todavía no tienes listas</p>
      ) : (
        <div className="max-h-48 overflow-y-auto">
          {visibleLists.map((list) => (
            <button
              key={list.id}
              type="button"
              role="menuitemcheckbox"
              aria-checked={Boolean(list.containsEpisode)}
              onClick={() => onToggle(list)}
              disabled={disabled}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-foreground transition hover:bg-surface-soft disabled:opacity-50"
            >
              <Check
                className={`size-4 shrink-0 text-moss-400 ${list.containsEpisode ? "" : "invisible"}`}
              />
              <span className="truncate">{list.name}</span>
            </button>
          ))}
        </div>
      )}
      <form onSubmit={handleSubmit} className="mt-1 flex gap-1 border-t border-line pt-1">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={100}
          placeholder="Nueva lista"
          aria-label="Nombre de la nueva lista"
          className="min-w-0 flex-1 rounded-lg border border-line-strong bg-surface-soft px-2 py-1 text-sm text-foreground focus:border-pine-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={disabled || !name.trim()}
          title="Crear lista con este episodio"
          aria-label="Crear lista con este episodio"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-pine-700 text-pine-100 transition hover:bg-pine-600 disabled:opacity-50"
        >
          <Plus className="size-4" />
        </button>
      </form>
    </>
  );
}

interface AddToListMenuProps {
  episodeId: number;
  /** Dirección del desplegable; en la ficha se abre hacia arriba. */
  direction?: "down" | "up";
}

export function AddToListMenu({ episodeId, direction = "down" }: AddToListMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent): void {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    // Los clics en el desplegable no deben abrir la ficha desde la fila del episodio.
    <div ref={containerRef} className="relative" onClick={(event) => event.stopPropagation()}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Añadir a lista"
        title="Añadir a lista"
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted transition hover:bg-surface-soft hover:text-foreground"
      >
        <ListVideo className="size-4" />
        <span className="hidden sm:inline">A lista</span>
        <ChevronDown className="size-3.5" />
      </button>
      {open ? <AddToListDropdown episodeId={episodeId} direction={direction} /> : null}
    </div>
  );
}

/// Solo se monta abierto, para no consultar las listas desde cada fila.
function AddToListDropdown({ episodeId, direction }: Required<AddToListMenuProps>) {
  const queryClient = useQueryClient();
  const listsQuery = useQuery({
    queryKey: ["podcast-lists", { episodeId }],
    queryFn: () => fetchPodcastLists(episodeId),
    staleTime: 0,
  });

  const mutation = useMutation({
    mutationFn: (action: () => Promise<string>) => action(),
    onSuccess: (message) => toast.success(message),
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "No se pudo actualizar la lista"),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["podcast-lists"] });
      void queryClient.invalidateQueries({ queryKey: ["podcast-list"] });
    },
  });

  return (
    <div
      role="menu"
      aria-label="Añadir a lista"
      className={`absolute right-0 z-20 w-60 rounded-xl border border-line bg-surface-raised p-1 shadow-xl shadow-black/30 ${
        direction === "up" ? "bottom-full mb-1" : "top-full mt-1"
      }`}
    >
      <AddToListPanel
        lists={listsQuery.data?.lists}
        failed={listsQuery.isError}
        disabled={mutation.isPending}
        onToggle={(list) => mutation.mutate(() => toggleEpisodeInList(list, episodeId))}
        onCreate={(name) => mutation.mutate(() => createListWithEpisode(name, episodeId))}
      />
    </div>
  );
}
