interface SkeletonProps {
  className?: string;
}

/** Bloque de skeleton: reserva el espacio del contenido mientras carga. */
export function Skeleton({ className = "" }: SkeletonProps) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-surface-soft ${className}`} />;
}

/** Esqueleto de una tarjeta de emisora, con la misma estructura que `StationCard`. */
export function StationCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface-raised">
      <Skeleton className="aspect-video w-full rounded-none" />
      <div className="flex flex-col gap-2 p-3">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="mt-1 h-4 w-1/3" />
      </div>
    </div>
  );
}

/** Esqueleto de fila densa, con la misma estructura que las filas de lista. */
export function RowSkeleton() {
  return (
    <div aria-hidden="true" className="flex items-center gap-3 rounded-xl border border-line bg-surface-raised p-2.5">
      <Skeleton className="size-12 shrink-0 rounded-lg" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <Skeleton className="size-11 shrink-0 rounded-full" />
    </div>
  );
}
