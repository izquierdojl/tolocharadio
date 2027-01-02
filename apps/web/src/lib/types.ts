export interface Station {
  id: string;
  name: string;
  url: string;
  homepage: string | null;
  favicon: string | null;
  country: string | null;
  countryCode: string | null;
  language: string | null;
  tags: string[];
  codec: string | null;
  bitrate: number | null;
  isSsl: boolean;
  lastCheckOk: boolean | null;
  votes: number | null;
  clickCount: number | null;
  isCustom: boolean;
}

export type UserTheme = "light" | "dark";

export type UserDefaultView =
  | "explorar"
  | "favoritos"
  | "historial"
  | "estadisticas"
  | "mis-emisoras";

export type UserDefaultSection = "radio" | "podcasts";

export type UserDefaultPodcastView =
  | "inicio"
  | "descubrir"
  | "suscripciones"
  | "cola"
  | "listas"
  | "favoritos"
  | "estadisticas";

export interface User {
  id: number;
  email: string;
  name: string | null;
  theme: UserTheme;
  defaultView: UserDefaultView;
  defaultSection?: UserDefaultSection;
  defaultPodcastView?: UserDefaultPodcastView;
  createdAt: number;
}

export interface UpdateProfileBody {
  name?: string;
  theme?: UserTheme;
  defaultView?: UserDefaultView;
  defaultSection?: UserDefaultSection;
  defaultPodcastView?: UserDefaultPodcastView;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface Page<T> {
  items: T[];
  pagination: { offset: number; limit: number; hasMore: boolean };
}

export interface StringListPage {
  items: string[];
}

export interface FavoriteEntry {
  addedAt: number;
  station: Station;
}

export interface Suggestion {
  id: number;
  genre: string;
}

export interface HistoryEntry {
  playedAt: number;
  station: Station;
}

export type PodcastDiscoveryProvider = "itunes" | "podcastindex" | "none";

export interface PublicConfigFeatures {
  radio: boolean;
  podcasts: boolean;
  podcastDiscovery: PodcastDiscoveryProvider;
  podcastOpml: boolean;
  podcastQueue: boolean;
  podcastFavorites: boolean;
  podcastLists: boolean;
  podcastSmartLists: boolean;
  podcastStats: boolean;
  podcastDownloads: boolean;
  podcastSharing?: boolean;
}

export interface PublicConfigLimits {
  podcastQueueMax: number;
  podcastListsMax: number;
  podcastListItemsMax: number;
  podcastSubscriptionsMax: number;
  podcastFeedMaxBytes: number;
  podcastEpisodesPageSize: number;
  podcastOpmlMaxFeeds: number;
}

export interface PublicConfigAuth {
  accessTokenTtlSec: number;
  playbackTokenTtlSec: number;
}

export interface PublicConfig {
  appName: string;
  version?: string;
  apiVersion?: number;
  registrationEnabled: boolean;
  features?: PublicConfigFeatures;
  limits?: PublicConfigLimits;
  auth?: PublicConfigAuth;
}

export type PlaybackRate = 1 | 1.25 | 1.5 | 2;

export interface PodcastSummary {
  id: number;
  feedUrl: string;
  title: string;
  author: string | null;
  description: string | null;
  imageUrl: string | null;
  language: string | null;
  link: string | null;
  categories: string[];
  lastFetchedAt: number | null;
  episodeCount: number;
  isSubscribed: boolean;
  subscribedAt?: number | null;
  /** Solo en el listado de suscripciones: publicación del episodio pendiente más reciente. */
  latestPendingEpisodeAt?: number | null;
}

export interface PodcastEpisodeProgress {
  positionSec: number;
  durationSec: number | null;
  completed: boolean;
  completedAt: number | null;
  updatedAt: number;
}

export interface PodcastEpisode {
  id: number;
  podcastId: number;
  title: string;
  description: string | null;
  publishedAt: number | null;
  durationSec: number | null;
  imageUrl: string | null;
  episodeNumber: number | null;
  seasonNumber: number | null;
  explicit: boolean;
  progress: PodcastEpisodeProgress | null;
  isFavorite?: boolean;
}

export interface PodcastShare {
  id: number;
  kind: "episode" | "podcast";
  podcastId: number;
  podcastTitle: string;
  episodeId: number | null;
  episodeTitle: string | null;
  createdAt: number;
  expiresAt: number;
}

export type SharedPodcast = Pick<
  PodcastSummary,
  "id" | "title" | "author" | "description" | "imageUrl" | "categories" | "episodeCount"
>;

export type SharedEpisode = Omit<PodcastEpisode, "podcastId" | "progress" | "isFavorite">;

export interface SharedContent {
  kind: "episode" | "podcast";
  expiresAt: number;
  podcast: SharedPodcast;
  episode: SharedEpisode | null;
}

export interface SharedEpisodePage {
  items: SharedEpisode[];
  pagination: { offset: number; limit: number; hasMore: boolean };
}

export type PodcastUpdateFrequency =
  | "daily"
  | "several-per-week"
  | "weekly"
  | "biweekly"
  | "monthly"
  | "quarterly"
  | "sporadic";

export interface PodcastSearchResult {
  title: string;
  author: string | null;
  feedUrl: string;
  imageUrl: string | null;
  categories: string[];
  description: string | null;
  latestEpisodeAt: number | null;
  episodeCount: number | null;
  estimatedFrequency: PodcastUpdateFrequency | null;
}

export interface PodcastEpisodePage {
  items: PodcastEpisode[];
  pagination: { offset: number; limit: number; hasMore: boolean };
}

export interface PodcastEpisodeSearchItem extends PodcastEpisode {
  podcast: PodcastSummary;
}

export interface PodcastEpisodeSearchPage {
  items: PodcastEpisodeSearchItem[];
  pagination: { offset: number; limit: number; hasMore: boolean };
}

export interface PodcastQueue {
  revision: number;
  updatedAt: number | null;
  limit: number;
  /** Episodio en reproducción; nunca forma parte de `items`. */
  current: PodcastEpisode | null;
  /** Episodios a continuación. */
  items: PodcastEpisode[];
}

export interface PodcastQueueCurrent {
  revision: number;
  current: PodcastEpisode | null;
}

export interface PodcastQueueSummary {
  revision: number;
  count: number;
  limit: number;
  next: PodcastEpisode | null;
}

export interface PodcastHome {
  continueListening: PodcastEpisode[];
  latestEpisodes: PodcastEpisode[];
  subscriptions: PodcastSummary[];
  queue: PodcastQueueSummary;
}

export interface BulkSubscriptionResult {
  imported: number;
  skipped: number;
  failed: number;
  items: PodcastSummary[];
  errors: Array<{ feedUrl: string; message: string }>;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    status: number;
    details?: Array<{ field: string; message: string }>;
  };
}

export type PodcastListKind = "manual" | "smart";

export type SmartListStatus = "all" | "unplayed" | "in_progress" | "completed";

export type SmartListSort = "recent" | "oldest" | "title" | "duration_desc" | "duration_asc";

export interface SmartListRules {
  version: 1;
  subscribedOnly: boolean;
  podcastIds: number[];
  categories: string[];
  q: string | null;
  publishedWithinDays: number | null;
  status: SmartListStatus;
  favoritesOnly: boolean;
  minDurationSec: number | null;
  maxDurationSec: number | null;
  seasonNumber: number | null;
  sort: SmartListSort;
  limit: number;
}

export interface PodcastListPreview {
  totalCount: number;
  limit: number;
  items: PodcastEpisode[];
}

export interface PodcastListSummary {
  id: number;
  name: string;
  description: string | null;
  kind: PodcastListKind;
  /** Solo en listas inteligentes; nulo en las manuales. */
  rules: SmartListRules | null;
  revision: number;
  episodeCount: number;
  createdAt: number;
  updatedAt: number;
  /** Solo cuando se consulta el listado con `episodeId`. */
  containsEpisode?: boolean;
}

export interface PodcastList extends PodcastListSummary {
  items: PodcastEpisode[];
}
