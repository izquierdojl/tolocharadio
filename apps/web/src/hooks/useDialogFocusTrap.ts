import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface DialogFocusTrapOptions {
  /** Selector del elemento a enfocar al abrir; por defecto, el primero enfocable. */
  initialSelector?: string;
  /** Devuelve false para ignorar la tecla Escape (p. ej. si hay un menú abierto encima). */
  canEscape?: () => boolean;
}

/**
 * Gestión de foco para diálogos modales, copiada del patrón de
 * `EpisodeDetailDialog`: enfoca el contenido al abrir, atrapa Tab dentro
 * del panel, cierra con Escape, bloquea el scroll del fondo y restaura
 * el foco al elemento que abrió el diálogo al cerrarlo.
 */
export function useDialogFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  active: boolean,
  onEscape: () => void,
  options: DialogFocusTrapOptions = {},
): void {
  const { initialSelector } = options;
  // Referencias a los callbacks más recientes: el efecto solo depende de `active`.
  const callbacksRef = useRef({ onEscape, canEscape: options.canEscape });
  useEffect(() => {
    callbacksRef.current = { onEscape, canEscape: options.canEscape };
  });

  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusables = (): HTMLElement[] =>
      Array.from(container?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? []).filter(
        (element) => element.offsetParent !== null,
      );

    const initial =
      (initialSelector ? container?.querySelector<HTMLElement>(initialSelector) : null) ??
      focusables()[0] ??
      container;
    initial?.focus();

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        const { onEscape: escape, canEscape: can } = callbacksRef.current;
        if (can && !can()) return;
        escape();
        return;
      }
      if (event.key !== "Tab") return;
      const elements = focusables();
      if (elements.length === 0) return;
      const first = elements[0]!;
      const last = elements[elements.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [active, containerRef, initialSelector]);
}
