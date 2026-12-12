import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown, X } from "lucide-react";
import { filterPodcastOptions } from "../../lib/smartLists.js";
import type { PodcastSummary } from "../../lib/types.js";

interface PodcastMultiSelectProps {
  podcasts: PodcastSummary[];
  selectedIds: number[];
  onChange: (podcastIds: number[]) => void;
}

/// Selector múltiple de podcasts: buscador con desplegable acotado y
/// seleccionados como chips extraíbles, para no escanear cientos de casillas.
export function PodcastMultiSelect({ podcasts, selectedIds, onChange }: PodcastMultiSelectProps) {
  const baseId = useId();
  const listId = `${baseId}-listbox`;
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);

  useEffect(() => {
    function handlePointer(event: PointerEvent): void {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointer);
    return () => document.removeEventListener("pointerdown", handlePointer);
  }, []);

  const byId = useMemo(() => new Map(podcasts.map((podcast) => [podcast.id, podcast])), [podcasts]);
  const { results, hiddenCount } = useMemo(
    () => filterPodcastOptions(podcasts, query, selectedIds),
    [podcasts, query, selectedIds],
  );
  const activeDescendant = open && results.length > 0 ? `${baseId}-option-${highlight}` : undefined;

  const select = (podcastId: number): void => {
    onChange([...selectedIds, podcastId]);
    setQuery("");
    setHighlight(0);
    setOpen(true);
    inputRef.current?.focus();
  };

  const remove = (podcastId: number): void => {
    onChange(selectedIds.filter((id) => id !== podcastId));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setHighlight((current) => (results.length === 0 ? 0 : (current + 1) % results.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setHighlight((current) =>
        results.length === 0 ? 0 : (current - 1 + results.length) % results.length,
      );
    } else if (event.key === "Enter") {
      const option = open ? results[Math.min(highlight, results.length - 1)] : undefined;
      if (option) {
        event.preventDefault();
        select(option.id);
      }
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="relative">
      {selectedIds.length > 0 ? (
        <ul className="mb-2 flex flex-wrap gap-1.5" aria-label="Podcasts seleccionados">
          {selectedIds.map((podcastId) => {
            const title = byId.get(podcastId)?.title ?? `Podcast ${podcastId}`;
            return (
              <li key={podcastId}>
                <button
                  type="button"
                  onClick={() => remove(podcastId)}
                  aria-label={`Quitar ${title}`}
                  title={`Quitar ${title}`}
                  className="inline-flex max-w-55 items-center gap-1 rounded-full border border-pine-600 bg-pine-800 px-2.5 py-1 text-xs text-pine-100 transition hover:border-rose-400"
                >
                  <span className="truncate" title={title}>{title}</span>
                  <X className="size-3.5 shrink-0" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <div className="relative">
      <input
        ref={inputRef}
        id={baseId}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeDescendant}
        aria-label="Buscar podcasts"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          setHighlight(0);
        }}
        onFocus={() => {
          setOpen(true);
          setHighlight(0);
        }}
        onKeyDown={handleKeyDown}
        placeholder="Buscar por nombre…"
        className="w-full rounded-lg border border-line-strong bg-surface-soft px-3 py-2 pr-9 text-sm text-foreground placeholder:text-faint focus:border-pine-500"
      />
      <ChevronDown
        className={`pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-faint transition-transform ${open ? "rotate-180" : ""}`}
      />
      </div>
      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Podcasts"
          className="fade-slide-enter absolute z-20 mt-1 max-h-60 w-full origin-top overflow-auto rounded-lg border border-line-strong bg-surface-raised py-1 shadow-xl shadow-black/40"
        >
          {results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-faint">
              {podcasts.length === 0 ? "Sin podcasts para elegir" : "Sin resultados"}
            </li>
          ) : (
            <>
              {results.map((podcast, index) => (
                <li
                  key={podcast.id}
                  id={`${baseId}-option-${index}`}
                  role="option"
                  aria-selected={index === highlight}
                  onMouseEnter={() => setHighlight(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => select(podcast.id)}
                  className={`cursor-pointer px-3 py-2 text-sm ${
                    index === highlight ? "bg-pine-800 text-pine-100" : "text-soft"
                  }`}
                >
                  <span className="block truncate" title={podcast.title}>{podcast.title}</span>
                </li>
              ))}
              {hiddenCount > 0 ? (
                <li className="px-3 py-2 text-xs text-faint">
                  … y {hiddenCount} más (sigue escribiendo para filtrar)
                </li>
              ) : null}
            </>
          )}
        </ul>
      ) : null}
    </div>
  );
}
