import { Clock3, Disc3, Flame, TriangleAlert } from "lucide-react";
import { useStatsTimeline, useStatsTop } from "../../hooks/useStats.js";
import {
  formatDurationMs,
  formatFullDay,
  type StatsRange,
} from "../../lib/stats.js";
import { EmptyState } from "../EmptyState.js";
import { Skeleton } from "../Skeleton.js";
import { btnRetry } from "../uiClasses.js";

interface StatsSummaryProps {
  range: StatsRange;
}

function Card({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface-raised p-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-pine-800 text-ochre-300">
        {icon}
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="text-xs text-muted">{label}</span>
        <span className="truncate text-lg font-semibold tabular-nums text-foreground" title={value}>{value}</span>
        {hint ? <span className="truncate text-xs text-faint" title={hint}>{hint}</span> : null}
      </div>
    </div>
  );
}

export function StatsSummary({ range }: StatsSummaryProps) {
  const top = useStatsTop(range, 1);
  const timeline = useStatsTimeline(range, "day");
  const isLoading = top.isLoading || timeline.isLoading;
  const isError = top.isError || timeline.isError;

  if (isLoading) {
    return (
      <div role="status">
        <span className="sr-only">Cargando resumen…</span>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      </div>
    );
  }
  if (isError) {
    return (
      <EmptyState
        variant="error"
        compact
        icon={<TriangleAlert className="size-6" />}
        title="No se pudo cargar el resumen."
        description="Hubo un problema al recuperar tus estadísticas. Inténtalo de nuevo."
        action={
          <button
            type="button"
            onClick={() => {
              void top.refetch();
              void timeline.refetch();
            }}
            className={btnRetry}
          >
            Reintentar
          </button>
        }
      />
    );
  }

  const totalMs = (timeline.data?.items ?? []).reduce((acc, item) => acc + item.totalMs, 0);
  const best = top.data?.items[0];
  const peak = [...(timeline.data?.items ?? [])].sort((a, b) => b.totalMs - a.totalMs)[0];

  if (!best || totalMs <= 0) {
    return (
      <EmptyState
        compact
        icon={<Clock3 className="size-6" />}
        title="Todavía no hay escucha en este periodo."
        description="Reproduce una emisora y vuelve aquí."
      />
    );
  }

  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <Card
        icon={<Clock3 className="size-5" />}
        label="Tiempo total"
        value={formatDurationMs(totalMs)}
        hint="Datos aproximados"
      />
      <Card
        icon={<Disc3 className="size-5" />}
        label="Tu emisora destacada"
        value={best.station.name}
        hint={formatDurationMs(best.totalMs)}
      />
      <Card
        icon={<Flame className="size-5" />}
        label="Día con más escucha"
        value={peak ? formatFullDay(peak.bucket) : "—"}
        hint={peak ? formatDurationMs(peak.totalMs) : undefined}
      />
    </dl>
  );
}
