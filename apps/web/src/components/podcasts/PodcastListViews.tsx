import { Link } from "react-router-dom";
import { ListVideo, Pencil, Play, Sparkles, Trash2 } from "lucide-react";
import { summarizeSmartListRules } from "../../lib/smartLists.js";
import type { PodcastList, PodcastListSummary, PodcastSummary } from "../../lib/types.js";
import { EmptyState } from "../EmptyState.js";
import { SortableEpisodeList } from "./QueuePanel.js";

const iconButton =
  "inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-surface-soft hover:text-foreground";

function episodeCountLabel(count: number): string {
  return count === 1 ? "1 episodio" : `${count} episodios`;
}

interface ListCardsProps {
  lists: PodcastListSummary[];
  onEdit: (list: PodcastListSummary) => void;
  onDelete: (list: PodcastListSummary) => void;
}

export function ListCards({ lists, onEdit, onDelete }: ListCardsProps) {
  if (lists.length === 0) {
    return (
      <EmptyState
        icon={<ListVideo className="size-7" />}
        title="Todavía no tienes listas"
        description="Crea una lista y añade episodios desde cualquier podcast."
      />
    );
  }

  return (
    <ul className="grid gap-2 xl:grid-cols-2">
      {lists.map((list) => (
        <li
          key={list.id}
          className="flex items-center gap-2 rounded-xl border border-line bg-surface-raised p-3 transition hover:border-pine-600"
        >
          <Link to={`/podcasts/listas/${list.id}`} className="min-w-0 flex-1">
            <h2 className="truncate font-semibold text-foreground">{list.name}</h2>
            <p className="truncate text-xs text-faint">{episodeCountLabel(list.episodeCount)}</p>
            {list.kind === "smart" && list.rules ? (
              <p className="inline-flex max-w-full items-center gap-1 truncate text-xs text-ochre-300">
                <Sparkles className="size-3.5 shrink-0" />
                <span className="truncate">
                  Inteligente · {summarizeSmartListRules(list.rules)}
                </span>
              </p>
            ) : null}
            {list.description ? (
              <p className="truncate text-sm text-muted">{list.description}</p>
            ) : null}
          </Link>
          <button
            type="button"
            onClick={() => onEdit(list)}
            title="Editar lista"
            aria-label={`Editar la lista ${list.name}`}
            className={iconButton}
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(list)}
            title="Borrar lista"
            aria-label={`Borrar la lista ${list.name}`}
            className={`${iconButton} hover:text-rose-400`}
          >
            <Trash2 className="size-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}

interface ListDetailViewProps {
  list: PodcastList;
  podcasts: Map<number, PodcastSummary>;
  /** Cambia para descartar un orden local que el servidor no ha aceptado. */
  orderKey: string;
  playPending: boolean;
  onPlay: () => void;
  onReorder: (episodeIds: number[]) => void;
  onRemove: (episodeId: number) => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function ListDetailView({
  list,
  podcasts,
  orderKey,
  playPending,
  onPlay,
  onReorder,
  onRemove,
  onEdit,
  onDelete,
}: ListDetailViewProps) {
  const smartRules = list.kind === "smart" ? list.rules : null;
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight text-foreground">{list.name}</h1>
          <p className="text-sm text-muted">{episodeCountLabel(list.items.length)}</p>
          {smartRules ? (
            <p className="mt-1 inline-flex max-w-full items-center gap-1 text-sm text-ochre-300">
              <Sparkles className="size-4 shrink-0" />
              <span>
                Lista inteligente ·{" "}
                {summarizeSmartListRules(smartRules, (id) => podcasts.get(id)?.title)}
              </span>
            </p>
          ) : null}
          {list.description ? <p className="mt-1 text-sm text-muted">{list.description}</p> : null}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPlay}
            disabled={playPending || list.items.length === 0}
            title="Pone la lista delante de tu cola y la reproduce"
            className="inline-flex items-center gap-2 rounded-lg bg-pine-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-pine-500 disabled:opacity-50"
          >
            <Play className="size-4" />
            Reproducir lista
          </button>
          <button
            type="button"
            onClick={onEdit}
            title="Editar lista"
            aria-label="Editar lista"
            className={iconButton}
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Borrar lista"
            aria-label="Borrar lista"
            className={`${iconButton} hover:text-rose-400`}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>

      {list.items.length === 0 ? (
        smartRules ? (
          <EmptyState
            icon={<ListVideo className="size-7" />}
            title="Sin episodios ahora"
            description="Ninguna regla coincide ahora mismo. Cuando haya episodios nuevos que las cumplan, aparecerán aquí."
            action={
              <button
                type="button"
                onClick={onEdit}
                className="inline-flex items-center gap-2 rounded-lg border border-line-strong px-4 py-2 text-sm text-foreground transition hover:bg-surface-soft"
              >
                Editar las reglas
              </button>
            }
          />
        ) : (
          <EmptyState
            icon={<ListVideo className="size-7" />}
            title="Esta lista está vacía"
            description="Usa «A lista» en cualquier episodio para añadirlo."
            action={
              <Link
                to="/podcasts/suscripciones"
                className="inline-flex items-center gap-2 rounded-lg border border-line-strong px-4 py-2 text-sm text-foreground transition hover:bg-surface-soft"
              >
                Ir a mis suscripciones
              </Link>
            }
          />
        )
      ) : (
        <SortableEpisodeList
          key={orderKey}
          episodes={list.items}
          podcasts={podcasts}
          onReorder={onReorder}
          onRemove={smartRules ? undefined : onRemove}
          dragEnabled={!smartRules}
          removeLabel="Quitar de la lista"
        />
      )}
    </>
  );
}
