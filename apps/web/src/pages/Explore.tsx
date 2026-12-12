import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Plus, Search as SearchIcon, SearchX, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { Page, Station, Suggestion } from "../lib/types.js";
import {
  api,
  createSuggestion,
  deleteSuggestion,
  fetchCatalogCountries,
  fetchCatalogLanguages,
  fetchCatalogTags,
  fetchSuggestions,
} from "../lib/api.js";
import { Combobox } from "../components/Combobox.js";
import { StationList } from "../components/StationList.js";
import { EmptyState } from "../components/EmptyState.js";
import { PageHeader } from "../components/PageHeader.js";
import { RowSkeleton, StationCardSkeleton } from "../components/Skeleton.js";
import { btnPrimary, btnRetry, btnSecondary, inputClass } from "../components/uiClasses.js";
import { useViewModeStore } from "../stores/viewMode.js";

const PAGE_SIZE = 24;

function buildQuery(params: { name: string; country: string; language: string; tag: string; offset: number }): string {
  const q = new URLSearchParams();
  if (params.name) q.set("name", params.name);
  if (params.country) q.set("country", params.country);
  if (params.language) q.set("language", params.language);
  if (params.tag) q.set("tag", params.tag);
  q.set("limit", String(PAGE_SIZE));
  q.set("offset", String(params.offset));
  return `/stations?${q.toString()}`;
}

interface Filters {
  name: string;
  country: string;
  language: string;
  tag: string;
}

function submitForm(e: FormEvent<HTMLFormElement>): void {
  e.preventDefault();
}

interface FilterControlProps {
  id: string;
  ariaLabel: string;
  value: string;
  options: string[] | undefined;
  degraded: boolean;
  placeholder: string;
  onChange: (value: string) => void;
  onEnter: () => void;
}

function FilterControl({ id, ariaLabel, value, options, degraded, placeholder, onChange, onEnter }: FilterControlProps) {
  if (!options || degraded) {
    return (
      <>
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onEnter();
          }}
          placeholder={placeholder}
          aria-label={ariaLabel}
          aria-describedby={degraded ? `${id}-warn` : undefined}
          className={inputClass}
        />
        {degraded ? (
          <p id={`${id}-warn`} className="text-[10px] leading-tight text-danger-text">
            No se pudo cargar la lista; escribe el valor manualmente
          </p>
        ) : null}
      </>
    );
  }
  return (
    <Combobox
      id={id}
      ariaLabel={ariaLabel}
      value={value}
      options={options}
      placeholder={placeholder}
      onChange={onChange}
      onEnter={onEnter}
    />
  );
}

export function Explore() {
  const queryClient = useQueryClient();
  const viewMode = useViewModeStore((s) => s.viewMode);
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [language, setLanguage] = useState("");
  const [tag, setTag] = useState("");
  const [filters, setFilters] = useState<Filters>({ name: "", country: "", language: "", tag: "" });
  const [offset, setOffset] = useState(0);
  const [suggesting, setSuggesting] = useState(false);
  const [newGenre, setNewGenre] = useState("");

  const current = { name, country, language, tag };

  const countriesQuery = useQuery({
    queryKey: ["catalog-countries"],
    queryFn: fetchCatalogCountries,
    staleTime: 5 * 60_000,
  });
  const languagesQuery = useQuery({
    queryKey: ["catalog-languages"],
    queryFn: fetchCatalogLanguages,
    staleTime: 5 * 60_000,
  });
  const tagsQuery = useQuery({
    queryKey: ["catalog-tags"],
    queryFn: fetchCatalogTags,
    staleTime: 5 * 60_000,
  });
  const suggestionsQuery = useQuery({
    queryKey: ["suggestions"],
    queryFn: fetchSuggestions,
  });

  const createSuggestionMutation = useMutation({
    mutationFn: (genre: string) => createSuggestion(genre),
    onSuccess: () => {
      toast.success("Sugerencia añadida");
      setNewGenre("");
      setSuggesting(false);
      void queryClient.invalidateQueries({ queryKey: ["suggestions"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "No se pudo añadir la sugerencia");
    },
  });

  const deleteSuggestionMutation = useMutation({
    mutationFn: (id: number) => deleteSuggestion(id),
    onSuccess: () => {
      toast.success("Sugerencia eliminada");
      void queryClient.invalidateQueries({ queryKey: ["suggestions"] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "No se pudo eliminar la sugerencia");
    },
  });

  const applyGenre = (genre: string): void => {
    const next = { ...current, tag: genre };
    setName(next.name);
    setCountry(next.country);
    setLanguage(next.language);
    setTag(genre);
    applyFilters(next);
  };

  const confirmSuggestion = (): void => {
    const genre = newGenre.trim();
    if (!genre) return;
    createSuggestionMutation.mutate(genre);
  };

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ["stations", filters, offset],
    queryFn: () =>
      api.get<Page<Station>>(buildQuery({ ...filters, offset })),
    placeholderData: keepPreviousData,
  });

  const applyFilters = (next: Filters, nextOffset = 0): void => {
    setFilters(next);
    setOffset(nextOffset);
  };

  return (
    <section className="flex flex-col gap-5">
      <PageHeader title="Explorar emisoras" description="Busca entre miles de emisoras de todo el mundo." />

      <form
        onSubmit={submitForm}
        className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-raised p-4 lg:flex-row lg:items-center"
      >
        <label className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") applyFilters(current);
            }}
            placeholder="Buscar por nombre de emisora…"
            aria-label="Buscar emisoras"
            className={`${inputClass} pl-9`}
          />
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex flex-col gap-1 sm:w-40">
            <FilterControl
              id="filter-country"
              ariaLabel="País"
              value={country}
              options={countriesQuery.data?.items}
              degraded={countriesQuery.isError}
              placeholder="País (ej. Spain)"
              onChange={setCountry}
              onEnter={() => applyFilters(current)}
            />
          </div>
          <div className="flex flex-col gap-1 sm:w-44">
            <FilterControl
              id="filter-language"
              ariaLabel="Idioma"
              value={language}
              options={languagesQuery.data?.items}
              degraded={languagesQuery.isError}
              placeholder="Idioma (ej. español)"
              onChange={setLanguage}
              onEnter={() => applyFilters(current)}
            />
          </div>
          <div className="flex flex-col gap-1 sm:w-44">
            <FilterControl
              id="filter-genre"
              ariaLabel="Género"
              value={tag}
              options={tagsQuery.data?.items}
              degraded={tagsQuery.isError}
              placeholder="Género (ej. jazz)"
              onChange={setTag}
              onEnter={() => applyFilters(current)}
            />
          </div>
        </div>
        <button type="button" onClick={() => applyFilters(current)} className={btnPrimary}>
          Buscar
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-faint">Sugerencias:</span>
        {suggestionsQuery.data?.items.map((suggestion: Suggestion) => (
          <span key={suggestion.id} className="inline-flex items-center gap-1 rounded-full border border-line-strong pl-3 pr-1 text-soft">
            <button
              type="button"
              onClick={() => applyGenre(suggestion.genre)}
              className="flex min-h-11 items-center px-1 transition hover:text-brand"
            >
              {suggestion.genre}
            </button>
            <button
              type="button"
              onClick={() => deleteSuggestionMutation.mutate(suggestion.id)}
              disabled={deleteSuggestionMutation.isPending}
              aria-label={`Eliminar sugerencia ${suggestion.genre}`}
              title="Eliminar sugerencia"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-faint transition hover:text-danger-text"
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        {suggesting ? (
          <span className="inline-flex items-center gap-2">
            <span className="w-40">
              <Combobox
                id="suggestion-genre"
                ariaLabel="Género de la sugerencia"
                value={newGenre}
                options={tagsQuery.data?.items ?? []}
                placeholder="Género (ej. jazz)"
                onChange={setNewGenre}
              />
            </span>
            <button
              type="button"
              onClick={confirmSuggestion}
              disabled={createSuggestionMutation.isPending || !newGenre.trim()}
              className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-3 text-soft transition hover:border-pine-500 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              Añadir
            </button>
            <button
              type="button"
              onClick={() => {
                setSuggesting(false);
                setNewGenre("");
              }}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-faint transition hover:text-foreground"
              aria-label="Cancelar añadir sugerencia"
            >
              <X className="size-3" />
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setSuggesting(true)}
            className="inline-flex min-h-11 items-center gap-1 rounded-full border border-dashed border-line-strong px-3 py-1 text-soft transition hover:border-brand hover:text-brand"
          >
            <Plus className="size-3" />
            Añadir sugerencia
          </button>
        )}
        {!suggestionsQuery.isLoading && !suggestionsQuery.isError && suggestionsQuery.data?.items.length === 0 ? (
          <span className="text-faint">Añade tu primera sugerencia para acceder rápido a tus géneros.</span>
        ) : null}
      </div>

      {isError ? (
        <EmptyState
          variant="error"
          icon={<AlertCircle className="size-6" />}
          title="No se pudo cargar el catálogo"
          description="El catálogo de emisoras está temporalmente fuera de alcance. Inténtalo de nuevo en unos segundos."
          action={
            <button type="button" onClick={() => void refetch()} className={btnRetry}>
              Reintentar
            </button>
          }
        />
      ) : !data ? (
        <div
          role="status"
          className={
            viewMode === "list"
              ? "flex flex-col gap-2"
              : "grid auto-rows-fr grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
          }
        >
          <span className="sr-only">Buscando emisoras…</span>
          {Array.from({ length: viewMode === "list" ? 6 : 8 }, (_, index) =>
            viewMode === "list" ? <RowSkeleton key={index} /> : <StationCardSkeleton key={index} />,
          )}
        </div>
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={<SearchX className="size-6" />}
          title="Sin resultados"
          description="No encontramos emisoras que cumplan esos criterios. Prueba a quitar filtros o cambiar la búsqueda."
          action={
            <button
              type="button"
              onClick={() => {
                setName("");
                setCountry("");
                setLanguage("");
                setTag("");
                applyFilters({ name: "", country: "", language: "", tag: "" });
              }}
              className={btnPrimary}
            >
              Quitar filtros
            </button>
          }
        />
      ) : (
        <>
          {isFetching && offset !== 0 ? null : null}
          <StationList stations={data.items} />
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
              className={btnSecondary}
            >
              Anterior
            </button>
            <span className="text-sm text-faint">
              {offset + 1}–{offset + data.items.length} de más resultados
            </span>
            <button
              type="button"
              disabled={!data.pagination.hasMore}
              onClick={() => setOffset(offset + PAGE_SIZE)}
              className={btnSecondary}
            >
              Siguiente
            </button>
          </div>
        </>
      )}
    </section>
  );
}