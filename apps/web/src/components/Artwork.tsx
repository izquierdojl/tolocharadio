import { useState, type ReactNode } from "react";
import { isSafeImageUrl, resolveArtwork } from "../lib/artwork.js";
import { monogramInitials, monogramTone } from "../lib/monogram.js";

interface ArtworkProps {
  /** URL de la imagen; si falta, no es http(s) o no carga, se muestra el monograma. */
  src: string | null | undefined;
  /** Nombre del que salen las iniciales y el tono del monograma. */
  name?: string | null;
  alt?: string;
  /** Clases de tamaño/forma; se aplican tanto a la imagen como al monograma. */
  className?: string;
  /** Clases solo para la imagen (p. ej. relleno o transiciones). */
  imgClassName?: string;
  fit?: "cover" | "contain";
  /** Sobre la isla oscura del reproductor: tonos oscuros en ambos temas. */
  island?: boolean;
  /** Icono cuando el nombre no da iniciales. */
  icon?: ReactNode;
  /**
   * `false` en miniaturas cubiertas siempre por otro control (p. ej. el botón de
   * reproducir): solo el tono, sin iniciales ni icono que choquen con él.
   */
  showInitials?: boolean;
  /** Se invoca además de activar el respaldo cuando la imagen falla. */
  onError?: () => void;
}

/// Imagen de emisora/podcast/episodio con carga diferida, sin referrer y monograma de respaldo.
export function Artwork({
  src,
  name,
  alt = "",
  className = "",
  imgClassName = "",
  fit = "cover",
  island = false,
  icon,
  showInitials = true,
  onError,
}: ArtworkProps) {
  // Se guarda la URL fallida (no un booleano) para reintentar al cambiar de imagen.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (resolveArtwork(src, failedSrc) === "image" && isSafeImageUrl(src)) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => {
          setFailedSrc(src);
          onError?.();
        }}
        className={`${fit === "contain" ? "object-contain" : "object-cover"} ${className} ${imgClassName}`}
      />
    );
  }

  const label = name ?? "";
  const initials = monogramInitials(label);
  const a11y = alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true as const };

  return (
    <span
      {...a11y}
      data-monogram=""
      className={`flex items-center justify-center overflow-hidden [container-type:size] ${island ? "tone-island" : ""} ${className}`}
      style={{ backgroundColor: `var(--mono-${monogramTone(label)})`, color: "var(--mono-fg)" }}
    >
      {!showInitials ? null : initials ? <span className="monogram-text">{initials}</span> : icon}
    </span>
  );
}
