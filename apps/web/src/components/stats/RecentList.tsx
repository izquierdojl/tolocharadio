import { Radio } from "lucide-react";
import { useStatsRecent } from "../../hooks/useStats.js";
import { formatAbsoluteDate, timeAgo } from "../../lib/time.js";
import { formatDurationMs } from "../../lib/stats.js";
import { SectionCard } from "./SectionCard.js";

export function RecentList() {
  const { data, isLoading, isError, refetch } = useStatsRecent(20);
  const items = data?.items ?? [];
  const maxMs = Math.max(1, ...items.map((item) => item.durationMs));

  return (
    <SectionCard
      title="Escuchas recientes"
      description="Tus últimas sesiones con su duración."
      isLoading={isLoading}
      isError={isError}
      isEmpty={!isLoading && !isError && items.length === 0}
      emptyTitle="Todavía no hay escuchas"
      emptyDescription="Cuando reproduzcas una emisora, la registraremos aquí con su duración."
      errorTitle="No se pudieron cargar tus escuchas"
      errorDescription="Hubo un problema al recuperar tus escuchas recientes. Inténtalo de nuevo."
      onRetry={() => void refetch()}
    >
      <ul className="flex flex-col gap-2">
        {items.map((item, index) => (
          <li
            key={`${item.station.id}-${item.startedAt}-${index}`}
            className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3"
          >
            {item.station.favicon ? (
              <img
                src={item.station.favicon}
                alt=""
                loading="lazy"
                className="size-10 shrink-0 rounded-lg border border-line object-cover"
              />
            ) : (
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-pine-800 text-pine-300">
                <Radio className="size-5" />
              </span>
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-sm font-medium text-foreground" title={item.station.name}>{item.station.name}</span>
                <span className="shrink-0 text-xs text-muted">{formatDurationMs(item.durationMs)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span title={formatAbsoluteDate(item.startedAt)} className="truncate text-xs text-faint">
                  {timeAgo(item.startedAt)} · {formatAbsoluteDate(item.startedAt)}
                </span>
              </div>
              <div
                className="h-1 overflow-hidden rounded-full bg-surface-soft"
                role="progressbar"
                aria-valuenow={Math.round((item.durationMs / maxMs) * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${item.station.name}: ${formatDurationMs(item.durationMs)}`}
              >
                <div
                  className="h-full rounded-full bg-pine-400"
                  style={{ width: `${Math.max(4, (item.durationMs / maxMs) * 100)}%` }}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
