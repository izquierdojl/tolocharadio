/** Un clic sobre un control interno no debe abrir la previsualización de la tarjeta. */
export function isInteractiveCardTarget(target: EventTarget | null): boolean {
  const element = target as { closest?: (selector: string) => unknown } | null;
  return (
    typeof element?.closest === "function" &&
    Boolean(element.closest("button, a, input, select, textarea"))
  );
}
