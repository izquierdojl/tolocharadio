import { Info } from "lucide-react";
import { useAboutModalStore } from "../stores/aboutModal.js";

interface AboutSectionProps {
  onOpen?: () => void;
}

export function AboutSection({ onOpen }: AboutSectionProps) {
  const open = useAboutModalStore((s) => s.open);

  return (
    <button
      type="button"
      onClick={() => {
        open();
        onOpen?.();
      }}
      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted transition hover:bg-surface-soft hover:text-foreground"
    >
      <Info className="size-4" />
      <span>Acerca de...</span>
    </button>
  );
}
