import { useId, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useDialogFocusTrap } from "../../hooks/useDialogFocusTrap.js";
import { createPodcastShare, type PodcastShareTarget } from "../../lib/api.js";
import { formatEpisodeDate, formatEpisodeDuration } from "../../lib/podcastFormat.js";
import {
  DEFAULT_SHARE_EXPIRY_DAYS,
  SHARE_EXPIRY_DAYS,
  buildShareUrl,
  canShareWithSystem,
  copyShareUrl,
  shareWithSystem,
} from "../../lib/podcastShare.js";
import { btnPrimary, btnSecondary, inputClass, selectClass } from "../uiClasses.js";

export interface ShareDialogFormProps {
  days: number;
  onDaysChange: (days: number) => void;
  /** Posición del episodio en el reproductor; nula si no es el actual. */
  positionSec: number | null;
  startAtPosition: boolean;
  onStartAtPositionChange: (value: boolean) => void;
  pending: boolean;
  onCreate: () => void;
  onClose: () => void;
}

/// Primer paso: opciones del enlace.
export function ShareDialogForm({
  days,
  onDaysChange,
  positionSec,
  startAtPosition,
  onStartAtPositionChange,
  pending,
  onCreate,
  onClose,
}: ShareDialogFormProps) {
  return (
    <>
      <label className="flex items-center justify-between gap-3 text-sm text-foreground">
        Caduca en
        <select
          value={days}
          onChange={(event) => onDaysChange(Number(event.target.value))}
          className={selectClass}
        >
          {SHARE_EXPIRY_DAYS.map((option) => (
            <option key={option} value={option}>
              {option === 1 ? "1 día" : `${option} días`}
            </option>
          ))}
        </select>
      </label>
      {positionSec !== null ? (
        <label className="flex min-h-11 items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={startAtPosition}
            onChange={(event) => onStartAtPositionChange(event.target.checked)}
            className="size-4"
          />
          Empezar en {formatEpisodeDuration(positionSec)}
        </label>
      ) : null}
      <div className="mt-2 flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={pending} className={btnSecondary}>
          Cancelar
        </button>
        <button type="button" onClick={onCreate} disabled={pending} className={btnPrimary}>
          {pending ? "Creando…" : "Crear enlace"}
        </button>
      </div>
    </>
  );
}

export interface ShareDialogResultProps {
  url: string;
  expiresAt: number;
  canShare: boolean;
  copyFailed: boolean;
  onShare: () => void;
  onCopy: () => void;
  onClose: () => void;
}

/// Segundo paso: el enlace ya creado. El menú del sistema exige una pulsación propia.
export function ShareDialogResult({
  url,
  expiresAt,
  canShare,
  copyFailed,
  onShare,
  onCopy,
  onClose,
}: ShareDialogResultProps) {
  return (
    <>
      <input
        readOnly
        value={url}
        aria-label="Enlace para compartir"
        onFocus={(event) => event.target.select()}
        className={inputClass}
      />
      {copyFailed ? (
        <p role="alert" className="text-sm text-danger-text">
          No se pudo copiar. Selecciona el enlace y cópialo a mano.
        </p>
      ) : null}
      <p className="text-xs text-faint">
        Caduca el {formatEpisodeDate(expiresAt)}. Guárdalo ahora: no se volverá a mostrar. Puedes
        retirarlo desde tu perfil.
      </p>
      <div className="mt-2 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onClose} className={btnSecondary}>
          Cerrar
        </button>
        <button type="button" onClick={onCopy} className={canShare ? btnSecondary : btnPrimary}>
          <Copy className="size-4" />
          Copiar enlace
        </button>
        {canShare ? (
          <button type="button" onClick={onShare} className={btnPrimary}>
            <Share2 className="size-4" />
            Compartir…
          </button>
        ) : null}
      </div>
    </>
  );
}

export function ShareScopeNotice({ kind }: { kind: "episode" | "podcast" }) {
  return (
    <p className="text-sm text-muted">
      Cualquiera con el enlace podrá escuchar{" "}
      {kind === "episode" ? "este episodio" : "este podcast y sus episodios"} sin cuenta, hasta que
      caduque o lo retires.
    </p>
  );
}

interface ShareDialogProps {
  target: PodcastShareTarget;
  title: string;
  positionSec: number | null;
  onClose: () => void;
}

/// Crea un enlace compartido. Se monta solo cuando está abierto.
export function ShareDialog({ target, title, positionSec, onClose }: ShareDialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const [days, setDays] = useState<number>(DEFAULT_SHARE_EXPIRY_DAYS);
  const [startAtPosition, setStartAtPosition] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const kind = "episodeId" in target ? "episode" : "podcast";

  const create = useMutation({
    mutationFn: () => createPodcastShare(target, days),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["podcast-shares"] }),
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : "No se pudo crear el enlace"),
  });

  const close = (): void => {
    if (!create.isPending) onClose();
  };
  useDialogFocusTrap(panelRef, true, close);

  const url = create.data
    ? buildShareUrl(window.location.origin, create.data.path, startAtPosition ? positionSec : null)
    : null;

  const handleCopy = async (): Promise<void> => {
    if (!url) return;
    const copied = await copyShareUrl(navigator, url);
    setCopyFailed(!copied);
    if (copied) toast.success("Enlace copiado");
  };

  const handleShare = async (): Promise<void> => {
    if (!url) return;
    if ((await shareWithSystem(navigator, { title, url })) === "failed") {
      toast.error("No se pudo abrir el menú de compartir. Copia el enlace");
    }
  };

  return (
    <div
      data-share-dialog=""
      className="fade-enter fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        ref={panelRef}
        className="dialog-pop-enter flex max-h-[92dvh] w-full max-w-sm flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-surface-raised p-5 shadow-lg"
      >
        <h2 id={titleId} className="text-lg font-semibold text-foreground">
          {kind === "episode" ? "Compartir episodio" : "Compartir podcast"}
        </h2>
        <p className="truncate text-sm font-medium text-soft" title={title}>
          {title}
        </p>
        <ShareScopeNotice kind={kind} />
        {url && create.data ? (
          <ShareDialogResult
            url={url}
            expiresAt={create.data.share.expiresAt}
            canShare={canShareWithSystem(navigator)}
            copyFailed={copyFailed}
            onShare={() => void handleShare()}
            onCopy={() => void handleCopy()}
            onClose={close}
          />
        ) : (
          <ShareDialogForm
            days={days}
            onDaysChange={setDays}
            positionSec={positionSec}
            startAtPosition={startAtPosition}
            onStartAtPositionChange={setStartAtPosition}
            pending={create.isPending}
            onCreate={() => create.mutate()}
            onClose={close}
          />
        )}
      </div>
    </div>
  );
}
