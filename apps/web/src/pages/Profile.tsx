import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { api, fetchPublicConfig } from "../lib/api.js";
import { ConfirmDialog } from "../components/ConfirmDialog.js";
import { PageHeader } from "../components/PageHeader.js";
import { btnPrimary, btnSecondary, inputClass } from "../components/uiClasses.js";
import { SharedLinksSection } from "../components/podcasts/SharedLinksSection.js";
import { isPodcastSharingEnabled } from "../lib/podcastShare.js";
import { StatsResetSection, type StatsResetTarget } from "../components/StatsResetSection.js";
import { DEFAULT_PODCAST_VIEW_OPTIONS, DEFAULT_VIEW_OPTIONS } from "../lib/defaultView.js";
import {
  buildStartPreferencesPatch,
  hasStartPreferencesChanges,
  saveStartPreferences,
  startPreferencesErrorMessage,
  startPreferencesFromUser,
} from "../lib/profilePreferences.js";
import type {
  User,
  UserDefaultPodcastView,
  UserDefaultSection,
  UserDefaultView,
} from "../lib/types.js";
import { useAuthStore } from "../stores/auth.js";

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

const RESET_COPY: Record<StatsResetTarget, { title: string; description: string }> = {
  radio: {
    title: "Reiniciar estadísticas de radio",
    description:
      "Se borrarán tus estadísticas y gráficas de radio de forma permanente. Tu historial, favoritos y emisoras personalizadas no se verán afectados.",
  },
  podcast: {
    title: "Reiniciar estadísticas de podcasts",
    description:
      "Se borrarán tus estadísticas y gráficas de podcasts de forma permanente. Tus suscripciones, favoritos, cola, descargas y progreso de episodios no se verán afectados.",
  },
};

interface StartOption<T extends string> {
  value: T;
  label: string;
}

function StartOptionGroup<T extends string>({
  name,
  label,
  value,
  options,
  onChange,
}: {
  name: string;
  label: string;
  value: T;
  options: ReadonlyArray<StartOption<T>>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <div className="flex flex-col gap-2" role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-center gap-3 rounded-lg border border-line px-3 py-2.5 text-sm text-foreground transition has-checked:border-pine-500 has-checked:bg-surface-soft hover:border-pine-500"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="size-4 accent-pine-600"
            />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  );
}

export function Profile() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const queryClient = useQueryClient();
  const savedStart = startPreferencesFromUser(user);
  const [name, setName] = useState(user?.name ?? "");
  const [defaultView, setDefaultView] = useState<UserDefaultView>(savedStart.defaultView);
  const [defaultSection, setDefaultSection] = useState<UserDefaultSection>(
    savedStart.defaultSection,
  );
  const [defaultPodcastView, setDefaultPodcastView] = useState<UserDefaultPodcastView>(
    savedStart.defaultPodcastView,
  );
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [passwordStep, setPasswordStep] = useState(false);
  const [resetTarget, setResetTarget] = useState<StatsResetTarget | null>(null);
  const { data: config } = useQuery({
    queryKey: ["config"],
    queryFn: fetchPublicConfig,
    staleTime: Infinity,
  });
  const podcastsEnabled = Boolean(config?.features?.podcasts);

  const updateName = useMutation({
    mutationFn: () => api.patch<{ user: User }>("/users/me", { name: name.trim() || null }),
    onSuccess: (data) => {
      setUser(data.user);
      toast.success("Perfil actualizado");
      void queryClient.invalidateQueries();
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "No se pudo actualizar el perfil");
    },
  });

  const updateStartPreferences = useMutation({
    mutationFn: () =>
      saveStartPreferences(
        startPreferencesFromUser(user),
        { defaultSection, defaultView, defaultPodcastView },
        (patch) => api.patch<{ user: User }>("/users/me", patch),
      ),
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      toast.success("Preferencias de inicio actualizadas");
      void queryClient.invalidateQueries();
    },
    onError: (err) => {
      const saved = startPreferencesFromUser(user);
      setDefaultSection(saved.defaultSection);
      setDefaultView(saved.defaultView);
      setDefaultPodcastView(saved.defaultPodcastView);
      toast.error(startPreferencesErrorMessage(err));
    },
  });

  const changePassword = useMutation({    mutationFn: () =>
      api.patch<{ ok: true }>("/users/me/password", { currentPassword: current, newPassword: next }),    onSuccess: () => {
      toast.success("Contraseña actualizada");
      setCurrent("");
      setNext("");
      setPasswordStep(false);
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : "No se pudo cambiar la contraseña");
    },
  });

  const resetRadio = useMutation({
    mutationFn: () => api.delete<{ ok: true }>("/stats/me"),
    onSuccess: () => {
      toast.success("Estadísticas de radio reiniciadas");
      setResetTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof Error ? err.message : "No se pudieron reiniciar las estadísticas de radio",
      );
      setResetTarget(null);
    },
  });

  const resetPodcasts = useMutation({
    mutationFn: () => api.delete<{ ok: true }>("/podcasts/stats"),
    onSuccess: () => {
      toast.success("Estadísticas de podcasts reiniciadas");
      setResetTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["podcast-stats"] });
    },
    onError: (err) => {
      toast.error(
        err instanceof Error
          ? err.message
          : "No se pudieron reiniciar las estadísticas de podcasts",
      );
      setResetTarget(null);
    },
  });

  const resetPending = resetRadio.isPending || resetPodcasts.isPending;
  const activeReset = resetTarget ? RESET_COPY[resetTarget] : null;

  const onSubmitName = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    updateName.mutate();
  };

  const visibleSection: UserDefaultSection = podcastsEnabled ? defaultSection : "radio";
  const startPatch = buildStartPreferencesPatch(savedStart, {
    defaultSection,
    defaultView,
    defaultPodcastView,
  });
  const startChanged = hasStartPreferencesChanges(startPatch);
  const sectionOptions: StartOption<UserDefaultSection>[] = podcastsEnabled
    ? [
        { value: "radio", label: "Radio" },
        { value: "podcasts", label: "Podcasts" },
      ]
    : [{ value: "radio", label: "Radio" }];

  const onSubmitStartPreferences = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!startChanged) return;
    updateStartPreferences.mutate();
  };

  const onSubmitPassword = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (next.length < 8) {
      toast.error("La nueva contraseña debe tener al menos 8 caracteres");
      return;
    }
    changePassword.mutate();
  };

  if (!user) return null;

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-5">
      <PageHeader
        title="Tu perfil"
        description={`Miembro desde ${formatDate(user.createdAt)} · ${user.email}`}
      />

      <form
        onSubmit={onSubmitName}
        className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5"
      >
        <label htmlFor="profile-name" className="font-semibold text-foreground">
          Nombre visible
        </label>
        <input
          id="profile-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
          placeholder="Tu nombre o apodo"
        />
        <button
          type="submit"
          disabled={updateName.isPending || name === (user.name ?? "")}
          className={`${btnPrimary} self-start`}
        >
          Guardar cambios
        </button>
      </form>

      <form
        onSubmit={onSubmitStartPreferences}
        className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5"
      >
        <div className="flex flex-col gap-1">
          <h2 className="font-semibold text-foreground">Inicio</h2>
          <p className="text-sm text-muted">
            Elige con qué sección y pantalla quieres abrir la aplicación.
          </p>
        </div>
        <StartOptionGroup
          name="defaultSection"
          label="Sección inicial"
          value={visibleSection}
          options={sectionOptions}
          onChange={setDefaultSection}
        />
        <StartOptionGroup
          name="defaultView"
          label="Vista inicial de Radio"
          value={defaultView}
          options={DEFAULT_VIEW_OPTIONS}
          onChange={setDefaultView}
        />
        {podcastsEnabled ? (
          <StartOptionGroup
            name="defaultPodcastView"
            label="Vista inicial de Podcasts"
            value={defaultPodcastView}
            options={DEFAULT_PODCAST_VIEW_OPTIONS}
            onChange={setDefaultPodcastView}
          />
        ) : null}
        <button
          type="submit"
          disabled={updateStartPreferences.isPending || !startChanged}
          className={`${btnPrimary} self-start`}
        >
          Guardar
        </button>
      </form>

      {isPodcastSharingEnabled(config) ? <SharedLinksSection /> : null}

      <StatsResetSection
        podcastsEnabled={podcastsEnabled}
        pending={resetTarget}
        onRequestReset={setResetTarget}
      />

      <form
        onSubmit={onSubmitPassword}
        className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5"
      >
        <h2 className="font-semibold text-foreground">Contraseña</h2>
        {passwordStep ? (
          <>
            <label className="flex flex-col gap-1.5 text-sm text-foreground">
              Contraseña actual
              <input
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                className={inputClass}
                type="password"
                required
                autoComplete="current-password"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm text-foreground">
              Nueva contraseña
              <input
                value={next}
                onChange={(e) => setNext(e.target.value)}
                className={inputClass}
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
              />
            </label>
            <div className="flex gap-2">
              <button type="submit" disabled={changePassword.isPending} className={btnPrimary}>
                Actualizar contraseña
              </button>
              <button
                type="button"
                onClick={() => setPasswordStep(false)}
                className={btnSecondary}
              >
                Cancelar
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setPasswordStep(true)}
            className={`${btnSecondary} self-start`}
          >
            Cambiar contraseña
          </button>
        )}
      </form>

      <p className="text-center text-xs text-faint">
        ¿Prefieres revisar tus emisoras? Visita tus{" "}
        <Link to="/favoritos" className="text-soft hover:underline">
          favoritos
        </Link>{" "}
        o tu{" "}
        <Link to="/historial" className="text-soft hover:underline">
          historial
        </Link>
        .
      </p>

      <ConfirmDialog
        open={resetTarget !== null}
        title={activeReset?.title ?? ""}
        description={activeReset?.description ?? ""}
        confirmLabel="Sí, reiniciar"
        destructive
        pending={resetPending}
        onCancel={() => {
          if (!resetPending) setResetTarget(null);
        }}
        onConfirm={() => {
          if (resetTarget === "radio") {
            resetRadio.mutate();
          } else if (resetTarget === "podcast") {
            resetPodcasts.mutate();
          }
        }}
      />
    </section>
  );
}
