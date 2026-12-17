import { useState, type CSSProperties, type ReactNode, type Ref } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  AudioLines,
  GripVertical,
  ListMusic,
  Pause,
  Play,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { formatEpisodeDate, formatEpisodeDuration } from "../../lib/podcastFormat.js";
import { EmptyState } from "../EmptyState.js";
import { applyQueueOrder } from "../../lib/podcastQueue.js";
import type { PodcastEpisode, PodcastQueue, PodcastSummary } from "../../lib/types.js";
import { useEpisodeDetailStore } from "../../stores/episodeDetail.js";
import { EpisodeDownloadButton } from "./EpisodeDownloadButton.js";
import { EpisodeFavoriteButton } from "./EpisodeFavoriteButton.js";
import { PodcastCover } from "./PodcastCover.js";
import { useEpisodeFavorite } from "./useEpisodeFavorite.js";
import { useEpisodePlayback } from "./useEpisodePlayback.js";

interface QueueRowProps {
  episode: PodcastEpisode;
  podcast: PodcastSummary | undefined;
  /** Controles previos a la portada: asa y posición, o el distintivo del actual. */
  leading: ReactNode;
  /** Sin `onRemove` no se muestra el botón de quitar (listas inteligentes). */
  onRemove?: (episodeId: number) => void;
  removeLabel?: string;
  /** Muestra la fecha de publicación entre el podcast y la duración. */
  showPublishedDate?: boolean;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<HTMLLIElement>;
}

function QueueRow({
  episode,
  podcast,
  leading,
  onRemove,
  removeLabel = "Quitar de la cola",
  showPublishedDate = false,
  className = "border-line",
  style,
  ref,
}: QueueRowProps) {
  const openDetail = useEpisodeDetailStore((s) => s.open);
  const playback = useEpisodePlayback(episode, podcast ?? null);
  const published = showPublishedDate ? formatEpisodeDate(episode.publishedAt) : null;
  const duration = formatEpisodeDuration(episode.durationSec);
  const meta = [podcast?.title ?? "Podcast", published, duration].filter(
    (part): part is string => Boolean(part),
  );
  const metaText = meta.join(" · ");
  const favorite = useEpisodeFavorite({
    episodeId: episode.id,
    isFavorite: Boolean(episode.isFavorite),
  });

  const openEpisodeDetail = (trigger?: HTMLElement): void => {
    if (podcast) openDetail(episode, podcast, trigger ?? null);
  };

  return (
    <li
      ref={ref}
      style={style}
      className={`flex items-center gap-2 rounded-xl border bg-surface-raised p-2.5 ${className}`}
    >
      {leading}
      <div className="size-10 shrink-0 overflow-hidden rounded-lg bg-surface-soft">
        <PodcastCover src={episode.imageUrl ?? podcast?.imageUrl} name={podcast?.title ?? episode.title} alt="" className="size-full" />
      </div>
      <div
        className="min-w-0 flex-1 cursor-pointer"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("button, a, input, select, textarea")) return;
          const titleButton = event.currentTarget.querySelector<HTMLButtonElement>("button");
          openEpisodeDetail(titleButton ?? undefined);
        }}
      >
        {podcast ? (
          <button
            type="button"
            onClick={(event) => openEpisodeDetail(event.currentTarget)}
            title={episode.title}
            className="block w-full truncate text-left text-sm font-medium text-foreground hover:underline"
          >
            {episode.title}
          </button>
        ) : (
          <p className="truncate text-sm font-medium text-foreground" title={episode.title}>
            {episode.title}
          </p>
        )}
        <p
          className="truncate text-xs tabular-nums text-muted"
          title={metaText}
        >
          {metaText}
        </p>
      </div>
      <button
        type="button"
        onClick={playback.handlePlay}
        disabled={!podcast}
        title={playback.playTitle}
        aria-label={playback.playTitle}
        className="inline-flex size-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-soft hover:text-foreground disabled:opacity-40"
      >
        {playback.isFailed ? (
          <RotateCcw className="size-4" />
        ) : playback.isPlaying ? (
          <Pause className="size-4" />
        ) : (
          <Play className="size-4" />
        )}
      </button>
      <EpisodeDownloadButton episodeId={episode.id} episodeTitle={episode.title} />
      <EpisodeFavoriteButton
        isFavorite={favorite.isFavorite}
        pending={favorite.pending}
        onToggle={favorite.toggle}
      />
      {onRemove ? (
        <button
          type="button"
          onClick={() => onRemove(episode.id)}
          title={removeLabel}
          aria-label={removeLabel}
          className="inline-flex size-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface-soft hover:text-danger-text"
        >
          <Trash2 className="size-4" />
        </button>
      ) : null}
    </li>
  );
}

interface SortableQueueItemProps {
  episode: PodcastEpisode;
  podcast: PodcastSummary | undefined;
  index: number;
  onRemove?: (episodeId: number) => void;
  dragEnabled: boolean;
  removeLabel?: string;
  showPublishedDate?: boolean;
}

function SortableQueueItem({
  episode,
  podcast,
  index,
  onRemove,
  dragEnabled,
  removeLabel,
  showPublishedDate = false,
}: SortableQueueItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: episode.id,
  });

  return (
    <QueueRow
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`border-line ${isDragging ? "opacity-70" : ""}`}
      episode={episode}
      podcast={podcast}
      onRemove={onRemove}
      removeLabel={removeLabel}
      showPublishedDate={showPublishedDate}
      leading={
        <>
          {dragEnabled ? (
            <button
              type="button"
              {...attributes}
              {...listeners}
              title="Reordenar"
              aria-label={`Reordenar ${episode.title}`}
              className="drag-handle cursor-grab touch-none rounded-lg text-faint hover:bg-surface-soft hover:text-foreground"
            >
              <GripVertical className="size-4" />
            </button>
          ) : (
            <span className="rounded-lg p-1 text-faint/50" aria-hidden="true">
              <GripVertical className="size-4" />
            </span>
          )}
          <span className="w-5 shrink-0 text-center text-xs text-faint">{index + 1}</span>
        </>
      }
    />
  );
}

interface SortableEpisodeListProps {
  episodes: PodcastEpisode[];
  podcasts: Map<number, PodcastSummary>;
  onReorder: (episodeIds: number[]) => void;
  /** Sin `onRemove` las filas no ofrecen quitar (listas inteligentes). */
  onRemove?: (episodeId: number) => void;
  dragEnabled?: boolean;
  removeLabel?: string;
  showPublishedDate?: boolean;
}

/// Episodios reordenables arrastrando. Conserva el orden local mientras se
/// confirma en el servidor: quien la usa la remonta (`key`) para descartarlo.
export function SortableEpisodeList({
  episodes,
  podcasts,
  onReorder,
  onRemove,
  dragEnabled = true,
  removeLabel,
  showPublishedDate = false,
}: SortableEpisodeListProps) {
  const [order, setOrder] = useState(() => episodes.map((item) => item.id));
  const items = applyQueueOrder(episodes, order);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent): void => {
    if (!dragEnabled) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const nextOrder = arrayMove(items, oldIndex, newIndex).map((item) => item.id);
    setOrder(nextOrder);
    onReorder(nextOrder);
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
        <ul className="flex flex-col gap-2">
          {items.map((episode, index) => (
            <SortableQueueItem
              key={episode.id}
              episode={episode}
              podcast={podcasts.get(episode.podcastId)}
              index={index}
              onRemove={onRemove}
              dragEnabled={dragEnabled}
              removeLabel={removeLabel}
              showPublishedDate={showPublishedDate}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

interface QueuePanelProps {
  queue: PodcastQueue;
  podcasts: Map<number, PodcastSummary>;
  onReorder: (episodeIds: number[]) => void;
  onRemove: (episodeId: number) => void;
  onRemoveCurrent: (episodeId: number) => void;
  /** Falso mientras se filtra por título: arrastrar con episodios ocultos alteraría el orden real. */
  reorderEnabled?: boolean;
}

export function QueuePanel(props: QueuePanelProps) {
  // La clave por revisión reinicia el orden local cuando el servidor confirma cambios.
  return <QueuePanelList key={props.queue.revision} {...props} />;
}

function QueuePanelList({
  queue,
  podcasts,
  onReorder,
  onRemove,
  onRemoveCurrent,
  reorderEnabled = true,
}: QueuePanelProps) {
  const { current, items } = queue;

  if (!current && items.length === 0) {
    return (
      <EmptyNotice
        title="Tu cola está vacía"
        description="Añade episodios desde cualquier podcast para escucharlos seguidos."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {current ? (
        <section className="flex flex-col gap-2" aria-labelledby="cola-en-reproduccion">
          <h2 id="cola-en-reproduccion" className="text-sm font-semibold text-soft">
            En reproducción
          </h2>
          <ul>
            <QueueRow
              episode={current}
              podcast={podcasts.get(current.podcastId)}
              onRemove={onRemoveCurrent}
              className="border-ochre-500/50"
              leading={
                <span className="flex w-13 shrink-0 justify-center text-brand" aria-hidden="true">
                  <AudioLines className="size-4" />
                </span>
              }
            />
          </ul>
        </section>
      ) : null}

      {items.length > 0 ? (
        <section className="flex flex-col gap-2" aria-labelledby="cola-a-continuacion">
          <h2 id="cola-a-continuacion" className="text-sm font-semibold text-soft">
            A continuación
          </h2>
          <SortableEpisodeList
            episodes={items}
            podcasts={podcasts}
            onReorder={onReorder}
            onRemove={onRemove}
            dragEnabled={reorderEnabled}
          />
        </section>
      ) : reorderEnabled ? (
        <EmptyNotice
          title="No hay más episodios en cola"
          description="Añade episodios para seguir escuchando cuando termine este."
        />
      ) : null}
    </div>
  );
}

function EmptyNotice({ title, description }: { title: string; description: string }) {
  return <EmptyState icon={<ListMusic className="size-7" />} title={title} description={description} />;
}
