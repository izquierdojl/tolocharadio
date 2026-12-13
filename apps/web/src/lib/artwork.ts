/** Lógica pura de `components/Artwork.tsx` (imagen o monograma de respaldo). */

export function isSafeImageUrl(value: string | null | undefined): value is string {
  return typeof value === "string" && /^https?:\/\//i.test(value);
}

/**
 * Qué pintar: la imagen si la URL es segura y no ha fallado ya esa misma URL;
 * si no, el monograma. Al cambiar de URL se vuelve a intentar la imagen.
 */
export function resolveArtwork(
  src: string | null | undefined,
  failedSrc: string | null,
): "image" | "monogram" {
  return isSafeImageUrl(src) && failedSrc !== src ? "image" : "monogram";
}
