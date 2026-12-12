import type { ReactNode } from "react";
import { BarChart3, TriangleAlert } from "lucide-react";
import { EmptyState } from "../EmptyState.js";
import { Skeleton } from "../Skeleton.js";
import { btnRetry } from "../uiClasses.js";

interface SectionCardProps {
  title: string;
  description?: string;
  isLoading: boolean;
  isError: boolean;
  isEmpty: boolean;
  emptyTitle: string;
  emptyDescription: string;
  errorTitle?: string;
  errorDescription?: string;
  onRetry: () => void;
  children: ReactNode;
}

export function SectionCard({
  title,
  description,
  isLoading,
  isError,
  isEmpty,
  emptyTitle,
  emptyDescription,
  errorTitle = "No se pudieron cargar estos datos",
  errorDescription = "Hubo un problema al recuperar tus estadísticas. Inténtalo de nuevo.",
  onRetry,
  children,
}: SectionCardProps) {
  return (
    <section
      aria-label={title}
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-5"
    >
      <div className="flex flex-col gap-1">
        <h2 className="font-semibold text-foreground">{title}</h2>
        {description ? <p className="text-sm text-muted">{description}</p> : null}
      </div>
      {isLoading ? (
        <div role="status">
          <span className="sr-only">Cargando…</span>
          <Skeleton className="h-64 w-full" />
        </div>
      ) : isError ? (
        <EmptyState
          variant="error"
          compact
          icon={<TriangleAlert className="size-6" />}
          title={errorTitle}
          description={errorDescription}
          action={
            <button type="button" onClick={onRetry} className={btnRetry}>
              Reintentar
            </button>
          }
        />
      ) : isEmpty ? (
        <EmptyState
          compact
          icon={<BarChart3 className="size-6" />}
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : (
        children
      )}
    </section>
  );
}
