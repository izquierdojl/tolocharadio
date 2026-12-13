import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useStatsTimeline } from "../../hooks/useStats.js";
import {
  TOOLTIP_STYLE,
  formatAxisDuration,
  formatBucketLabel,
  formatDurationMs,
  formatFullDay,
  type StatsRange,
  type StatsTimelineEntry,
  type TimelineGranularity,
} from "../../lib/stats.js";
import { SectionCard } from "./SectionCard.js";

interface TimelineChartViewProps {
  items: StatsTimelineEntry[];
  granularity: TimelineGranularity;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  title?: string;
  description?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  seriesName?: string;
}

/// Grafico de evolucion temporal compartido por radio y podcasts.
export function TimelineChartView({
  items,
  granularity,
  isLoading,
  isError,
  onRetry,
  title = "Evolución",
  description = "Tiempo escuchado por día, semana o mes.",
  emptyTitle = "Sin actividad en este periodo",
  emptyDescription = "Cuando escuches alguna emisora, aquí verás tu evolución.",
  seriesName = "Escucha",
}: TimelineChartViewProps) {
  const chartData = items.map((item) => ({
    ...item,
    label: formatBucketLabel(item.bucket, granularity),
  }));
  const isEmpty = !isLoading && !isError && items.every((item) => item.totalMs === 0);
  const peak = items.reduce<StatsTimelineEntry | undefined>(
    (best, item) => (!best || item.totalMs > best.totalMs ? item : best),
    undefined,
  );
  const withListening = items.filter((item) => item.totalMs > 0);
  const minimum = withListening.reduce<StatsTimelineEntry | undefined>(
    (worst, item) => (!worst || item.totalMs < worst.totalMs ? item : worst),
    undefined,
  );
  const recent = items[items.length - 1];
  const totalMs = items.reduce((acc, item) => acc + item.totalMs, 0);

  return (
    <SectionCard
      title={title}
      description={description}
      isLoading={isLoading}
      isError={isError}
      isEmpty={isEmpty}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      onRetry={onRetry}
    >
      <>
        <div className="h-64 w-full" role="img" aria-label="Evolución de la escucha">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
            <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              axisLine={{ stroke: "var(--line)" }}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(value: number) => formatAxisDuration(value)}
              width={56}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              labelFormatter={(_label, payload) => {
                const bucket = (payload?.[0]?.payload as { bucket?: string } | undefined)?.bucket;
                return bucket ? formatFullDay(bucket) : String(_label);
              }}
              formatter={(value) => [formatDurationMs(Number(value)), seriesName]}
            />
            <Area
              type="monotone"
              dataKey="totalMs"
              name={seriesName}
              stroke="var(--chart-1)"
              fill="var(--chart-1)"
              fillOpacity={0.28}
              strokeWidth={2}
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
        </div>
        <ul className="flex flex-col gap-1.5">
          {peak ? (
            <li className="flex items-baseline justify-between gap-2 text-sm">
              <span
                className="truncate text-foreground"
                title={`Máximo: ${formatBucketLabel(peak.bucket, granularity)}`}
              >
                Máximo: {formatBucketLabel(peak.bucket, granularity)}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-muted">{formatDurationMs(peak.totalMs)}</span>
            </li>
          ) : null}
          {minimum && peak && minimum.bucket !== peak.bucket ? (
            <li className="flex items-baseline justify-between gap-2 text-sm">
              <span
                className="truncate text-foreground"
                title={`Mínimo con escucha: ${formatBucketLabel(minimum.bucket, granularity)}`}
              >
                Mínimo con escucha: {formatBucketLabel(minimum.bucket, granularity)}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-muted">{formatDurationMs(minimum.totalMs)}</span>
            </li>
          ) : null}
          {recent && items.length > 1 ? (
            <li className="flex items-baseline justify-between gap-2 text-sm">
              <span
                className="truncate text-foreground"
                title={`Último periodo: ${formatBucketLabel(recent.bucket, granularity)}`}
              >
                Último periodo: {formatBucketLabel(recent.bucket, granularity)}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-muted">{formatDurationMs(recent.totalMs)}</span>
            </li>
          ) : null}
          <li className="flex items-baseline justify-between gap-2 text-sm">
            <span className="truncate text-foreground" title="Total del periodo">
              Total del periodo
            </span>
            <span className="shrink-0 text-xs tabular-nums text-muted">{formatDurationMs(totalMs)}</span>
          </li>
        </ul>
      </>
    </SectionCard>
  );
}

interface TimelineChartProps {
  range: StatsRange;
  granularity: TimelineGranularity;
}

export function TimelineChart({ range, granularity }: TimelineChartProps) {
  const { data, isLoading, isError, refetch } = useStatsTimeline(range, granularity);
  return (
    <TimelineChartView
      items={data?.items ?? []}
      granularity={granularity}
      isLoading={isLoading}
      isError={isError}
      onRetry={() => void refetch()}
    />
  );
}
