import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { fetchPodcastShares, revokePodcastShare } from "../../lib/api.js";
import { formatEpisodeDate } from "../../lib/podcastFormat.js";
import type { PodcastShare } from "../../lib/types.js";
import { ConfirmDialog } from "../ConfirmDialog.js";
import { btnRetry } from "../uiClasses.js";

const QUERY_KEY = ["podcast-shares"];

interface SharedLinksViewProps {
  /** Indefinido mientras carga. */
  items: PodcastShare[] | undefined;
  failed: boolean;
  onRetry: () => void;
  onRevoke: (share: PodcastShare) => void;
}

export function SharedLinksView({ items, failed, onRetry, onRevoke }: SharedLinksViewProps) {
  return (
    <section
      aria-labelledby="shared-links-title"
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5"
    >
      <div className="flex flex-col gap-1">
        <h2 id="shared-links-title" className="font-semibold text-foreground">
          Enlaces compartidos
        </h2>
        <p className="text-sm text-muted">
          Cualquiera con uno de estos enlaces puede escuchar su contenido sin cuenta.
        </p>
      </div>
      {failed ? (
        <div role="alert" className="flex flex-col items-start gap-3 text-sm text-danger-text">
          No se pudieron cargar los enlaces.
          <button type="button" onClick={onRetry} className={btnRetry}>
            Reintentar
          </button>
        </div>
      ) : !items ? (
        <p role="status" className="text-sm text-faint">
          Cargando enlaces…
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted">No tienes enlaces activos.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {items.map((share) => {
            const title = share.episodeTitle ?? share.podcastTitle;
            return (
              <li
                key={share.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground" title={title}>
                    {title}
                  </p>
                  <p className="text-xs text-muted">
                    {share.kind === "episode" ? `Episodio de ${share.podcastTitle}` : "Podcast"} ·
                    Caduca el {formatEpisodeDate(share.expiresAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRevoke(share)}
                  aria-label={`Retirar el enlace a ${title}`}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm text-danger-text transition hover:bg-danger/10"
                >
                  <Trash2 className="size-4" />
                  Retirar
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/// Enlaces vigentes del usuario, con retirada confirmada.
export function SharedLinksSection() {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<PodcastShare | null>(null);
  const shares = useQuery({ queryKey: QUERY_KEY, queryFn: fetchPodcastShares });

  const revoke = useMutation({
    mutationFn: (share: PodcastShare) => revokePodcastShare(share.id),
    onSuccess: () => toast.success("Enlace retirado"),
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "No se pudo retirar el enlace"),
    onSettled: () => {
      setSelected(null);
      return queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });

  return (
    <>
      <SharedLinksView
        items={shares.data?.items}
        failed={shares.isError}
        onRetry={() => void shares.refetch()}
        onRevoke={setSelected}
      />
      <ConfirmDialog
        open={selected !== null}
        title="¿Retirar el enlace?"
        description={`Quien tenga el enlace a «${selected?.episodeTitle ?? selected?.podcastTitle ?? ""}» dejará de poder abrirlo. No se puede deshacer.`}
        confirmLabel="Retirar"
        destructive
        pending={revoke.isPending}
        onConfirm={() => {
          if (selected) revoke.mutate(selected);
        }}
        onCancel={() => setSelected(null)}
      />
    </>
  );
}
