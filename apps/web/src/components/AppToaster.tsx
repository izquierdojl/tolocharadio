import { Toaster } from "sonner";
import { useThemeStore } from "../stores/theme.js";

/** Toasts de Sonner con el tema activo y por encima del reproductor fijo. */
export function AppToaster() {
  const theme = useThemeStore((s) => s.theme);
  return <Toaster theme={theme} position="top-right" richColors closeButton />;
}
