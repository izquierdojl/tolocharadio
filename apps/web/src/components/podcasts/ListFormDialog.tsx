import { useId, useRef, useState, type FormEvent } from "react";
import { useDialogFocusTrap } from "../../hooks/useDialogFocusTrap.js";
import { btnPrimary, btnSecondary, inputClass } from "../uiClasses.js";

interface ListFormDialogProps {
  title: string;
  submitLabel: string;
  initialName?: string;
  initialDescription?: string | null;
  pending?: boolean;
  onSubmit: (values: { name: string; description: string | null }) => void;
  onCancel: () => void;
}

/// Alta y edición de una lista. Se monta solo cuando está abierto.
export function ListFormDialog({
  title,
  submitLabel,
  initialName = "",
  initialDescription = null,
  pending = false,
  onSubmit,
  onCancel,
}: ListFormDialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLFormElement>(null);
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription ?? "");

  useDialogFocusTrap(panelRef, true, onCancel, {
    initialSelector: "input, textarea, select",
    canEscape: () => !pending,
  });

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    if (!name.trim()) return;
    onSubmit({ name: name.trim(), description: description.trim() || null });
  };

  return (
    <div
      className="fade-enter fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget && !pending) onCancel();
      }}
    >
      <form
        ref={panelRef}
        onSubmit={handleSubmit}
        className="dialog-pop-enter flex max-h-[92dvh] w-full max-w-sm flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-surface-raised p-5 shadow-2xl shadow-black/40"
      >
        <h2 id={titleId} className="text-lg font-semibold text-foreground">
          {title}
        </h2>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Nombre
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Descripción (opcional)
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={500}
            rows={3}
            className={inputClass}
          />
        </label>
        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className={btnSecondary}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={pending || !name.trim()}
            className={btnPrimary}
          >
            {pending ? "Procesando…" : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
