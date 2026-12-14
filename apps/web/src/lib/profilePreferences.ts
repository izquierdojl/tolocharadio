import type {
  UpdateProfileBody,
  User,
  UserDefaultPodcastView,
  UserDefaultSection,
  UserDefaultView,
} from "./types.js";

export interface StartPreferencesValues {
  defaultSection: UserDefaultSection;
  defaultView: UserDefaultView;
  defaultPodcastView: UserDefaultPodcastView;
}

export function startPreferencesFromUser(
  user: Pick<User, "defaultSection" | "defaultView" | "defaultPodcastView"> | null | undefined,
): StartPreferencesValues {
  return {
    defaultSection: user?.defaultSection ?? "radio",
    defaultView: user?.defaultView ?? "explorar",
    defaultPodcastView: user?.defaultPodcastView ?? "inicio",
  };
}

export function buildStartPreferencesPatch(
  saved: StartPreferencesValues,
  next: StartPreferencesValues,
): UpdateProfileBody {
  const patch: UpdateProfileBody = {};
  if (next.defaultSection !== saved.defaultSection) patch.defaultSection = next.defaultSection;
  if (next.defaultView !== saved.defaultView) patch.defaultView = next.defaultView;
  if (next.defaultPodcastView !== saved.defaultPodcastView) {
    patch.defaultPodcastView = next.defaultPodcastView;
  }
  return patch;
}

export function hasStartPreferencesChanges(patch: UpdateProfileBody): boolean {
  return Object.keys(patch).length > 0;
}

export function startPreferencesErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "No se pudieron guardar las preferencias de inicio";
}

export async function saveStartPreferences(
  saved: StartPreferencesValues,
  next: StartPreferencesValues,
  request: (patch: UpdateProfileBody) => Promise<{ user: User }>,
): Promise<User> {
  const patch = buildStartPreferencesPatch(saved, next);
  if (!hasStartPreferencesChanges(patch)) {
    throw new Error("No hay cambios que guardar");
  }
  const { user } = await request(patch);
  return user;
}
