import { useState } from "react";
import { createPortal } from "react-dom";
import { Share2 } from "lucide-react";
import { usePodcastSharingEnabled } from "../../hooks/usePodcastSharingEnabled.js";
import type { PodcastShareTarget } from "../../lib/api.js";
import { ShareDialog } from "./ShareDialog.js";

interface ShareButtonProps {
  target: PodcastShareTarget;
  /** Título del episodio o podcast. */
  title: string;
  /** Posición actual si el episodio está en el reproductor. */
  positionSec?: number | null;
  className: string;
}

export function ShareButton({ target, title, positionSec = null, className }: ShareButtonProps) {
  const enabled = usePodcastSharingEnabled();
  // La posición se fija al abrir, para que no avance mientras se elige.
  const [opened, setOpened] = useState<{ positionSec: number | null } | null>(null);

  if (!enabled) return null;

  return (
    <>
      <button
        type="button"
        onClick={() =>
          setOpened({
            positionSec:
              positionSec !== null && positionSec >= 1 ? Math.floor(positionSec) : null,
          })
        }
        aria-label={`Compartir ${title}`}
        className={className}
      >
        <Share2 className="size-4" />
        Compartir
      </button>
      {opened
        ? createPortal(
            <ShareDialog
              target={target}
              title={title}
              positionSec={opened.positionSec}
              onClose={() => setOpened(null)}
            />,
            document.body,
          )
        : null}
    </>
  );
}
