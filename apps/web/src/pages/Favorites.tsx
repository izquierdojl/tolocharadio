import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Heart, Trash2, GripVertical } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import type { FavoriteEntry } from "../lib/types.js";
import { api, reorderFavorites } from "../lib/api.js";
import { StationCard } from "../components/StationCard.js";
import { StationListItem } from "../components/StationListItem.js";
import { EmptyState } from "../components/EmptyState.js";
import { PageHeader } from "../components/PageHeader.js";
import { RowSkeleton, StationCardSkeleton } from "../components/Skeleton.js";
import { btnPrimary, btnRetry, btnSecondary } from "../components/uiClasses.js";
import { useAuthStore } from "../stores/auth.js";
import { useViewModeStore } from "../stores/viewMode.js";

const FAVORITES_KEY = ["favorites"] as const;

interface SortableCardProps {
  id: string;
  station: FavoriteEntry["station"];
  isEditing: boolean;
}

function SortableCard({ id, station, isEditing }: SortableCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style} className="relative">
      <StationCard station={station} isEditing={isEditing} />
      {isEditing && (
        <div className="drag-handle absolute bottom-0 left-0 right-0 rounded-b-2xl bg-surface-raised/80 fade-enter" {...attributes} {...listeners} aria-label={`Reordenar ${station.name}`}>
          <GripVertical className="size-5 text-muted" />
        </div>
      )}
    </div>
  );
}

interface SortableListItemProps {
  id: string;
  station: FavoriteEntry["station"];
  isEditing: boolean;
}

function SortableListItem({ id, station, isEditing }: SortableListItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  return (
    <li ref={setNodeRef} style={style} className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <StationListItem station={station} isEditing={isEditing} />
      </div>
      {isEditing && (
        <div className="drag-handle shrink-0 fade-enter" {...attributes} {...listeners} aria-label={`Reordenar ${station.name}`}>
          <GripVertical className="size-5 text-muted" />
        </div>
      )}
    </li>
  );
}

export function Favorites() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const viewMode = useViewModeStore((s) => s.viewMode);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["favorites"],
    queryFn: () => api.get<{ items: FavoriteEntry[] }>("/favorites"),
    enabled: !!user,
  });

  const items = data?.items ?? [];
  const total = items.length;

  const clearAll = async (): Promise<void> => {
    const ids = items.map((f) => f.station.id);
    try {
      await Promise.all(ids.map((id) => api.delete<{ ok: true }>(`/favorites/${encodeURIComponent(id)}`)));
      toast.success("Favoritos vaciados");
      void queryClient.invalidateQueries({ queryKey: ["favorites"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudieron eliminar los favoritos");
    }
  };

  const commitOrder = (next: FavoriteEntry[]): void => {
    const key = [...FAVORITES_KEY] as const;
    const prev = queryClient.getQueryData<{ items: FavoriteEntry[] }>(key);
    if (prev) {
      queryClient.setQueryData(key, { ...prev, items: next });
    }
    reorderFavorites(next.map((f) => f.station.id))
      .then(() => void queryClient.invalidateQueries({ queryKey: ["favorites"] }))
      .catch((err) => {
        if (prev) queryClient.setQueryData(key, prev);
        toast.error(err instanceof Error ? err.message : "No se pudo guardar el orden de los favoritos");
      });
  };

  const handleDragStart = (event: DragStartEvent): void => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent): void => {
    setActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((f) => f.station.id === active.id);
    const newIndex = items.findIndex((f) => f.station.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const next = arrayMove(items, oldIndex, newIndex);
    commitOrder(next);
  };

  const activeItem = activeId ? items.find((f) => f.station.id === activeId) : null;
  const ids = items.map((f) => f.station.id);

  return (
    <section className="flex flex-col gap-5">
      <PageHeader
        title="Tus favoritos"
        description="Las emisoras que has marcado para escucharlas cuando quieras."
      >
        {total ? (
          <>
            <button type="button" onClick={() => setIsEditing(!isEditing)} className={btnSecondary}>
              {isEditing ? "Listo" : "Editar"}
            </button>
            <button type="button" onClick={() => void clearAll()} className={btnSecondary}>
              <Trash2 className="size-4" />
              Vaciar
            </button>
          </>
        ) : null}
      </PageHeader>

      {isLoading ? (
        <div
          role="status"
          className={
            viewMode === "list" ? "flex flex-col gap-2" : "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
          }
        >
          <span className="sr-only">Cargando favoritos…</span>
          {Array.from({ length: viewMode === "list" ? 6 : 8 }, (_, index) =>
            viewMode === "list" ? <RowSkeleton key={index} /> : <StationCardSkeleton key={index} />,
          )}
        </div>
      ) : isError ? (
        <EmptyState
          variant="error"
          icon={<AlertCircle className="size-6" />}
          title="No se pudieron cargar tus favoritos"
          description="Hubo un problema al recuperar tu lista. Inténtalo de nuevo."
          action={
            <button type="button" onClick={() => void refetch()} className={btnRetry}>
              Reintentar
            </button>
          }
        />
      ) : !total ? (
        <EmptyState
          icon={<Heart className="size-6" />}
          title="Aún no tienes favoritos"
          description="Explora el catálogo y marca las emisoras que más te gusten para encontrarlas aquí."
          action={
            <Link to="/explorar" className={btnPrimary}>
              Explorar emisoras
            </Link>
          }
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={ids} strategy={viewMode === "card" ? rectSortingStrategy : verticalListSortingStrategy}>
            {viewMode === "card" ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {items.map((favorite) => (
                  <SortableCard
                    key={favorite.station.id}
                    id={favorite.station.id}
                    station={favorite.station}
                    isEditing={isEditing}
                  />
                ))}
              </div>
            ) : (
              <ul className="flex flex-col gap-2">
                {items.map((favorite) => (
                  <SortableListItem
                    key={favorite.station.id}
                    id={favorite.station.id}
                    station={favorite.station}
                    isEditing={isEditing}
                  />
                ))}
              </ul>
            )}
          </SortableContext>
          <DragOverlay>
            {activeItem ? (
              viewMode === "card" ? (
                <div className="opacity-90">
                  <StationCard station={activeItem.station} />
                </div>
              ) : (
                <div className="opacity-90">
                  <StationListItem station={activeItem.station} />
                </div>
              )
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {!isLoading && !isError && total ? (
        <p className="text-center text-xs text-faint">
          {isEditing
            ? "Arrastra el icono de agarre para reordenar tus favoritos. Pulsa Listo cuando termines."
            : "Arrastra una emisora para reordenar tus favoritos. Pulsa el corazón en cualquier emisora para quitarla de favoritos."
          }
        </p>
      ) : null}
    </section>
  );
}
