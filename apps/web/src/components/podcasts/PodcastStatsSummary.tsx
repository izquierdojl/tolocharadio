import { AlertTriangle, CheckCircle2, Clock3, Headphones, Percent, Podcast as PodcastIcon, Timer } from "lucide-react";
import { usePodcastStatsSummary } from "../../hooks/usePodcastStats.js";
import { EmptyState } from "../EmptyState.js";
import { Skeleton } from "../Skeleton.js";
import { btnRetry } from "../uiClasses.js";
import {
  formatCompletionRate,
  formatDurationMs,
  type PodcastStatsSummary as PodcastStatsSummaryData,
  type StatsRange,
} from "../../lib/stats.js";

interface SummaryCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
}

function SummaryCard({ icon, label, value, hint }: SummaryCardProps) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface-raised p-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-pine-800 text-ochre-300">
        {icon}
      </span>
      <div className="flex min-w-0 flex-col">
        <span className="text-xs text-muted">{label}</span>
        <span className="truncate text-lg font-semibold tabular-nums text-foreground" title={value}>{value}</span>
        {hint ? (
          <span className="truncate text-xs text-faint" title={hint}>
            {hint}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function PodcastStatsSummaryCards({ summary }: { summary: PodcastStatsSummaryData }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <SummaryCard
        icon={<Clock3 className="size-5" />}
        label="Tiempo escuchado"
        value={formatDurationMs(summary.totalMs)}
        hint="tiempo de contenido"
      />
      <SummaryCard
        icon={<PodcastIcon className="size-5" />}
        label="Podcasts"
        value={String(summary.podcastsCount)}
        hint="distintos en el periodo"
      />
      <SummaryCard
        icon={<Headphones className="size-5" />}
        label="Episodios empezados"
        value={String(summary.episodesStarted)}
        hint="con al menos 30 s"
      />
      <SummaryCard
        icon={<CheckCircle2 className="size-5" />}
        label="Episodios completados"
        value={String(summary.episodesCompleted)}
        hint="episodios únicos"
      />
      <SummaryCard
        icon={<Percent className="size-5" />}
        label="Tasa de finalización"
        value={formatCompletionRate(summary.completionRate)}
        hint="completados / empezados"
      />
      <SummaryCard
        icon={<Timer className="size-5" />}
        label="Media por episodio"
        value={formatDurationMs(summary.averageEpisodeMs)}
        hint="entre episodios empezados"
      />
    </div>
  );
}

export function PodcastStatsSummary({ range }: { range: StatsRange }) {
  const { data, isLoading, isError, refetch } = usePodcastStatsSummary(range);

  if (isLoading) {
    return (
      <div role="status">
        <span className="sr-only">Cargando resumen…</span>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <div
              key={index}
              className="flex items-center gap-3 rounded-2xl border border-line bg-surface-raised p-4"
            >
              <Skeleton className="size-11 shrink-0 rounded-xl" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyState
        variant="error"
        compact
        icon={<AlertTriangle className="size-6" />}
        title="No se pudo cargar el resumen de podcasts"
        description="Inténtalo de nuevo en unos segundos."
        action={
          <button type="button" onClick={() => void refetch()} className={btnRetry}>
            Reintentar
          </button>
        }
      />
    );
  }

  if (!data || (data.totalMs === 0 && data.episodesStarted === 0)) {
    return (
      <EmptyState
        compact
        icon={<PodcastIcon className="size-6" />}
        title="Aún no hay escuchas de podcasts en este periodo"
        description="Escucha algún episodio y aquí verás tu resumen."
      />
    );
  }

  return <PodcastStatsSummaryCards summary={data} />;
}
