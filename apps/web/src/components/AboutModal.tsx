import { useEffect, useRef, useState } from "react";
import { ExternalLink, X } from "lucide-react";
import { useDialogFocusTrap } from "../hooks/useDialogFocusTrap.js";
import { useVersionCheck } from "../hooks/useVersionCheck.js";
import { usePwaUpdate } from "../hooks/usePwaUpdate.js";
import { isDesktop, onShellVersion } from "../lib/desktop.js";
import { resolveUpdateNotice } from "../lib/updateNotice.js";

const GITHUB_URL = "https://www.github.com/izquierdojl/tolocharadio";
const ANDROID_REPO_URL = "https://www.github.com/izquierdojl/tolocharadio-android";

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export function AboutModal({ open, onClose }: AboutModalProps) {
  const { current, latest, hasUpdate, releaseUrl } = useVersionCheck();
  const { swWaiting, applySwUpdate } = usePwaUpdate();
  const desktop = isDesktop();
  const notice = resolveUpdateNotice({
    githubHasUpdate: !desktop && hasUpdate,
    swWaiting: !desktop && swWaiting,
  });
  const [shellVersion, setShellVersion] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!desktop) return;
    return onShellVersion(setShellVersion);
  }, [desktop]);

  useDialogFocusTrap(dialogRef, open, onClose);

  if (!open) return null;

  return (
    <div
      className="fade-enter fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-sm flex-col overflow-hidden rounded-2xl border border-line bg-surface-raised shadow-lg"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-4">
          <h2 id="about-modal-title" className="text-lg font-semibold text-foreground">
            Acerca de ToloChaRadio
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex size-11 items-center justify-center rounded-lg text-muted transition hover:bg-surface-soft hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="min-h-0 space-y-4 overflow-y-auto px-5 py-5">
          <p className="text-sm text-muted">
            Reproductor de radio web personal con API interna.
          </p>

          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted">Versión</span>
              <span className="font-medium text-foreground">v{current}</span>
            </div>

            {desktop && shellVersion ? (
              <div className="flex items-center justify-between">
                <span className="text-muted">Cliente de escritorio</span>
                <span className="font-medium text-foreground">v{shellVersion}</span>
              </div>
            ) : null}

            {notice.show ? (
              <div className="flex items-center justify-between">
                <span className="text-muted">Actualización</span>
                {notice.source === "sw" ? (
                  <button
                    type="button"
                    onClick={applySwUpdate}
                    title="Hay nueva versión — Recargar"
                    className="inline-flex items-center gap-1 font-medium text-brand transition hover:underline"
                  >
                    Recargar ahora
                  </button>
                ) : latest && releaseUrl ? (
                  <a
                    href={releaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-brand transition hover:underline"
                  >
                    v{latest}
                    <ExternalLink className="size-3" />
                  </a>
                ) : null}
              </div>
            ) : null}

            <div className="flex items-center justify-between">
              <span className="text-muted">Repositorio</span>
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-foreground transition hover:text-brand"
              >
                GitHub
                <ExternalLink className="size-3" />
              </a>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-muted">Cliente Android</span>
              <a
                href={ANDROID_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-foreground transition hover:text-brand"
              >
                GitHub
                <ExternalLink className="size-3" />
              </a>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-muted">Licencia</span>
              <span className="font-medium text-foreground">MIT</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
