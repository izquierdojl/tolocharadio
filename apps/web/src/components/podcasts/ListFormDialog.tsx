import { useEffect, useId, useRef, useState, type FormEvent } from "react";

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
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription ?? "");

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Escape" && !pending) onCancel();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [pending, onCancel]);

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    if (!name.trim()) return;
    onSubmit({ name: name.trim(), description: description.trim() || null });
  };

  const fieldClass =
    "w-full rounded-lg border border-line-strong bg-surface-soft px-3 py-2 text-sm text-foreground focus:border-pine-500 focus:outline-none";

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
        onSubmit={handleSubmit}
        className="dialog-pop-enter flex w-full max-w-sm flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-5 shadow-2xl shadow-black/40"
      >
        <h2 id={titleId} className="text-lg font-semibold text-foreground">
          {title}
        </h2>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Nombre
          <input
            ref={nameRef}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
            className={fieldClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          Descripción (opcional)
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={500}
            rows={3}
            className={fieldClass}
          />
        </label>
        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={pending}
            className="rounded-lg border border-line-strong px-3 py-1.5 text-sm text-foreground transition-all duration-150 active:scale-95 hover:border-pine-500 hover:bg-surface-soft disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={pending || !name.trim()}
            className="rounded-lg bg-pine-600 px-3 py-1.5 text-sm font-medium text-white transition-all duration-150 active:scale-95 hover:bg-pine-500 disabled:opacity-50"
          >
            {pending ? "Procesando…" : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
