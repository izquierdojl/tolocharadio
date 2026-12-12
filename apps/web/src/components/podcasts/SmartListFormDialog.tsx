import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchPodcastSubscriptions, previewPodcastListRules } from "../../lib/api.js";
import {
  applySmartListPreset,
  buildSmartListRules,
  formStateFromRules,
  smartListSaveBlocker,
  type SmartListFormState,
  type SmartListPreset,
} from "../../lib/smartLists.js";
import type { SmartListRules, SmartListSort, SmartListStatus } from "../../lib/types.js";
import { PodcastMultiSelect } from "./PodcastMultiSelect.js";

interface SmartListFormDialogProps {
  title: string;
  submitLabel: string;
  initialName?: string;
  initialDescription?: string | null;
  initialRules?: SmartListRules | null;
  pending?: boolean;
  onSubmit: (values: { name: string; description: string | null; rules: SmartListRules }) => void;
  onCancel: () => void;
}

const STATUS_OPTIONS: Array<{ value: SmartListStatus; label: string }> = [
  { value: "all", label: "Todos los estados" },
  { value: "unplayed", label: "Sin escuchar" },
  { value: "in_progress", label: "A medias" },
  { value: "completed", label: "Terminados" },
];

const SORT_OPTIONS: Array<{ value: SmartListSort; label: string }> = [
  { value: "recent", label: "Más recientes primero" },
  { value: "oldest", label: "Más antiguos primero" },
  { value: "title", label: "Título (A-Z)" },
  { value: "duration_desc", label: "Más largos primero" },
  { value: "duration_asc", label: "Más cortos primero" },
];

function minutesToSecondsInput(raw: string): string {
  const minutes = Number(raw.trim());
  return raw.trim() && Number.isFinite(minutes) ? String(Math.round(minutes * 60)) : raw;
}

function secondsToMinutesInput(rawSeconds: string): string {
  const seconds = Number(rawSeconds);
  return rawSeconds.trim() && Number.isFinite(seconds) ? String(seconds / 60) : "";
}

/// Alta y edición de una lista inteligente. Se monta solo cuando está abierto.
export function SmartListFormDialog({
  title,
  submitLabel,
  initialName = "",
  initialDescription = null,
  initialRules = null,
  pending = false,
  onSubmit,
  onCancel,
}: SmartListFormDialogProps) {
  const titleId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription ?? "");
  const [form, setForm] = useState<SmartListFormState>(() => formStateFromRules(initialRules));

  const subscriptionsQuery = useQuery({
    queryKey: ["podcast-subscriptions"],
    queryFn: fetchPodcastSubscriptions,
  });
  const subscriptions = subscriptionsQuery.data?.items ?? [];

  const built = buildSmartListRules(form);
  const previewQuery = useQuery({
    queryKey: ["podcast-list-preview", built.rules],
    queryFn: () => previewPodcastListRules(built.rules as SmartListRules),
    enabled: !pending && built.rules !== null,
    staleTime: 0,
  });
  const previewError = previewQuery.isError
    ? previewQuery.error instanceof Error
      ? previewQuery.error.message
      : "No se pudo calcular la vista previa"
    : null;
  const blocker = smartListSaveBlocker(built, previewError);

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

  const patch = (changes: Partial<SmartListFormState>): void =>
    setForm((current) => ({ ...current, ...changes }));

  const applyPreset = (preset: SmartListPreset): void =>
    setForm((current) => applySmartListPreset(preset, current));

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    if (!name.trim() || blocker !== null || !built.rules) return;
    onSubmit({ name: name.trim(), description: description.trim() || null, rules: built.rules });
  };

  const fieldClass =
    "w-full rounded-lg border border-line-strong bg-surface-soft px-3 py-2 text-sm text-foreground focus:border-pine-500 focus:outline-none";
  const labelClass = "flex flex-col gap-1 text-sm text-muted";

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
        className="dialog-pop-enter flex max-h-[92vh] w-full max-w-lg flex-col gap-3 overflow-y-auto rounded-2xl border border-line bg-surface-raised p-5 shadow-2xl shadow-black/40"
      >
        <h2 id={titleId} className="text-lg font-semibold text-foreground">
          {title}
        </h2>

        <div className="flex flex-wrap gap-2" aria-label="Plantillas">
          <button
            type="button"
            onClick={() => applyPreset("novedades")}
            className="rounded-lg border border-line-strong px-3 py-1.5 text-sm text-foreground transition hover:border-pine-500"
          >
            Novedades de la semana
          </button>
          <button
            type="button"
            onClick={() => applyPreset("sin-escuchar")}
            className="rounded-lg border border-line-strong px-3 py-1.5 text-sm text-foreground transition hover:border-pine-500"
          >
            Sin escuchar
          </button>
        </div>

        <label className={labelClass}>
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
        <label className={labelClass}>
          Descripción (opcional)
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={500}
            rows={2}
            className={fieldClass}
          />
        </label>

        <label className="flex items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={form.subscribedOnly}
            onChange={(event) => patch({ subscribedOnly: event.target.checked })}
          />
          Solo mis suscripciones
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm text-muted">Podcasts concretos (opcional)</legend>
          <PodcastMultiSelect
            podcasts={subscriptions}
            selectedIds={form.podcastIds}
            onChange={(podcastIds) => patch({ podcastIds })}
          />
          {subscriptionsQuery.isLoading ? (
            <p className="text-xs text-faint">Cargando tus suscripciones…</p>
          ) : subscriptionsQuery.isError ? (
            <p className="text-xs text-faint">No se pudieron cargar las suscripciones.</p>
          ) : subscriptions.length === 0 && form.podcastIds.length === 0 ? (
            <p className="text-xs text-faint">No tienes suscripciones todavía.</p>
          ) : null}
          {form.podcastIds.length > 0 ? (
            <p className="text-xs text-faint">
              Al elegir podcasts concretos, se incluyen aunque no estén suscritos.
            </p>
          ) : null}
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className={labelClass}>
            Categorías separadas por comas
            <input
              value={form.categories}
              onChange={(event) => patch({ categories: event.target.value })}
              placeholder="Historia, Ciencia"
              className={fieldClass}
            />
          </label>
          <label className={labelClass}>
            Texto en el título
            <input
              value={form.q}
              onChange={(event) => patch({ q: event.target.value })}
              maxLength={200}
              placeholder="camión"
              className={fieldClass}
            />
          </label>
          <label className={labelClass}>
            Publicados en los últimos días
            <input
              type="number"
              min={1}
              max={365}
              value={form.publishedWithinDays}
              onChange={(event) => patch({ publishedWithinDays: event.target.value })}
              className={fieldClass}
            />
          </label>
          <label className={labelClass}>
            Estado
            <select
              value={form.status}
              onChange={(event) => patch({ status: event.target.value as SmartListStatus })}
              className={fieldClass}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Duración mínima (minutos)
            <input
              type="number"
              min={0}
              value={secondsToMinutesInput(form.minDurationSec)}
              onChange={(event) =>
                patch({ minDurationSec: minutesToSecondsInput(event.target.value) })
              }
              className={fieldClass}
            />
          </label>
          <label className={labelClass}>
            Duración máxima (minutos)
            <input
              type="number"
              min={0}
              value={secondsToMinutesInput(form.maxDurationSec)}
              onChange={(event) =>
                patch({ maxDurationSec: minutesToSecondsInput(event.target.value) })
              }
              className={fieldClass}
            />
          </label>
          <label className={labelClass}>
            Temporada
            <input
              type="number"
              min={1}
              value={form.seasonNumber}
              onChange={(event) => patch({ seasonNumber: event.target.value })}
              className={fieldClass}
            />
          </label>
          <label className={labelClass}>
            Orden
            <select
              value={form.sort}
              onChange={(event) => patch({ sort: event.target.value as SmartListSort })}
              className={fieldClass}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Límite de episodios
            <input
              type="number"
              min={1}
              max={200}
              value={form.limit}
              onChange={(event) => patch({ limit: event.target.value })}
              className={fieldClass}
            />
          </label>
        </div>

        <label className="flex items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={form.favoritesOnly}
            onChange={(event) => patch({ favoritesOnly: event.target.checked })}
          />
          Solo favoritos
        </label>

        <section aria-label="Vista previa" className="rounded-lg border border-line bg-surface-soft p-3">
          <h3 className="text-sm font-medium text-foreground">Vista previa</h3>
          {built.error ? (
            <p className="mt-1 text-sm text-rose-400">{built.error}</p>
          ) : previewQuery.isLoading || previewQuery.isFetching ? (
            <p className="mt-1 text-sm text-faint">Calculando…</p>
          ) : previewError ? (
            <p className="mt-1 text-sm text-rose-400">{previewError}</p>
          ) : previewQuery.data ? (
            <>
              <p className="mt-1 text-sm text-muted">
                {previewQuery.data.totalCount === 1
                  ? "1 episodio cumpliría las reglas"
                  : `${previewQuery.data.totalCount} episodios cumplirían las reglas`}
                {previewQuery.data.totalCount > previewQuery.data.items.length
                  ? `; se mostrarán ${previewQuery.data.items.length}`
                  : ""}
                .
              </p>
              {previewQuery.data.items.length > 0 ? (
                <ul className="mt-2 list-disc pl-5 text-sm text-muted">
                  {previewQuery.data.items.slice(0, 5).map((episode) => (
                    <li key={episode.id} className="truncate">
                      {episode.title}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-sm text-faint">
                  Ninguna regla coincide ahora mismo; la lista se llenará cuando haya episodios nuevos.
                </p>
              )}
            </>
          ) : null}
        </section>

        {blocker ? <p className="text-sm text-rose-400">{blocker}</p> : null}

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
            disabled={pending || !name.trim() || blocker !== null}
            className="rounded-lg bg-pine-600 px-3 py-1.5 text-sm font-medium text-white transition-all duration-150 active:scale-95 hover:bg-pine-500 disabled:opacity-50"
          >
            {pending ? "Procesando…" : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
