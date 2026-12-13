/**
 * Monogramas de respaldo para emisoras, podcasts y episodios sin imagen.
 * Funciones puras y deterministas: el mismo nombre produce siempre las mismas
 * iniciales y el mismo tono en cualquier pantalla, sesión o navegador.
 * Los tonos son las variables `--mono-0` … `--mono-7` de `index.css`.
 */

/** Número de tonos de la paleta de monogramas. */
export const MONOGRAM_TONES = 8;

/** Palabras que no aportan inicial («Radio Nacional de España» → «RN»). */
const STOP_WORDS = new Set([
  "a", "al", "and", "de", "del", "el", "en", "la", "las", "lo", "los", "of", "the", "y", "&",
]);

function normalizeKey(name: string): string {
  return name.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("es");
}

/** Tono estable (0–7): hash FNV-1a de 32 bits sobre el nombre normalizado. */
export function monogramTone(name: string): number {
  const key = normalizeKey(name);
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash % MONOGRAM_TONES;
}

/**
 * Hasta dos iniciales (letra o dígito) de las dos primeras palabras
 * significativas, en mayúsculas. Devuelve cadena vacía si no hay ninguna.
 */
export function monogramInitials(name: string): string {
  const words = name.normalize("NFC").split(/[\s\-_/|·.,:;()[\]]+/u).filter(Boolean);
  const significant = words.filter((w) => !STOP_WORDS.has(w.toLocaleLowerCase("es")));
  const source = significant.length > 0 ? significant : words;
  let initials = "";
  for (const word of source) {
    const first = word.match(/[\p{L}\p{N}]/u)?.[0];
    if (first) initials += first.toLocaleUpperCase("es");
    if (initials.length === 2) break;
  }
  return initials;
}
