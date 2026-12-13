/**
 * Lenguaje de clases compartido de la interfaz (botones, inputs, badges,
 * menús). Centraliza lo que antes se redefinía por pantalla para que un
 * único cambio de aspecto se aplique en todo el producto sin tocar la
 * lógica de cada componente. Los componentes pueden añadir clases de
 * layout (p. ej. `self-start`, `w-full`) junto a estas constantes.
 */

export const btnPrimary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-ochre-500 px-4 py-2 text-sm font-semibold text-pine-950 transition hover:bg-ochre-400 disabled:cursor-not-allowed disabled:opacity-60";

export const btnRetry = btnPrimary;

export const btnSecondary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line-strong px-4 py-2 text-sm font-medium text-foreground transition hover:border-pine-500 hover:bg-surface-soft disabled:cursor-not-allowed disabled:opacity-60";

export const btnDanger =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60";

export const inputClass =
  "w-full rounded-lg border border-line-strong bg-surface px-3 py-2.5 text-sm text-foreground placeholder:text-faint focus:border-pine-500";

export const selectClass =
  "rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-foreground transition hover:border-pine-500 focus:border-pine-500";

export const iconButton =
  "flex size-11 items-center justify-center rounded-lg text-muted transition hover:bg-surface-soft hover:text-foreground";

/** Botón solo-icono sobre imagen (auras semitransparentes): área 44px, icono menor. */
export const overlayIconButton =
  "flex size-11 items-center justify-center rounded-full backdrop-blur transition-transform duration-150 active:scale-95";

/**
 * Énfasis común de tarjetas y filas: borde de acento y sombra del tema al pasar
 * el puntero o enfocar dentro. Incluye el borde base (`border-line`).
 */
export const cardInteractive =
  "border border-line transition duration-200 hover:border-brand hover:shadow-md focus-within:border-brand focus-within:shadow-md";

/** Elevación de las tarjetas de rejilla; se omite con movimiento reducido. Las filas no la usan. */
export const cardLift = "motion-safe:hover:-translate-y-0.5 motion-safe:focus-within:-translate-y-0.5";

export const badge =
  "inline-flex items-center gap-1 rounded-full bg-surface-soft px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-soft";

export const menuPanel =
  "absolute right-0 z-20 overflow-hidden rounded-xl border border-line bg-surface-raised p-1 shadow-lg";

export const menuItem =
  "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted transition hover:bg-surface-soft hover:text-foreground";

export const progressTrack = "h-1.5 overflow-hidden rounded-full bg-line";

export const progressBar = "h-full rounded-full bg-ochre-500 transition-[width] duration-300";
