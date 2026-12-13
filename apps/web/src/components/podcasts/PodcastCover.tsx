import { Podcast as PodcastIcon } from "lucide-react";
import { Artwork } from "../Artwork.js";

interface PodcastCoverProps {
  src: string | null | undefined;
  /** Título del podcast o episodio: da las iniciales y el tono del monograma de respaldo. */
  name?: string | null;
  alt?: string;
  className?: string;
  island?: boolean;
  showInitials?: boolean;
  onError?: () => void;
}

/// Portada de podcast/episodio con carga diferida, sin referrer y monograma de respaldo.
export function PodcastCover({ src, name, alt = "", className = "", island, showInitials, onError }: PodcastCoverProps) {
  return (
    <Artwork
      src={src}
      name={name}
      alt={alt}
      className={className}
      island={island}
      showInitials={showInitials}
      onError={onError}
      icon={<PodcastIcon className="size-1/3 max-h-8 max-w-8 opacity-80" />}
    />
  );
}
