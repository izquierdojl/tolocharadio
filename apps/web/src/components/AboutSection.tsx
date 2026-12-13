import { Info } from "lucide-react";
import { useAboutModalStore } from "../stores/aboutModal.js";
import { menuItem } from "./uiClasses.js";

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
      className={menuItem}
    >
      <Info className="size-4" />
      <span>Acerca de...</span>
    </button>
  );
}
