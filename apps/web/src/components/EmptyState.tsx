import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  /** `error` distingue el fallo (tono de peligro) del vacío sin datos. */
  variant?: "empty" | "error";
  /** `compact` para su uso dentro de una tarjeta/sección, sin marco anidado desproporcionado. */
  compact?: boolean;
}

export function EmptyState({ icon, title, description, action, variant = "empty", compact = false }: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-center ${
        compact
          ? "px-4 py-8"
          : `rounded-2xl border border-dashed bg-surface-soft px-6 py-14 ${
              variant === "error" ? "border-danger-text/50" : "border-line-strong"
            }`
      }`}
      role={variant === "error" ? "alert" : undefined}
    >
      <span
        className={`flex items-center justify-center rounded-2xl ${
          compact ? "size-11" : "size-14"
        } ${variant === "error" ? "bg-danger/10 text-danger-text" : "bg-surface-soft text-soft"}`}
      >
        {icon}
      </span>
      <h2 className={`font-semibold text-foreground ${compact ? "text-base" : "text-lg"}`}>{title}</h2>
      <p className="max-w-sm text-sm text-muted">{description}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
