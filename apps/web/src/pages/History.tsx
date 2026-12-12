import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, History as HistoryIcon, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import type { HistoryEntry, Station } from "../lib/types.js";
import { api } from "../lib/api.js";

import { EmptyState } from "../components/EmptyState.js";
import { PageHeader } from "../components/PageHeader.js";
import { RowSkeleton, StationCardSkeleton } from "../components/Skeleton.js";
import { btnPrimary, btnRetry, btnSecondary } from "../components/uiClasses.js";
import { useAuthStore } from "../stores/auth.js";
import { usePlayerStore } from "../stores/player.js";
import { useViewModeStore } from "../stores/viewMode.js";
import { StationCard } from "../components/StationCard.js";
import { StationListItem } from "../components/StationListItem.js";

function dedupeStations(entries: HistoryEntry[]): { station: Station; playedAt: number }[] {
  const seen = new Set<string>();
  const out: { station: Station; playedAt: number }[] = [];
  for (const e of entries) {
    if (seen.has(e.station.id)) continue;
    seen.add(e.station.id);
    out.push({ station: e.station, playedAt: e.playedAt });
  }
  return out;
}

export function History() {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const viewMode = useViewModeStore((s) => s.viewMode);
  useEffect(() => {
    return usePlayerStore.subscribe((state, prev) => {
      if (state.isPlaying && !prev.isPlaying) {
        setTimeout(() => {
          void queryClient.invalidateQueries({ queryKey: ["history"] });
        }, 500);
      }
    });
  }, [queryClient]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["history"],
    queryFn: () => api.get<{ items: HistoryEntry[] }>("/history"),
    enabled: !!user,
  });

  const clearAll = async (): Promise<void> => {
    try {
      await api.delete<{ ok: true }>("/history");
      toast.success("Historial limpiado");
      void queryClient.invalidateQueries({ queryKey: ["history"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo limpiar el historial");
    }
  };

  const removeStationMutation = useMutation({
    mutationFn: (stationId: string) => api.delete<{ ok: true }>(`/history/${stationId}`),
    onSuccess: () => {
      toast.success("Emisora eliminada del historial");
      void queryClient.invalidateQueries({ queryKey: ["history"] });
    },
    onError: (err: Error) => {
      toast.error(err.message || "No se pudo eliminar la emisora");
    },
  });

  const stations = dedupeStations(data?.items ?? []);
  const latest = data?.items[0];

  return (
    <section className="flex flex-col gap-5">
      <PageHeader title="Tu historial" description="Lo último que has escuchado.">
        {stations.length ? (
          <button type="button" onClick={() => void clearAll()} className={btnSecondary}>
            <Trash2 className="size-4" />
            Limpiar
          </button>
        ) : null}
      </PageHeader>

      {isLoading ? (
        <div
          role="status"
          className={
            viewMode === "list" ? "flex flex-col gap-2" : "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
          }
        >
          <span className="sr-only">Cargando historial…</span>
          {Array.from({ length: viewMode === "list" ? 6 : 8 }, (_, index) =>
            viewMode === "list" ? <RowSkeleton key={index} /> : <StationCardSkeleton key={index} />,
          )}
        </div>
      ) : isError ? (
        <EmptyState
          variant="error"
          icon={<AlertCircle className="size-6" />}
          title="No se pudo cargar tu historial"
          description="Hubo un problema al recuperar lo que escuchaste. Inténtalo de nuevo."
          action={
            <button type="button" onClick={() => void refetch()} className={btnRetry}>
              Reintentar
            </button>
          }
        />
      ) : data && !data.items.length ? (
        <EmptyState
          icon={<HistoryIcon className="size-6" />}
          title="Todavía no has escuchado nada"
          description="Cuando reproduzcas una emisora, la registraremos aquí."
          action={
            <Link to="/explorar" className={btnPrimary}>
              Explorar emisoras
            </Link>
          }
        />
      ) : latest ? (
        <>
          {viewMode === "card" ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {stations.map(({ station, playedAt }) => (
                <div key={station.id} className="relative">
                  <StationCard station={station} playedAt={playedAt} />
                  <button
                    type="button"
                    onClick={() => removeStationMutation.mutate(station.id)}
                    disabled={removeStationMutation.isPending}
                    className="absolute right-14 top-2 z-10 flex size-9 items-center justify-center rounded-full bg-black/40 p-1 text-pine-100 backdrop-blur transition hover:bg-danger/80 hover:text-white disabled:opacity-50"
                    title="Eliminar del historial"
                    aria-label="Eliminar del historial"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {stations.map(({ station, playedAt }) => (
                <li key={station.id} className="flex items-center gap-2 rounded-lg border border-line bg-surface-raised p-2.5">
                  <div className="min-w-0 flex-1">
                    <StationListItem station={station} playedAt={playedAt} />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeStationMutation.mutate(station.id)}
                    disabled={removeStationMutation.isPending}
                    className="flex-shrink-0 rounded-lg p-2 text-soft transition hover:bg-danger/10 hover:text-danger-text disabled:opacity-50"
                    title="Eliminar del historial"
                    aria-label="Eliminar del historial"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}
    </section>
  );
}
