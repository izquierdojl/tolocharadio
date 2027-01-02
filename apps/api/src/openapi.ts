const errorSchema = {
  type: "object",
  properties: {
    error: {
      type: "object",
      required: ["code", "message", "status"],
      properties: {
        code: { type: "string", example: "NOT_FOUND" },
        message: { type: "string", example: "Recurso no encontrado" },
        status: { type: "integer", example: 404 },
        details: {
          type: "array",
          items: { $ref: "#/components/schemas/ErrorDetail" },
        },
      },
    },
  },
  required: ["error"],
} as const;

const stationSchema = {
  type: "object",
  properties: {
    id: { type: "string", description: "UUID de la emisora en radio-browser.info" },
    name: { type: "string" },
    url: { type: "string", description: "URL resuelta del stream (solo se sirve via proxy de playback)" },
    homepage: { type: ["string", "null"] },
    favicon: { type: ["string", "null"] },
    country: { type: ["string", "null"] },
    countryCode: { type: ["string", "null"] },
    language: { type: ["string", "null"] },
    tags: { type: "array", items: { type: "string" } },
    codec: { type: ["string", "null"] },
    bitrate: { type: ["integer", "null"] },
    isSsl: { type: "boolean" },
    lastCheckOk: { type: ["boolean", "null"] },
    votes: { type: ["integer", "null"] },
    clickCount: { type: ["integer", "null"] },
    isCustom: { type: "boolean", description: "true si es una emisora personalizada del usuario (sin imagen propia)" },
  },
  required: ["id", "name", "url", "isCustom"],
} as const;

const userSchema = {
  type: "object",
  properties: {
    id: { type: "integer" },
    email: { type: "string", format: "email" },
    name: { type: ["string", "null"] },
    theme: { type: "string", enum: ["light", "dark"], description: "Preferencia de tema de la interfaz" },
    defaultSection: {
      type: "string",
      enum: ["radio", "podcasts"],
      description: "Sección inicial por defecto",
    },
    defaultView: {
      type: "string",
      enum: ["explorar", "favoritos", "historial", "estadisticas", "mis-emisoras"],
      description: "Vista inicial por defecto de Radio",
    },
    defaultPodcastView: {
      type: "string",
      enum: [
        "inicio",
        "descubrir",
        "suscripciones",
        "cola",
        "listas",
        "favoritos",
        "estadisticas",
      ],
      description: "Vista inicial por defecto de Podcasts",
    },
    createdAt: { type: "integer", description: "Marca de tiempo en milisegundos" },
  },
  required: [
    "id",
    "email",
    "name",
    "theme",
    "defaultSection",
    "defaultView",
    "defaultPodcastView",
    "createdAt",
  ],
} as const;

const authResponseSchema = {
  type: "object",
  properties: {
    user: { $ref: "#/components/schemas/User" },
    accessToken: { type: "string" },
    refreshToken: { type: "string" },
  },
  required: ["user", "accessToken", "refreshToken"],
} as const;

const favoriteSchema = {
  type: "object",
  properties: {
    station: { $ref: "#/components/schemas/Station" },
    addedAt: { type: "integer" },
  },
  required: ["station", "addedAt"],
} as const;

const historyEntrySchema = {
  type: "object",
  properties: {
    station: { $ref: "#/components/schemas/Station" },
    playedAt: { type: "integer" },
  },
  required: ["station", "playedAt"],
} as const;

const suggestionSchema = {
  type: "object",
  properties: {
    id: { type: "integer" },
    genre: { type: "string" },
  },
  required: ["id", "genre"],
} as const;

const statsTopEntrySchema = {
  type: "object",
  properties: {
    station: { $ref: "#/components/schemas/Station" },
    totalMs: { type: "integer", description: "Tiempo escuchado en milisegundos" },
  },
  required: ["station", "totalMs"],
} as const;

const statsTimelineEntrySchema = {
  type: "object",
  properties: {
    bucket: {
      type: "string",
      description:
        "Dia (YYYY-MM-DD), lunes de la semana o primer dia del mes, en la zona horaria configurada",
    },
    totalMs: { type: "integer", description: "Tiempo escuchado en milisegundos" },
  },
  required: ["bucket", "totalMs"],
} as const;

const statsHabitEntrySchema = {
  type: "object",
  properties: {
    weekday: { type: "integer", minimum: 0, maximum: 6, description: "Dia de la semana ISO (0 = lunes)" },
    hour: { type: "integer", minimum: 0, maximum: 23, description: "Hora local" },
    totalMs: { type: "integer", description: "Tiempo escuchado en milisegundos" },
  },
  required: ["weekday", "hour", "totalMs"],
} as const;

const statsGenreEntrySchema = {
  type: "object",
  properties: {
    genre: { type: "string", description: "Etiqueta de la emisora o 'desconocido'" },
    totalMs: { type: "integer", description: "Tiempo escuchado en milisegundos" },
  },
  required: ["genre", "totalMs"],
} as const;

const statsCountryEntrySchema = {
  type: "object",
  properties: {
    country: { type: "string", description: "Pais de la emisora o 'desconocido'" },
    countryCode: { type: ["string", "null"] },
    totalMs: { type: "integer", description: "Tiempo escuchado en milisegundos" },
  },
  required: ["country", "totalMs"],
} as const;

const statsRecentEntrySchema = {
  type: "object",
  properties: {
    station: { $ref: "#/components/schemas/Station" },
    startedAt: { type: "integer", description: "Marca de tiempo de inicio en milisegundos" },
    durationMs: { type: "integer", description: "Tiempo escuchado en milisegundos" },
  },
  required: ["station", "startedAt", "durationMs"],
} as const;

const statsRangeParams = [
  {
    name: "from",
    in: "query",
    required: false,
    schema: { type: "string", format: "date" },
    description: "Dia local inicial inclusive (YYYY-MM-DD en la zona configurada)",
  },
  {
    name: "to",
    in: "query",
    required: false,
    schema: { type: "string", format: "date" },
    description: "Dia local final inclusive (YYYY-MM-DD en la zona configurada)",
  },
] as const;

function listOf(ref: string): Record<string, unknown> {
  return {
    type: "object",
    required: ["items"],
    properties: { items: { type: "array", items: { $ref: `#/components/schemas/${ref}` } } },
  };
}

const playableSchema = {
  type: "object",
  required: ["id", "playable"],
  properties: {
    id: { type: "string" },
    playable: { type: "boolean" },
    reason: {
      type: "string",
      description:
        "Motivo cuando no es reproducible: STREAM_UNREACHABLE, PLAYLIST_UNREACHABLE, PLAYLIST_EMPTY, PLAYLIST_INSECURE_ONLY o PLAYLIST_MALFORMED",
    },
  },
} as const;

const podcastSummarySchema = {
  type: "object",
  required: [
    "id",
    "feedUrl",
    "title",
    "categories",
    "episodeCount",
    "isSubscribed",
  ],
  properties: {
    id: { type: "integer" },
    feedUrl: { type: "string" },
    title: { type: "string" },
    author: { type: ["string", "null"] },
    description: { type: ["string", "null"] },
    imageUrl: { type: ["string", "null"] },
    language: { type: ["string", "null"] },
    link: { type: ["string", "null"] },
    categories: { type: "array", items: { type: "string" } },
    lastFetchedAt: { type: ["integer", "null"] },
    episodeCount: { type: "integer" },
    isSubscribed: { type: "boolean" },
    subscribedAt: { type: ["integer", "null"] },
    latestPendingEpisodeAt: {
      type: ["integer", "null"],
      description:
        "Solo en el listado de suscripciones: publicación (ms) del episodio activo no completado más reciente; null si no hay pendientes.",
    },
  },
} as const;

const podcastEpisodeSchema = {
  type: "object",
  required: ["id", "podcastId", "title", "explicit", "progress"],
  properties: {
    id: { type: "integer" },
    podcastId: { type: "integer" },
    title: { type: "string" },
    description: { type: ["string", "null"] },
    publishedAt: { type: ["integer", "null"] },
    durationSec: { type: ["integer", "null"] },
    imageUrl: { type: ["string", "null"] },
    episodeNumber: { type: ["integer", "null"] },
    seasonNumber: { type: ["integer", "null"] },
    explicit: { type: "boolean" },
    progress: {
      type: ["object", "null"],
      properties: {
        positionSec: { type: "integer" },
        durationSec: { type: ["integer", "null"] },
        completed: { type: "boolean" },
        completedAt: { type: ["integer", "null"] },
        updatedAt: { type: "integer" },
      },
    },
    isFavorite: { type: "boolean" },
  },
} as const;

const podcastSearchResultSchema = {
  type: "object",
  required: [
    "title",
    "feedUrl",
    "categories",
    "latestEpisodeAt",
    "episodeCount",
    "estimatedFrequency",
  ],
  properties: {
    title: { type: "string" },
    author: { type: ["string", "null"] },
    feedUrl: { type: "string" },
    imageUrl: { type: ["string", "null"] },
    categories: { type: "array", items: { type: "string" } },
    description: { type: ["string", "null"] },
    latestEpisodeAt: {
      type: ["integer", "null"],
      description: "Fecha del ultimo episodio en milisegundos desde epoch",
    },
    episodeCount: { type: ["integer", "null"] },
    estimatedFrequency: {
      type: ["string", "null"],
      enum: [
        "daily",
        "several-per-week",
        "weekly",
        "biweekly",
        "monthly",
        "quarterly",
        "sporadic",
        null,
      ],
      description: "Cadencia estimada de publicacion; null si no hay datos suficientes",
    },
  },
} as const;

const podcastQueueCurrentProperty = {
  description: "Episodio en reproduccion, con su progreso; no forma parte de `items`",
  oneOf: [{ $ref: "#/components/schemas/PodcastEpisode" }, { type: "null" }],
} as const;

const podcastQueueSchema = {
  type: "object",
  required: ["revision", "updatedAt", "current", "items", "limit"],
  properties: {
    revision: { type: "integer" },
    updatedAt: { type: ["integer", "null"] },
    limit: { type: "integer" },
    current: podcastQueueCurrentProperty,
    items: {
      description: "Episodios a continuacion",
      type: "array",
      items: { $ref: "#/components/schemas/PodcastEpisode" },
    },
  },
} as const;

const smartListRulesSchema = {
  type: "object",
  description:
    "Reglas de una lista inteligente. Criterios en AND entre grupos y en OR dentro de podcastIds y categories; version debe ser 1 y no se admiten campos desconocidos.",
  required: [
    "version",
    "subscribedOnly",
    "podcastIds",
    "categories",
    "q",
    "publishedWithinDays",
    "status",
    "favoritesOnly",
    "minDurationSec",
    "maxDurationSec",
    "seasonNumber",
    "sort",
    "limit",
  ],
  properties: {
    version: { type: "integer", enum: [1] },
    subscribedOnly: {
      type: "boolean",
      description: "Si hay podcastIds, se ignoran las suscripciones y mandan los indicados",
    },
    podcastIds: { type: "array", items: { type: "integer" }, maxItems: 200 },
    categories: { type: "array", items: { type: "string", maxLength: 80 }, maxItems: 20 },
    q: { type: ["string", "null"], maxLength: 200, description: "Texto en el titulo, sin acentos ni mayusculas" },
    publishedWithinDays: { type: ["integer", "null"], minimum: 1, maximum: 365 },
    status: { type: "string", enum: ["all", "unplayed", "in_progress", "completed"] },
    favoritesOnly: { type: "boolean" },
    minDurationSec: { type: ["integer", "null"], minimum: 0 },
    maxDurationSec: { type: ["integer", "null"], minimum: 0 },
    seasonNumber: { type: ["integer", "null"], minimum: 1 },
    sort: { type: "string", enum: ["recent", "oldest", "title", "duration_desc", "duration_asc"] },
    limit: { type: "integer", minimum: 1, maximum: 200 },
  },
} as const;

const podcastListSummarySchema = {
  type: "object",
  required: [
    "id",
    "name",
    "description",
    "kind",
    "rules",
    "revision",
    "episodeCount",
    "createdAt",
    "updatedAt",
  ],
  properties: {
    id: { type: "integer" },
    name: { type: "string" },
    description: { type: ["string", "null"] },
    kind: { type: "string", enum: ["manual", "smart"] },
    rules: {
      description: "Reglas normalizadas; solo en listas inteligentes",
      oneOf: [{ $ref: "#/components/schemas/SmartListRules" }, { type: "null" }],
    },
    revision: {
      type: "integer",
      description: "Cambia al variar los episodios, su orden o, en inteligentes, las reglas",
    },
    episodeCount: { type: "integer" },
    createdAt: { type: "integer" },
    updatedAt: { type: "integer" },
    containsEpisode: { type: "boolean", description: "Solo si se consulta con `episodeId`" },
  },
} as const;

const podcastListPreviewSchema = {
  type: "object",
  required: ["totalCount", "limit", "items"],
  properties: {
    totalCount: { type: "integer", description: "Episodios que cumplen las reglas antes del limite" },
    limit: { type: "integer" },
    items: { type: "array", items: { $ref: "#/components/schemas/PodcastEpisode" } },
  },
} as const;

const podcastListSchema = {
  allOf: [
    { $ref: "#/components/schemas/PodcastListSummary" },
    {
      type: "object",
      required: ["items"],
      properties: {
        items: { type: "array", items: { $ref: "#/components/schemas/PodcastEpisode" } },
      },
    },
  ],
} as const;

const podcastShareSchema = {
  type: "object",
  required: [
    "id",
    "kind",
    "podcastId",
    "podcastTitle",
    "episodeId",
    "episodeTitle",
    "createdAt",
    "expiresAt",
  ],
  properties: {
    id: { type: "integer" },
    kind: { type: "string", enum: ["episode", "podcast"] },
    podcastId: { type: "integer" },
    podcastTitle: { type: "string" },
    episodeId: { type: ["integer", "null"], description: "Nulo en los enlaces de podcast" },
    episodeTitle: { type: ["string", "null"] },
    createdAt: { type: "integer" },
    expiresAt: { type: "integer" },
  },
} as const;

const sharedEpisodeSchema = {
  type: "object",
  required: ["id", "title", "explicit"],
  properties: {
    id: { type: "integer" },
    title: { type: "string" },
    description: { type: ["string", "null"] },
    publishedAt: { type: ["integer", "null"] },
    durationSec: { type: ["integer", "null"] },
    imageUrl: { type: ["string", "null"] },
    episodeNumber: { type: ["integer", "null"] },
    seasonNumber: { type: ["integer", "null"] },
    explicit: { type: "boolean" },
  },
} as const;

const sharedContentSchema = {
  type: "object",
  required: ["kind", "expiresAt", "podcast", "episode"],
  properties: {
    kind: { type: "string", enum: ["episode", "podcast"] },
    expiresAt: { type: "integer" },
    podcast: {
      type: "object",
      required: ["id", "title", "categories", "episodeCount"],
      properties: {
        id: { type: "integer" },
        title: { type: "string" },
        author: { type: ["string", "null"] },
        description: { type: ["string", "null"] },
        imageUrl: { type: ["string", "null"] },
        categories: { type: "array", items: { type: "string" } },
        episodeCount: { type: "integer" },
      },
    },
    episode: {
      oneOf: [{ $ref: "#/components/schemas/SharedEpisode" }, { type: "null" }],
      description: "Nulo en los enlaces de podcast",
    },
  },
} as const;

const podcastStatsSummarySchema = {
  type: "object",
  required: [
    "totalMs",
    "episodesStarted",
    "episodesCompleted",
    "completionRate",
    "podcastsCount",
    "averageEpisodeMs",
  ],
  properties: {
    totalMs: { type: "integer", description: "Tiempo de contenido consumido en milisegundos" },
    episodesStarted: {
      type: "integer",
      description: "Episodios unicos con al menos 30 segundos escuchados",
    },
    episodesCompleted: { type: "integer", description: "Episodios unicos completados" },
    completionRate: {
      type: "number",
      description: "episodesCompleted / episodesStarted (0 si no hay episodios empezados)",
    },
    podcastsCount: { type: "integer", description: "Podcasts distintos escuchados en el rango" },
    averageEpisodeMs: { type: "integer", description: "totalMs / episodesStarted" },
  },
} as const;

const podcastStatsTopPodcastSchema = {
  type: "object",
  required: ["podcastId", "title", "totalMs", "episodesStarted", "episodesCompleted"],
  properties: {
    podcastId: { type: "integer" },
    title: { type: "string" },
    author: { type: ["string", "null"] },
    imageUrl: { type: ["string", "null"] },
    totalMs: { type: "integer" },
    episodesStarted: { type: "integer" },
    episodesCompleted: { type: "integer" },
  },
} as const;

const podcastStatsTopEpisodeSchema = {
  type: "object",
  required: ["episodeId", "podcastId", "title", "podcastTitle", "totalMs", "completed"],
  properties: {
    episodeId: { type: "integer" },
    podcastId: { type: "integer" },
    title: { type: "string" },
    podcastTitle: { type: "string" },
    imageUrl: { type: ["string", "null"] },
    totalMs: { type: "integer" },
    completed: { type: "boolean" },
  },
} as const;

const podcastStatsCategorySchema = {
  type: "object",
  required: ["category", "totalMs"],
  properties: {
    category: { type: "string" },
    totalMs: { type: "integer" },
  },
} as const;

const podcastStatsRecentSchema = {
  type: "object",
  required: [
    "episodeId",
    "podcastId",
    "episodeTitle",
    "podcastTitle",
    "startedAt",
    "endedAt",
    "listenedMs",
    "completed",
  ],
  properties: {
    episodeId: { type: "integer" },
    podcastId: { type: "integer" },
    episodeTitle: { type: "string" },
    podcastTitle: { type: "string" },
    imageUrl: { type: ["string", "null"] },
    startedAt: { type: "integer" },
    endedAt: { type: "integer" },
    listenedMs: { type: "integer" },
    positionSec: { type: ["integer", "null"] },
    durationSec: { type: ["integer", "null"] },
    completed: { type: "boolean" },
  },
} as const;

const errorResponses = {
  "400": { description: "Peticion mal formada", content: { "application/json": { schema: errorSchema } } },
  "401": { description: "No autorizado / token invalido", content: { "application/json": { schema: errorSchema } } },
  "403": { description: "Prohibido", content: { "application/json": { schema: errorSchema } } },
  "404": { description: "Recurso no encontrado", content: { "application/json": { schema: errorSchema } } },
  "409": { description: "Conflicto", content: { "application/json": { schema: errorSchema } } },
  "415": {
    description: "Tipo de contenido no soportado",
    content: { "application/json": { schema: errorSchema } },
  },
  "422": { description: "Datos invalidos", content: { "application/json": { schema: errorSchema } } },
  "429": { description: "Demasiadas transmisiones", content: { "application/json": { schema: errorSchema } } },
  "503": { description: "Servicio no disponible", content: { "application/json": { schema: errorSchema } } },
} as const;

const requireAuth = { security: [{ bearerAuth: [] }] };
const bearer = {
  bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
};

const listIdParam = { name: "listId", in: "path", required: true, schema: { type: "integer" } } as const;

const listNameProperties = {
  name: { type: "string", minLength: 1, maxLength: 100, description: "Unico por usuario" },
  description: { type: ["string", "null"], maxLength: 500 },
  kind: {
    type: "string",
    enum: ["manual", "smart"],
    description: "Opcional al crear (manual por defecto); inmutable despues",
  },
  rules: { $ref: "#/components/schemas/SmartListRules" },
} as const;

function jsonBody(required: string[], properties: Record<string, unknown>) {
  return {
    required: true,
    content: { "application/json": { schema: { type: "object", required, properties } } },
  };
}

function wrapped(description: string, key: string, schema: Record<string, unknown>) {
  return {
    description,
    content: {
      "application/json": {
        schema: { type: "object", required: [key], properties: { [key]: schema } },
      },
    },
  };
}

const listResponse = (description: string) =>
  wrapped(description, "list", { $ref: "#/components/schemas/PodcastList" });

function listOperation(
  summary: string,
  responses: Record<string, unknown>,
  errors: Array<keyof typeof errorResponses>,
  extra: Record<string, unknown> = {},
) {
  return {
    tags: ["Podcasts"],
    summary,
    ...requireAuth,
    ...extra,
    responses: {
      ...responses,
      ...Object.fromEntries(
        (["401", "403", ...errors] as const).map((status) => [status, errorResponses[status]]),
      ),
    },
  };
}

const shareTokenParam = { name: "token", in: "path", required: true, schema: { type: "string" } } as const;

function publicShareOperation(
  summary: string,
  responses: Record<string, unknown>,
  errors: Array<keyof typeof errorResponses>,
  extra: Record<string, unknown> = {},
) {
  return {
    tags: ["Enlaces compartidos"],
    summary,
    security: [],
    description:
      "Publico. Errores: SHARE_NOT_FOUND (desconocido, caducado, retirado o fuera de alcance), SHARING_DISABLED, PODCASTS_DISABLED.",
    parameters: [shareTokenParam],
    ...extra,
    responses: {
      ...responses,
      ...Object.fromEntries(
        (["403", "404", ...errors] as const).map((status) => [status, errorResponses[status]]),
      ),
    },
  };
}

const sharedStreamOperation = (summary: string) =>
  publicShareOperation(
    summary,
    {
      "200": { description: "Flujo completo de audio" },
      "206": { description: "Contenido parcial (Range)" },
      "416": { description: "Rango no satisfacible (Range Not Satisfiable)" },
    },
    ["400", "429", "503"],
    {
      parameters: [
        shareTokenParam,
        { name: "episodeId", in: "path", required: true, schema: { type: "integer" } },
      ],
    },
  );

const podcastSharePaths = {
  "/podcasts/shares": {
    get: listOperation(
      "Enlaces compartidos vigentes del usuario",
      { "200": wrapped("Enlaces", "items", { type: "array", items: { $ref: "#/components/schemas/PodcastShare" } }) },
      [],
    ),
    post: listOperation(
      "Crear un enlace publico a un episodio o a un podcast",
      {
        "201": {
          description:
            "Enlace creado. token y path solo se entregan aqui; antepon a path la URL del servidor y anade ?t=segundos para empezar en un momento",
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["share", "token", "path"],
                properties: {
                  share: { $ref: "#/components/schemas/PodcastShare" },
                  token: { type: "string" },
                  path: { type: "string", example: "/compartido/<token>" },
                },
              },
            },
          },
        },
      },
      ["404", "409", "422"],
      {
        description:
          "Indica episodeId o podcastId, pero no ambos. Errores: EPISODE_NOT_FOUND, PODCAST_NOT_FOUND, SHARE_LIMIT_REACHED, VALIDATION_ERROR, SHARING_DISABLED.",
        requestBody: jsonBody([], {
          episodeId: { type: "integer" },
          podcastId: { type: "integer" },
          expiresInDays: { type: "integer", minimum: 1, maximum: 365, default: 30 },
        }),
      },
    ),
  },
  "/podcasts/shares/{shareId}": {
    delete: listOperation(
      "Retirar un enlace propio",
      { "200": wrapped("Enlace retirado", "ok", { type: "boolean" }) },
      ["400", "404"],
      {
        parameters: [
          { name: "shareId", in: "path", required: true, schema: { type: "integer" } },
        ],
      },
    ),
  },
  "/shares/{token}": {
    get: publicShareOperation(
      "Contenido de un enlace compartido",
      {
        "200": {
          description: "Ficha publica del contenido",
          content: { "application/json": { schema: { $ref: "#/components/schemas/SharedContent" } } },
        },
      },
      [],
    ),
  },
  "/shares/{token}/episodes": {
    get: publicShareOperation(
      "Episodios de un podcast compartido, del mas reciente al mas antiguo",
      {
        "200": {
          description: "Pagina de episodios",
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["items", "pagination"],
                properties: {
                  items: { type: "array", items: { $ref: "#/components/schemas/SharedEpisode" } },
                  pagination: {
                    type: "object",
                    required: ["offset", "limit", "hasMore"],
                    properties: {
                      offset: { type: "integer" },
                      limit: { type: "integer" },
                      hasMore: { type: "boolean" },
                    },
                  },
                },
              },
            },
          },
        },
      },
      ["400"],
      {
        parameters: [
          shareTokenParam,
          { name: "offset", in: "query", required: false, schema: { type: "integer", default: 0 } },
          {
            name: "limit",
            in: "query",
            required: false,
            schema: { type: "integer", default: 50, minimum: 1, maximum: 100 },
          },
        ],
      },
    ),
  },
  "/shares/{token}/episodes/{episodeId}/stream": {
    get: sharedStreamOperation("Audio de un episodio compartido, siempre por el proxy"),
    head: sharedStreamOperation("Cabeceras del audio de un episodio compartido"),
  },
};

const podcastListPaths = {
  "/podcasts/lists": {
    get: listOperation(
      "Listas de episodios del usuario, ordenadas por nombre",
      {
        "200": wrapped("Listas", "lists", {
          type: "array",
          items: { $ref: "#/components/schemas/PodcastListSummary" },
        }),
      },
      ["400"],
      { parameters: [{ name: "episodeId", in: "query", required: false, schema: { type: "integer" } }] },
    ),
    post: listOperation(
      "Crear una lista",
      { "201": listResponse("Lista creada") },
      ["400", "409", "422"],
      {
        description:
          "Errores: VALIDATION_ERROR, LIST_NAME_TAKEN, LISTS_LIMIT_REACHED. Con kind smart se evaluan rules en el servidor; rules en una manual es VALIDATION_ERROR.",
        requestBody: jsonBody(["name"], listNameProperties),
      },
    ),
  },
  "/podcasts/lists/preview": {
    post: listOperation(
      "Previsualizar reglas de una lista inteligente sin guardar",
      {
        "200": {
          description: "totalCount antes del limite e items tras sort y limit",
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/PodcastListPreview" } },
          },
        },
      },
      ["400"],
      {
        description: "Errores: VALIDATION_ERROR si las reglas no superan la validacion estricta.",
        requestBody: jsonBody([], {
          rules: { $ref: "#/components/schemas/SmartListRules" },
        }),
      },
    ),
  },
  "/podcasts/lists/{listId}": {
    get: listOperation("Detalle de una lista", { "200": listResponse("Lista") }, ["404"], {
      parameters: [listIdParam],
    }),
    patch: listOperation(
      "Renombrar, cambiar la descripcion o editar las reglas de una lista inteligente",
      { "200": listResponse("Lista actualizada") },
      ["400", "404", "409", "422"],
      {
        description:
          "El kind no se puede cambiar y rules solo vale en listas inteligentes; si las reglas cambian, revision aumenta. Errores: VALIDATION_ERROR.",
        parameters: [listIdParam],
        requestBody: jsonBody([], listNameProperties),
      },
    ),
    delete: listOperation(
      "Borrar una lista",
      { "200": wrapped("Lista borrada", "ok", { type: "boolean" }) },
      ["404"],
      { parameters: [listIdParam] },
    ),
  },
  "/podcasts/lists/{listId}/items": {
    post: listOperation(
      "Anadir un episodio al final",
      {
        "200": listResponse("El episodio ya estaba; sin cambios"),
        "201": listResponse("Episodio anadido"),
      },
      ["400", "404", "422"],
      {
        description:
          "Errores: LIST_NOT_FOUND, EPISODE_NOT_FOUND, LIST_ITEMS_LIMIT_REACHED, LIST_SMART_READONLY (400) en listas inteligentes.",
        parameters: [listIdParam],
        requestBody: jsonBody(["episodeId"], { episodeId: { type: "integer" } }),
      },
    ),
  },
  "/podcasts/lists/{listId}/items/{episodeId}": {
    delete: listOperation(
      "Quitar un episodio (idempotente)",
      { "200": listResponse("Lista actualizada") },
      ["404"],
      {
        parameters: [
          listIdParam,
          { name: "episodeId", in: "path", required: true, schema: { type: "integer" } },
        ],
      },
    ),
  },
  "/podcasts/lists/{listId}/order": {
    put: listOperation(
      "Reordenar una lista",
      { "200": listResponse("Lista reordenada") },
      ["400", "404", "409", "422"],
      {
        description:
          "Errores: LIST_CONFLICT (revision obsoleta), LIST_MISMATCH, LIST_SMART_READONLY (400) en listas inteligentes.",
        parameters: [listIdParam],
        requestBody: jsonBody(["baseRevision", "episodeIds"], {
          baseRevision: { type: "integer" },
          episodeIds: { type: "array", items: { type: "integer" } },
        }),
      },
    ),
  },
  "/podcasts/lists/{listId}/play": {
    post: listOperation(
      "Insertar la lista delante de la cola de reproduccion",
      { "200": wrapped("Cola actualizada", "queue", { $ref: "#/components/schemas/PodcastQueue" }) },
      ["400", "404"],
      {
        description:
          "El primer episodio no terminado pasa a `current`; detras quedan el resto, el que sonaba y la cola anterior. Si todos estan terminados se encola la lista entera. La lista no cambia. Errores: LIST_EMPTY, QUEUE_LIMIT_REACHED.",
        parameters: [listIdParam],
      },
    ),
  },
};

export function buildOpenApi(): Record<string, unknown> {
  return {
    openapi: "3.1.0",
    info: {
      title: "TolochaRadio API",
      version: "0.1.0",
      description:
        "API interna de TolochaRadio: autenticacion JWT, catalogo de emisoras, favoritos, historial, estadisticas de escucha y proxy de streaming.",
    },
    servers: [{ url: "/api/v1" }],
    security: [{ bearerAuth: [] }],
    paths: {
      "/health": {
        get: {
          tags: ["Sistema"],
          summary: "Healthcheck",
          security: [],
          responses: { "200": { description: "Servicio operativo" } },
        },
      },
      "/config": {
        get: {
          tags: ["Sistema"],
          summary: "Configuracion publica de la aplicacion",
          security: [],
          responses: {
            "200": {
              description: "Configuracion",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: [
                      "appName",
                      "version",
                      "apiVersion",
                      "registrationEnabled",
                      "features",
                      "limits",
                      "auth",
                    ],
                    properties: {
                      appName: { type: "string" },
                      version: { type: "string" },
                      apiVersion: { type: "integer", example: 1 },
                      registrationEnabled: { type: "boolean" },
                      features: {
                        type: "object",
                        required: [
                          "radio",
                          "podcasts",
                          "podcastDiscovery",
                          "podcastOpml",
                          "podcastQueue",
                          "podcastFavorites",
                          "podcastLists",
                          "podcastSmartLists",
                          "podcastStats",
                          "podcastDownloads",
                          "podcastSharing",
                        ],
                        properties: {
                          radio: { type: "boolean" },
                          podcasts: { type: "boolean" },
                          podcastDiscovery: {
                            type: "string",
                            enum: ["itunes", "podcastindex", "none"],
                          },
                          podcastOpml: { type: "boolean" },
                          podcastQueue: { type: "boolean" },
                          podcastFavorites: { type: "boolean" },
                          podcastLists: { type: "boolean" },
                          podcastSmartLists: { type: "boolean" },
                          podcastStats: { type: "boolean" },
                          podcastDownloads: { type: "boolean" },
                          podcastSharing: { type: "boolean" },
                        },
                      },
                      limits: {
                        type: "object",
                        required: [
                          "podcastQueueMax",
                          "podcastListsMax",
                          "podcastListItemsMax",
                          "podcastSubscriptionsMax",
                          "podcastFeedMaxBytes",
                          "podcastEpisodesPageSize",
                          "podcastOpmlMaxFeeds",
                          "podcastSharesMax",
                          "podcastShareDefaultDays",
                          "podcastShareMaxDays",
                        ],
                        properties: {
                          podcastQueueMax: { type: "integer" },
                          podcastListsMax: { type: "integer" },
                          podcastListItemsMax: { type: "integer" },
                          podcastSubscriptionsMax: { type: "integer" },
                          podcastFeedMaxBytes: { type: "integer" },
                          podcastEpisodesPageSize: { type: "integer" },
                          podcastOpmlMaxFeeds: { type: "integer" },
                          podcastSharesMax: { type: "integer" },
                          podcastShareDefaultDays: { type: "integer" },
                          podcastShareMaxDays: { type: "integer" },
                        },
                      },
                      auth: {
                        type: "object",
                        required: ["accessTokenTtlSec", "playbackTokenTtlSec"],
                        properties: {
                          accessTokenTtlSec: { type: "integer" },
                          playbackTokenTtlSec: { type: "integer" },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      "/auth/register": {
        post: {
          tags: ["Auth"],
          summary: "Registrar cuenta",
          security: [],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["email", "password"],
                  properties: {
                    email: { type: "string", format: "email" },
                    password: { type: "string", minLength: 8, maxLength: 72 },
                    name: { type: "string", maxLength: 80 },
                  },
                },
              },
            },
          },
          responses: {
            "201": {
              description: "Cuenta creada",
              content: { "application/json": { schema: authResponseSchema } },
              headers: { "Set-Cookie": { schema: { type: "string" } } },
            },
            ...pick(errorResponses, ["403", "409", "422"]),
          },
        },
      },
      "/auth/login": {
        post: {
          tags: ["Auth"],
          summary: "Iniciar sesion",
          security: [],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["email", "password"],
                  properties: {
                    email: { type: "string", format: "email" },
                    password: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Sesion iniciada",
              content: { "application/json": { schema: authResponseSchema } },
              headers: { "Set-Cookie": { schema: { type: "string" } } },
            },
            "401": errorResponses["401"],
          },
        },
      },
      "/auth/refresh": {
        post: {
          tags: ["Auth"],
          summary: "Renovar tokens mediante refresh (cookie httpOnly o body)",
          security: [],
          requestBody: {
            content: {
              "application/json": {
                schema: { type: "object", properties: { refreshToken: { type: "string" } } },
              },
            },
          },
          responses: {
            "200": {
              description: "Nuevo par de tokens",
              content: { "application/json": { schema: authResponseSchema } },
            },
            "401": errorResponses["401"],
          },
        },
      },
      "/auth/logout": {
        post: {
          tags: ["Auth"],
          summary: "Cerrar sesion (revoca el refresh)",
          security: [],
          requestBody: {
            content: {
              "application/json": {
                schema: { type: "object", properties: { refreshToken: { type: "string" } } },
              },
            },
          },
          responses: {
            "200": { description: "Sesion cerrada", content: { "application/json": { schema: { type: "object", properties: { ok: { type: "boolean" } } } } } },
          },
        },
      },
      "/auth/forgot-password": {
        post: {
          tags: ["Auth"],
          summary: "Solicitar recuperacion de contrasena (devuelve token de un solo uso)",
          security: [],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { type: "object", required: ["email"], properties: { email: { type: "string", format: "email" } } },
              },
            },
          },
          responses: {
            "200": {
              description: "Token de recuperacion",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      resetToken: { type: ["string", "null"], description: "Token de un solo uso (null si el email no existe, para no revelar cuentas)" },
                    },
                    required: ["resetToken"],
                  },
                },
              },
            },
          },
        },
      },
      "/auth/reset-password": {
        post: {
          tags: ["Auth"],
          summary: "Restablecer contrasena con token de recuperacion",
          security: [],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["token", "newPassword"],
                  properties: {
                    token: { type: "string" },
                    newPassword: { type: "string", minLength: 8, maxLength: 72 },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Contrasena restablecida", content: { "application/json": { schema: { type: "object", properties: { ok: { type: "boolean" } } } } } },
            "400": errorResponses["400"],
            "422": errorResponses["422"],
          },
        },
      },
      "/users/me": {
        get: {
          tags: ["Usuarios"],
          summary: "Perfil del usuario autenticado",
          ...requireAuth,
          responses: {
            "200": { description: "Perfil", content: { "application/json": { schema: { type: "object", properties: { user: { $ref: "#/components/schemas/User" } }, required: ["user"] } } } },
            "401": errorResponses["401"],
          },
        },
        patch: {
          tags: ["Usuarios"],
          summary: "Actualizar perfil (nombre, tema y preferencias de inicio)",
          ...requireAuth,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    name: { type: "string", maxLength: 80 },
                    theme: { type: "string", enum: ["light", "dark"] },
                    defaultSection: { type: "string", enum: ["radio", "podcasts"] },
                    defaultView: {
                      type: "string",
                      enum: ["explorar", "favoritos", "historial", "estadisticas", "mis-emisoras"],
                    },
                    defaultPodcastView: {
                      type: "string",
                      enum: [
                        "inicio",
                        "descubrir",
                        "suscripciones",
                        "cola",
                        "listas",
                        "favoritos",
                        "estadisticas",
                      ],
                    },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Perfil actualizado", content: { "application/json": { schema: { type: "object", properties: { user: { $ref: "#/components/schemas/User" } }, required: ["user"] } } } },
            ...pick(errorResponses, ["401", "422"]),
          },
        },
      },
      "/users/me/password": {
        patch: {
          tags: ["Usuarios"],
          summary: "Cambiar contrasena (revoca refresh tokens previos)",
          ...requireAuth,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["currentPassword", "newPassword"],
                  properties: { currentPassword: { type: "string" }, newPassword: { type: "string", minLength: 8, maxLength: 72 } },
                },
              },
            },
          },
          responses: {
            "200": { description: "Contrasena actualizada", content: { "application/json": { schema: { type: "object", properties: { ok: { type: "boolean" } } } } } },
            ...pick(errorResponses, ["401", "422"]),
          },
        },
      },
      "/stations/countries": {
        get: {
          tags: ["Emisoras"],
          summary: "Paises disponibles en el catalogo",
          security: [],
          responses: {
            "200": {
              description: "Paises ordenados alfabeticamente",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["items"],
                    properties: { items: { type: "array", items: { type: "string" } } },
                  },
                },
              },
            },
            "503": errorResponses["503"],
          },
        },
      },
      "/stations/languages": {
        get: {
          tags: ["Emisoras"],
          summary: "Idiomas disponibles en el catalogo",
          security: [],
          responses: {
            "200": {
              description: "Idiomas ordenados alfabeticamente",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["items"],
                    properties: { items: { type: "array", items: { type: "string" } } },
                  },
                },
              },
            },
            "503": errorResponses["503"],
          },
        },
      },
      "/stations/tags": {
        get: {
          tags: ["Emisoras"],
          summary: "Generos (tags) disponibles en el catalogo",
          security: [],
          responses: {
            "200": {
              description: "Generos ordenados alfabeticamente",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["items"],
                    properties: { items: { type: "array", items: { type: "string" } } },
                  },
                },
              },
            },
            "503": errorResponses["503"],
          },
        },
      },
      "/stations": {
        get: {
          tags: ["Emisoras"],
          summary: "Buscar y listar emisoras del catalogo",
          security: [],
          parameters: [
            { name: "name", in: "query", required: false, schema: { type: "string" }, description: "Texto a buscar en el nombre" },
            { name: "country", in: "query", required: false, schema: { type: "string" }, description: "Pais" },
            { name: "language", in: "query", required: false, schema: { type: "string" }, description: "Idioma" },
            { name: "tag", in: "query", required: false, schema: { type: "string" }, description: "Etiqueta o genero de la emisora" },
            { name: "limit", in: "query", required: false, schema: { type: "integer", minimum: 1, maximum: 100, default: 24 } },
            { name: "offset", in: "query", required: false, schema: { type: "integer", minimum: 0, default: 0 } },
            { name: "unique", in: "query", required: false, schema: { type: "boolean", default: false }, description: "Excluir emisoras duplicadas por nombre" },
          ],
          responses: {
            "200": {
              description: "Pagina de emisoras",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["items", "pagination"],
                    properties: {
                      items: { type: "array", items: { $ref: "#/components/schemas/Station" } },
                      pagination: {
                        type: "object",
                        required: ["offset", "limit", "hasMore"],
                        properties: { offset: { type: "integer" }, limit: { type: "integer" }, hasMore: { type: "boolean" } },
                      },
                    },
                  },
                },
              },
            },
            "503": errorResponses["503"],
          },
        },
      },
      "/stations/{id}": {
        get: {
          tags: ["Emisoras"],
          summary: "Detalle de una emisora por UUID",
          security: [],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": { description: "Emisora", content: { "application/json": { schema: stationSchema } } },
            "404": errorResponses["404"],
            "503": errorResponses["503"],
          },
        },
      },
      "/favorites": {
        get: {
          tags: ["Favoritos"],
          summary: "Listar favoritos del usuario",
          ...requireAuth,
          responses: {
            "200": { description: "Favoritos", content: { "application/json": { schema: { type: "object", properties: { items: { type: "array", items: { $ref: "#/components/schemas/Favorite" } } }, required: ["items"] } } } },
            "401": errorResponses["401"],
          },
        },
        post: {
          tags: ["Favoritos"],
          summary: "Anadir favorito",
          ...requireAuth,
          requestBody: {
            required: true,
            content: { "application/json": { schema: { type: "object", required: ["stationId"], properties: { stationId: { type: "string" } } } } },
          },
          responses: {
            "201": { description: "Favorito anadido", content: { "application/json": { schema: { type: "object", properties: { favorite: { $ref: "#/components/schemas/Favorite" } }, required: ["favorite"] } } } },
            ...pick(errorResponses, ["401", "404", "409", "503"]),
          },
        },
      },
      "/favorites/{stationId}": {
        delete: {
          tags: ["Favoritos"],
          summary: "Eliminar favorito (exito si no existia)",
          ...requireAuth,
          parameters: [{ name: "stationId", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": { description: "Eliminado", content: { "application/json": { schema: { type: "object", properties: { ok: { type: "boolean" } } } } } },
            "401": errorResponses["401"],
          },
        },
      },
      "/favorites/order": {
        put: {
          tags: ["Favoritos"],
          summary: "Establecer el orden personalizado de los favoritos",
          ...requireAuth,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["stationIds"],
                  properties: {
                    stationIds: { type: "array", minItems: 1, items: { type: "string" }, description: "Permutacion exacta de los stationId favoritos de la cuenta, en el orden deseado" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Orden guardado", content: { "application/json": { schema: { type: "object", properties: { ok: { type: "boolean" } } } } } },
            ...pick(errorResponses, ["401", "409", "422"]),
          },
        },
      },
      "/history": {
        get: {
          tags: ["Historial"],
          summary: "Listar historial de reproduccion",
          ...requireAuth,
          responses: {
            "200": { description: "Historial", content: { "application/json": { schema: { type: "object", properties: { items: { type: "array", items: { $ref: "#/components/schemas/HistoryEntry" } } }, required: ["items"] } } } },
            "401": errorResponses["401"],
          },
        },
        delete: {
          tags: ["Historial"],
          summary: "Limpiar historial",
          ...requireAuth,
          responses: {
            "200": { description: "Historial limpio", content: { "application/json": { schema: { type: "object", properties: { ok: { type: "boolean" } } } } } },
            "401": errorResponses["401"],
          },
        },
      },
      "/history/{stationId}": {
        delete: {
          tags: ["Historial"],
          summary: "Eliminar una emisora del historial",
          ...requireAuth,
          parameters: [
            {
              name: "stationId",
              in: "path",
              required: true,
              schema: { type: "string" },
              description: "ID de la emisora a eliminar del historial",
            },
          ],
          responses: {
            "200": { description: "Emisora eliminada", content: { "application/json": { schema: { type: "object", properties: { ok: { type: "boolean" } } } } } },
            "401": errorResponses["401"],
            "404": { description: "Emisora no encontrada en el historial" },
          },
        },
      },
      "/custom-stations": {
        get: {
          tags: ["Emisoras personalizadas"],
          summary: "Listar mis emisoras personalizadas",
          ...requireAuth,
          responses: {
            "200": {
              description: "Mis emisoras personalizadas",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["items"],
                    properties: { items: { type: "array", items: { $ref: "#/components/schemas/Station" } } },
                  },
                },
              },
            },
            "401": errorResponses["401"],
          },
        },
        post: {
          tags: ["Emisoras personalizadas"],
          summary: "Crear una emisora personalizada (nombre + URL)",
          ...requireAuth,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["name", "url"],
                  properties: {
                    name: { type: "string", minLength: 1, maxLength: 256 },
                    url: { type: "string", description: "URL de stream HTTP(S) valida" },
                  },
                },
              },
            },
          },
          responses: {
            "201": {
              description: "Emisora creada",
              content: { "application/json": { schema: { type: "object", properties: { station: { $ref: "#/components/schemas/Station" } }, required: ["station"] } } },
            },
            ...pick(errorResponses, ["401", "422"]),
          },
        },
      },
      "/custom-stations/{id}": {
        delete: {
          tags: ["Emisoras personalizadas"],
          summary: "Eliminar una emisora personalizada (limpiando favoritos/historial; exito si no existia)",
          ...requireAuth,
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": { description: "Eliminado", content: { "application/json": { schema: { type: "object", properties: { ok: { type: "boolean" } } } } } },
            "401": errorResponses["401"],
          },
        },
      },
      "/suggestions": {
        get: {
          tags: ["Sugerencias"],
          summary: "Listar mis sugerencias de genero",
          ...requireAuth,
          responses: {
            "200": {
              description: "Mis sugerencias de genero",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["items"],
                    properties: { items: { type: "array", items: { $ref: "#/components/schemas/Suggestion" } } },
                  },
                },
              },
            },
            "401": errorResponses["401"],
          },
        },
        post: {
          tags: ["Sugerencias"],
          summary: "Anadir una sugerencia de genero",
          ...requireAuth,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["genre"],
                  properties: { genre: { type: "string", minLength: 1, maxLength: 256 } },
                },
              },
            },
          },
          responses: {
            "201": {
              description: "Sugerencia creada",
              content: { "application/json": { schema: { type: "object", properties: { suggestion: { $ref: "#/components/schemas/Suggestion" } }, required: ["suggestion"] } } },
            },
            ...pick(errorResponses, ["401", "409", "422"]),
          },
        },
      },
      "/suggestions/{id}": {
        delete: {
          tags: ["Sugerencias"],
          summary: "Eliminar una sugerencia de genero (exito si no existia)",
          ...requireAuth,
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
          responses: {
            "200": { description: "Eliminado", content: { "application/json": { schema: { type: "object", properties: { ok: { type: "boolean" } } } } } },
            ...pick(errorResponses, ["401", "400"]),
          },
        },
      },
      "/stats/me": {
        delete: {
          tags: ["Estadisticas"],
          summary: "Reiniciar las estadisticas de radio del usuario",
          ...requireAuth,
          responses: {
            "200": {
              description: "Estadisticas de radio reiniciadas",
              content: {
                "application/json": {
                  schema: { type: "object", properties: { ok: { type: "boolean" } } },
                },
              },
            },
            "401": errorResponses["401"],
          },
        },
      },
      "/stats/me/top": {
        get: {
          tags: ["Estadisticas"],
          summary: "Emisoras mas escuchadas por tiempo acumulado",
          ...requireAuth,
          parameters: [
            ...statsRangeParams,
            { name: "limit", in: "query", required: false, schema: { type: "integer", minimum: 1, maximum: 50, default: 10 } },
          ],
          responses: {
            "200": {
              description: "Ranking de emisoras",
              content: { "application/json": { schema: listOf("StatsTopEntry") } },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
          },
        },
      },
      "/stats/me/timeline": {
        get: {
          tags: ["Estadisticas"],
          summary: "Evolucion temporal del tiempo escuchado",
          ...requireAuth,
          parameters: [
            ...statsRangeParams,
            {
              name: "granularity",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["day", "week", "month"], default: "day" },
            },
          ],
          responses: {
            "200": {
              description: "Serie temporal con dias sin actividad a cero",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["granularity", "items"],
                    properties: {
                      granularity: { type: "string", enum: ["day", "week", "month"] },
                      items: {
                        type: "array",
                        items: { $ref: "#/components/schemas/StatsTimelineEntry" },
                      },
                    },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
          },
        },
      },
      "/stats/me/habits": {
        get: {
          tags: ["Estadisticas"],
          summary: "Habitos de escucha por hora local y dia de la semana",
          ...requireAuth,
          parameters: [...statsRangeParams],
          responses: {
            "200": {
              description: "Distribucion por hora y dia",
              content: { "application/json": { schema: listOf("StatsHabitEntry") } },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
          },
        },
      },
      "/stats/me/genres": {
        get: {
          tags: ["Estadisticas"],
          summary: "Tiempo escuchado por genero (etiquetas de la emisora)",
          ...requireAuth,
          parameters: [
            ...statsRangeParams,
            { name: "limit", in: "query", required: false, schema: { type: "integer", minimum: 1, maximum: 50, default: 10 } },
          ],
          responses: {
            "200": {
              description: "Desglose por genero",
              content: { "application/json": { schema: listOf("StatsGenreEntry") } },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
          },
        },
      },
      "/stats/me/countries": {
        get: {
          tags: ["Estadisticas"],
          summary: "Tiempo escuchado por pais de la emisora",
          ...requireAuth,
          parameters: [...statsRangeParams],
          responses: {
            "200": {
              description: "Desglose por pais",
              content: { "application/json": { schema: listOf("StatsCountryEntry") } },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
          },
        },
      },
      "/stats/me/recent": {
        get: {
          tags: ["Estadisticas"],
          summary: "Escuchas recientes con su duracion",
          ...requireAuth,
          parameters: [
            { name: "limit", in: "query", required: false, schema: { type: "integer", minimum: 1, maximum: 200, default: 50 } },
          ],
          responses: {
            "200": {
              description: "Escuchas recientes",
              content: { "application/json": { schema: listOf("StatsRecentEntry") } },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
          },
        },
      },
      "/playback/{stationId}": {
        get: {
          tags: ["Reproduccion"],
          summary: "Proxy de stream de una emisora (directo, HLS o lista de texto)",
          description:
            "Retransmite el audio de la emisora. Si la URL termina en .m3u8 se sirve el manifiesto HLS reescrito para que variantes y segmentos pasen por el proxy; si termina en .m3u o .pls se resuelve server-side la primera entrada HTTPS reproducible; en el resto de casos se retransmite el stream directo.",
          ...requireAuth,
          parameters: [{ name: "stationId", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": {
              description:
                "Stream de audio directo o manifiesto HLS reescrito (application/vnd.apple.mpegurl)",
            },
            "401": errorResponses["401"],
            "404": errorResponses["404"],
            "503": {
              description:
                "Stream, lista o manifiesto no disponible (STREAM_UNAVAILABLE, PLAYLIST_UNREACHABLE, PLAYLIST_EMPTY, PLAYLIST_INSECURE_ONLY, PLAYLIST_MALFORMED)",
              content: { "application/json": { schema: errorSchema } },
            },
          },
        },
      },
      "/playback/{stationId}/live": {
        get: {
          tags: ["Reproduccion"],
          summary: "Flujo continuo de audio de una emisora",
          description:
            "Entrega siempre audio continuo: retransmite un stream directo, resuelve una lista M3U/PLS o convierte un HLS concatenable (AAC-ADTS o MP3) en un flujo continuo, renovando la sesion de origen cuando caduca. Para HLS no concatenable (fMP4, MPEG-TS o cifrado) responde 415 HLS_UNSUPPORTED_CONTAINER.",
          ...requireAuth,
          parameters: [{ name: "stationId", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": {
              description: "Flujo de audio continuo (audio/aac o audio/mpeg)",
            },
            "401": errorResponses["401"],
            "404": errorResponses["404"],
            "415": errorResponses["415"],
            "503": {
              description:
                "Stream, lista o manifiesto no disponible (STREAM_UNAVAILABLE, PLAYLIST_UNREACHABLE, PLAYLIST_EMPTY, PLAYLIST_INSECURE_ONLY, PLAYLIST_MALFORMED)",
              content: { "application/json": { schema: errorSchema } },
            },
          },
        },
      },
      "/playback/{stationId}/hls": {
        get: {
          tags: ["Reproduccion"],
          summary: "Proxy firmado de subrecursos HLS (variantes, segmentos, mapas y claves)",
          description:
            "Las URLs de este endpoint se generan al reescribir un manifiesto HLS en /playback/{stationId} e incluyen una firma HMAC no falsificable. Solo se admiten URLs HTTPS y una profundidad maxima de 2.",
          ...requireAuth,
          parameters: [
            { name: "stationId", in: "path", required: true, schema: { type: "string" } },
            {
              name: "u",
              in: "query",
              required: true,
              schema: { type: "string" },
              description: "URL absoluta HTTPS del subrecurso, codificada en base64url",
            },
            {
              name: "d",
              in: "query",
              required: true,
              schema: { type: "integer", minimum: 0, maximum: 2 },
              description: "Profundidad del manifiesto (0..2)",
            },
            {
              name: "s",
              in: "query",
              required: true,
              schema: { type: "string" },
              description: "Firma HMAC-SHA256 del subrecurso",
            },
          ],
          responses: {
            "200": {
              description: "Subrecurso retransmitido: manifiesto HLS reescrito o bytes del segmento",
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
            "503": errorResponses["503"],
          },
        },
      },
      "/playback/{stationId}/status": {
        get: {
          tags: ["Reproduccion"],
          summary: "Comprobar disponibilidad del stream (directo o lista)",
          ...requireAuth,
          parameters: [{ name: "stationId", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": {
              description: "Estado de disponibilidad",
              content: {
                "application/json": {
                  schema: playableSchema,
                },
              },
            },
            "401": errorResponses["401"],
            "404": errorResponses["404"],
          },
        },
      },
      "/playback/{stationId}/now-playing": {
        get: {
          tags: ["Reproduccion"],
          summary: "Titulo que suena ahora (metadatos ICY o ID3)",
          description:
            "Devuelve el titulo actual de la emisora: `StreamTitle` ICY en streams directos y listas M3U/PLS, y etiquetas ID3 (`TIT2`/`TPE1`) del ultimo segmento en emisoras HLS. Se obtiene con una sonda independiente del audio, cacheada ~25 s por emisora y filtrada (se descartan textos vacios, el nombre de la emisora, avisos de directo, marcadores de publicidad, URLs y codigos internos). Para emisoras sin metadatos, HLS en MPEG-TS/fMP4 o inaccesibles responde `title: null`. No registra historial ni estadisticas.",
          ...requireAuth,
          parameters: [{ name: "stationId", in: "path", required: true, schema: { type: "string" } }],
          responses: {
            "200": {
              description: "Titulo actual o null",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["id", "title"],
                    properties: {
                      id: { type: "string" },
                      title: { type: ["string", "null"], maxLength: 200 },
                    },
                  },
                },
              },
            },
            "401": errorResponses["401"],
            "404": errorResponses["404"],
          },
        },
      },
      "/podcasts/top": {
        get: {
          tags: ["Podcasts"],
          summary: "Ranking de podcasts populares del directorio de Apple",
          ...requireAuth,
          parameters: [
            {
              name: "country",
              in: "query",
              required: false,
              schema: { type: "string", pattern: "^[a-zA-Z]{2}$", default: "es" },
            },
            {
              name: "genre",
              in: "query",
              required: false,
              description: "Identificador numerico de categoria de Apple (p. ej. 1303 = Comedia)",
              schema: { type: "string", pattern: "^[0-9]{1,6}$" },
            },
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 100, default: 50 },
            },
          ],
          responses: {
            "200": {
              description: "Ranking ordenado por posicion",
              content: { "application/json": { schema: listOf("PodcastSearchResult") } },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "503": errorResponses["503"],
          },
        },
      },
      "/podcasts/search": {
        get: {
          tags: ["Podcasts"],
          summary: "Buscar podcasts en el directorio configurado",
          ...requireAuth,
          parameters: [
            { name: "q", in: "query", required: true, schema: { type: "string" } },
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 50, default: 20 },
            },
          ],
          responses: {
            "200": {
              description: "Resultados de busqueda",
              content: { "application/json": { schema: listOf("PodcastSearchResult") } },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "503": errorResponses["503"],
          },
        },
      },
      "/podcasts/resolve": {
        post: {
          tags: ["Podcasts"],
          summary: "Resolver e ingerir un feed RSS/Atom de podcast",
          ...requireAuth,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["feedUrl"],
                  properties: { feedUrl: { type: "string", format: "uri" } },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Podcast y episodios resueltos",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["podcast", "episodes"],
                    properties: {
                      podcast: { $ref: "#/components/schemas/PodcastSummary" },
                      episodes: {
                        type: "object",
                        required: ["items", "pagination"],
                        properties: {
                          items: {
                            type: "array",
                            items: { $ref: "#/components/schemas/PodcastEpisode" },
                          },
                          pagination: {
                            type: "object",
                            required: ["offset", "limit", "hasMore"],
                            properties: {
                              offset: { type: "integer" },
                              limit: { type: "integer" },
                              hasMore: { type: "boolean" },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "422": errorResponses["422"],
            "503": errorResponses["503"],
          },
        },
      },
      "/podcasts/subscriptions": {
        get: {
          tags: ["Podcasts"],
          summary: "Listar suscripciones de podcasts del usuario",
          ...requireAuth,
          responses: {
            "200": {
              description: "Lista de suscripciones",
              content: { "application/json": { schema: listOf("PodcastSummary") } },
            },
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
        post: {
          tags: ["Podcasts"],
          summary: "Suscribirse a un podcast por podcastId o feedUrl",
          ...requireAuth,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    podcastId: { type: "integer" },
                    feedUrl: { type: "string", format: "uri" },
                  },
                },
              },
            },
          },
          responses: {
            "201": {
              description: "Suscripcion creada",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["podcast"],
                    properties: { podcast: { $ref: "#/components/schemas/PodcastSummary" } },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
            "422": errorResponses["422"],
          },
        },
      },
      "/podcasts/subscriptions/bulk": {
        post: {
          tags: ["Podcasts"],
          summary: "Importar suscripciones en lote (OPML)",
          ...requireAuth,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["feedUrls"],
                  properties: {
                    feedUrls: { type: "array", items: { type: "string" } },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Resultado de importacion en lote",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["imported", "skipped", "failed", "items", "errors"],
                    properties: {
                      imported: { type: "integer" },
                      skipped: { type: "integer" },
                      failed: { type: "integer" },
                      items: {
                        type: "array",
                        items: { $ref: "#/components/schemas/PodcastSummary" },
                      },
                      errors: {
                        type: "array",
                        items: {
                          type: "object",
                          required: ["feedUrl", "message"],
                          properties: {
                            feedUrl: { type: "string" },
                            message: { type: "string" },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "422": errorResponses["422"],
          },
        },
      },
      "/podcasts/subscriptions/opml": {
        get: {
          tags: ["Podcasts"],
          summary: "Exportar suscripciones del usuario en formato OPML 2.0",
          ...requireAuth,
          responses: {
            "200": {
              description: "Documento XML OPML 2.0",
            },
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/subscriptions/{podcastId}": {
        delete: {
          tags: ["Podcasts"],
          summary: "Cancelar suscripcion a un podcast",
          ...requireAuth,
          parameters: [
            { name: "podcastId", in: "path", required: true, schema: { type: "integer" } },
          ],
          responses: {
            "200": {
              description: "Suscripcion eliminada",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["ok"],
                    properties: { ok: { type: "boolean" } },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/home": {
        get: {
          tags: ["Podcasts"],
          summary: "Portada agregada de podcasts del usuario",
          ...requireAuth,
          responses: {
            "200": {
              description: "Continuar escuchando, novedades, suscripciones y resumen de la cola",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: [
                      "continueListening",
                      "latestEpisodes",
                      "subscriptions",
                      "queue",
                    ],
                    properties: {
                      continueListening: {
                        type: "array",
                        items: { $ref: "#/components/schemas/PodcastEpisode" },
                      },
                      latestEpisodes: {
                        type: "array",
                        items: { $ref: "#/components/schemas/PodcastEpisode" },
                      },
                      subscriptions: {
                        type: "array",
                        items: { $ref: "#/components/schemas/PodcastSummary" },
                      },
                      queue: {
                        type: "object",
                        required: ["revision", "count", "limit", "next"],
                        properties: {
                          revision: { type: "integer" },
                          count: { type: "integer" },
                          limit: { type: "integer" },
                          next: {
                            oneOf: [
                              { $ref: "#/components/schemas/PodcastEpisode" },
                              { type: "null" },
                            ],
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/queue": {
        get: {
          tags: ["Podcasts"],
          summary: "Consultar la cola de reproduccion sincronizada",
          ...requireAuth,
          responses: {
            "200": {
              description: "Cola vigente con su revision",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["queue"],
                    properties: { queue: { $ref: "#/components/schemas/PodcastQueue" } },
                  },
                },
              },
            },
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
        post: {
          tags: ["Podcasts"],
          summary: "Anadir o mover un episodio al final o como siguiente en la cola",
          ...requireAuth,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["episodeId"],
                  properties: {
                    episodeId: { type: "integer" },
                    position: { type: "string", enum: ["end", "next"] },
                  },
                },
              },
            },
          },
          responses: {
            "201": {
              description: "Cola actualizada",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["queue"],
                    properties: { queue: { $ref: "#/components/schemas/PodcastQueue" } },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
            "422": errorResponses["422"],
          },
        },
        delete: {
          tags: ["Podcasts"],
          summary: "Vaciar la cola conservando opcionalmente el episodio cargado",
          ...requireAuth,
          parameters: [
            {
              name: "keepEpisodeId",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1 },
            },
          ],
          responses: {
            "200": {
              description: "Cola vaciada, con el episodio conservado en primer lugar si se indico",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["queue"],
                    properties: { queue: { $ref: "#/components/schemas/PodcastQueue" } },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/queue/count": {
        get: {
          tags: ["Podcasts"],
          summary: "Contar los episodios en cola sin cargarlos",
          ...requireAuth,
          responses: {
            "200": {
              description: "Conteo actual de la cola",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["count", "limit"],
                    properties: {
                      count: { type: "integer" },
                      limit: { type: "integer" },
                    },
                  },
                },
              },
            },
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/queue/order": {
        put: {
          tags: ["Podcasts"],
          summary: "Reordenar la cola con control optimista por revision",
          ...requireAuth,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["baseRevision", "episodeIds"],
                  properties: {
                    baseRevision: { type: "integer" },
                    episodeIds: { type: "array", items: { type: "integer" } },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Cola reordenada",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["queue"],
                    properties: { queue: { $ref: "#/components/schemas/PodcastQueue" } },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "409": errorResponses["409"],
            "422": errorResponses["422"],
          },
        },
      },
      "/podcasts/queue/current": {
        get: {
          tags: ["Podcasts"],
          summary: "Consultar solo el episodio en reproduccion",
          ...requireAuth,
          responses: {
            "200": {
              description: "Episodio en reproduccion (o null) y revision de la cola",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["revision", "current"],
                    properties: {
                      revision: { type: "integer" },
                      current: podcastQueueCurrentProperty,
                    },
                  },
                },
              },
            },
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
        put: {
          tags: ["Podcasts"],
          summary: "Seleccionar el episodio en reproduccion",
          description:
            "El anterior, si no esta completado, vuelve a la cola: al principio (`next`) o al final (`end`).",
          ...requireAuth,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["episodeId"],
                  properties: {
                    episodeId: { type: "integer" },
                    previous: { type: "string", enum: ["end", "next"], default: "next" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Cola actualizada",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["queue"],
                    properties: { queue: { $ref: "#/components/schemas/PodcastQueue" } },
                  },
                },
              },
            },
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
            "422": errorResponses["422"],
          },
        },
        delete: {
          tags: ["Podcasts"],
          summary: "Liberar el episodio en reproduccion y devolverlo al principio de la cola",
          description: "Solo actua si `episodeId` sigue siendo el episodio en reproduccion.",
          ...requireAuth,
          parameters: [
            {
              name: "episodeId",
              in: "query",
              required: true,
              schema: { type: "integer", minimum: 1 },
            },
          ],
          responses: {
            "200": {
              description: "Cola vigente",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["queue"],
                    properties: { queue: { $ref: "#/components/schemas/PodcastQueue" } },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/queue/{episodeId}": {
        delete: {
          tags: ["Podcasts"],
          summary: "Quitar un episodio de la cola",
          ...requireAuth,
          parameters: [
            { name: "episodeId", in: "path", required: true, schema: { type: "integer" } },
          ],
          responses: {
            "200": {
              description: "Cola actualizada",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["queue"],
                    properties: { queue: { $ref: "#/components/schemas/PodcastQueue" } },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      ...podcastListPaths,
      ...podcastSharePaths,
      "/podcasts/favorites": {
        get: {
          tags: ["Podcasts"],
          summary: "Listar episodios favoritos de podcasts",
          ...requireAuth,
          responses: {
            "200": {
              description: "Episodios favoritos ordenados por fecha de alta",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["items"],
                    properties: {
                      items: {
                        type: "array",
                        items: { $ref: "#/components/schemas/PodcastEpisode" },
                      },
                    },
                  },
                },
              },
            },
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
        post: {
          tags: ["Podcasts"],
          summary: "Marcar un episodio como favorito",
          ...requireAuth,
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["episodeId"],
                  properties: { episodeId: { type: "integer" } },
                },
              },
            },
          },
          responses: {
            "201": {
              description: "Episodio favorito",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["episode"],
                    properties: { episode: { $ref: "#/components/schemas/PodcastEpisode" } },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
            "422": errorResponses["422"],
          },
        },
      },
      "/podcasts/favorites/{episodeId}": {
        delete: {
          tags: ["Podcasts"],
          summary: "Quitar un episodio de favoritos",
          ...requireAuth,
          parameters: [
            { name: "episodeId", in: "path", required: true, schema: { type: "integer" } },
          ],
          responses: {
            "200": {
              description: "Favorito eliminado",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["ok"],
                    properties: { ok: { type: "boolean" } },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/stats": {
        delete: {
          tags: ["Podcasts"],
          summary: "Reiniciar las estadisticas de podcasts del usuario",
          ...requireAuth,
          responses: {
            "200": {
              description: "Estadisticas de podcasts reiniciadas",
              content: {
                "application/json": {
                  schema: { type: "object", properties: { ok: { type: "boolean" } } },
                },
              },
            },
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/stats/summary": {
        get: {
          tags: ["Podcasts"],
          summary: "Resumen de estadisticas de podcasts",
          ...requireAuth,
          parameters: [...statsRangeParams],
          responses: {
            "200": {
              description: "Resumen de tiempo, episodios y tasa de finalizacion",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/PodcastStatsSummary" },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/stats/top-podcasts": {
        get: {
          tags: ["Podcasts"],
          summary: "Ranking de podcasts por tiempo escuchado",
          ...requireAuth,
          parameters: [
            ...statsRangeParams,
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 50, default: 10 },
            },
          ],
          responses: {
            "200": {
              description: "Podcasts ordenados por tiempo consumido",
              content: {
                "application/json": {
                  schema: listOf("PodcastStatsTopPodcast"),
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/stats/top-episodes": {
        get: {
          tags: ["Podcasts"],
          summary: "Ranking de episodios por tiempo escuchado",
          ...requireAuth,
          parameters: [
            ...statsRangeParams,
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 50, default: 10 },
            },
          ],
          responses: {
            "200": {
              description: "Episodios ordenados por tiempo consumido",
              content: {
                "application/json": {
                  schema: listOf("PodcastStatsTopEpisode"),
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/stats/timeline": {
        get: {
          tags: ["Podcasts"],
          summary: "Evolucion temporal del tiempo escuchado en podcasts",
          ...requireAuth,
          parameters: [
            ...statsRangeParams,
            {
              name: "granularity",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["day", "week", "month"], default: "day" },
            },
          ],
          responses: {
            "200": {
              description: "Serie temporal con dias sin actividad a cero",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["granularity", "items"],
                    properties: {
                      granularity: { type: "string", enum: ["day", "week", "month"] },
                      items: {
                        type: "array",
                        items: { $ref: "#/components/schemas/StatsTimelineEntry" },
                      },
                    },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/stats/habits": {
        get: {
          tags: ["Podcasts"],
          summary: "Habitos horarios de escucha de podcasts",
          ...requireAuth,
          parameters: [...statsRangeParams],
          responses: {
            "200": {
              description: "Tiempo escuchado por dia de la semana y hora",
              content: {
                "application/json": {
                  schema: listOf("StatsHabitEntry"),
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/stats/categories": {
        get: {
          tags: ["Podcasts"],
          summary: "Tiempo escuchado por categoria de podcast",
          ...requireAuth,
          parameters: [
            ...statsRangeParams,
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 50, default: 10 },
            },
          ],
          responses: {
            "200": {
              description: "Categorias ordenadas por tiempo consumido",
              content: {
                "application/json": {
                  schema: listOf("PodcastStatsCategory"),
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/stats/recent": {
        get: {
          tags: ["Podcasts"],
          summary: "Sesiones de escucha de podcasts recientes",
          ...requireAuth,
          parameters: [
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
            },
          ],
          responses: {
            "200": {
              description: "Sesiones recientes ordenadas por fecha de inicio",
              content: {
                "application/json": {
                  schema: listOf("PodcastStatsRecent"),
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/{podcastId}": {
        get: {
          tags: ["Podcasts"],
          summary: "Detalle de un podcast",
          ...requireAuth,
          parameters: [
            { name: "podcastId", in: "path", required: true, schema: { type: "integer" } },
          ],
          responses: {
            "200": {
              description: "Ficha del podcast",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["podcast"],
                    properties: { podcast: { $ref: "#/components/schemas/PodcastSummary" } },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
          },
        },
      },
      "/podcasts/{podcastId}/episodes": {
        get: {
          tags: ["Podcasts"],
          summary: "Listado paginado de episodios de un podcast",
          ...requireAuth,
          parameters: [
            { name: "podcastId", in: "path", required: true, schema: { type: "integer" } },
            {
              name: "sort",
              in: "query",
              required: false,
              schema: {
                type: "string",
                enum: ["recent", "title", "duration"],
                default: "recent",
              },
            },
            {
              name: "filter",
              in: "query",
              required: false,
              schema: {
                type: "string",
                enum: ["all", "unplayed", "in_progress", "completed"],
                default: "all",
              },
            },
            {
              name: "q",
              in: "query",
              required: false,
              description:
                "Filtra los episodios por titulo con coincidencia parcial, sin distinguir mayusculas ni acentos",
              schema: { type: "string", minLength: 1 },
            },
            {
              name: "offset",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 0, default: 0 },
            },
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 100, default: 50 },
            },
          ],
          responses: {
            "200": {
              description: "Pagina de episodios",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["items", "pagination"],
                    properties: {
                      items: {
                        type: "array",
                        items: { $ref: "#/components/schemas/PodcastEpisode" },
                      },
                      pagination: {
                        type: "object",
                        required: ["offset", "limit", "hasMore"],
                        properties: {
                          offset: { type: "integer" },
                          limit: { type: "integer" },
                          hasMore: { type: "boolean" },
                        },
                      },
                    },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
          },
        },
      },
      "/podcasts/episodes/search": {
        get: {
          tags: ["Podcasts"],
          summary: "Buscar episodios por titulo en todas las suscripciones del usuario",
          ...requireAuth,
          parameters: [
            {
              name: "q",
              in: "query",
              required: true,
              description:
                "Termino de busqueda con coincidencia parcial por titulo, sin distinguir mayusculas ni acentos",
              schema: { type: "string", minLength: 1 },
            },
            {
              name: "offset",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 0, default: 0 },
            },
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 100, default: 50 },
            },
          ],
          responses: {
            "200": {
              description: "Pagina de episodios con el resumen del podcast de cada uno",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["items", "pagination"],
                    properties: {
                      items: {
                        type: "array",
                        items: {
                          allOf: [
                            { $ref: "#/components/schemas/PodcastEpisode" },
                            {
                              type: "object",
                              required: ["podcast"],
                              properties: {
                                podcast: { $ref: "#/components/schemas/PodcastSummary" },
                              },
                            },
                          ],
                        },
                      },
                      pagination: {
                        type: "object",
                        required: ["offset", "limit", "hasMore"],
                        properties: {
                          offset: { type: "integer" },
                          limit: { type: "integer" },
                          hasMore: { type: "boolean" },
                        },
                      },
                    },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
          },
        },
      },
      "/podcasts/episodes/{episodeId}/playback": {
        post: {
          tags: ["Podcasts"],
          summary: "Emitir token y URL firmada de reproduccion para un episodio",
          ...requireAuth,
          parameters: [
            { name: "episodeId", in: "path", required: true, schema: { type: "integer" } },
          ],
          responses: {
            "200": {
              description: "URL firmada y expiracion",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["url", "expiresAt"],
                    properties: {
                      url: { type: "string" },
                      expiresAt: { type: "integer" },
                    },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
          },
        },
      },
      "/podcasts/episodes/{episodeId}/stream": {
        get: {
          tags: ["Podcasts"],
          summary: "Stream de audio de un episodio autenticado por firma HMAC (soporta Range 206/416)",
          security: [],
          parameters: [
            { name: "episodeId", in: "path", required: true, schema: { type: "integer" } },
            { name: "u", in: "query", required: true, schema: { type: "integer" } },
            { name: "exp", in: "query", required: true, schema: { type: "integer" } },
            { name: "sig", in: "query", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "Flujo completo de audio" },
            "206": { description: "Contenido parcial (Range)" },
            "302": { description: "Redireccion cuando PODCAST_STREAM_MODE=redirect" },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
            "416": { description: "Rango no satisfacible (Range Not Satisfiable)" },
            "503": errorResponses["503"],
          },
        },
      },
      "/podcasts/episodes/{episodeId}/download": {
        post: {
          tags: ["Podcasts"],
          summary: "Emitir token y URL firmada de descarga para un episodio",
          ...requireAuth,
          parameters: [
            { name: "episodeId", in: "path", required: true, schema: { type: "integer" } },
          ],
          responses: {
            "200": {
              description: "URL firmada de descarga y expiracion; no incluye la URL original del enclosure",
              headers: {
                "Cache-Control": {
                  description: "Siempre no-store",
                  schema: { type: "string" },
                },
              },
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["url", "expiresAt"],
                    properties: {
                      url: { type: "string" },
                      expiresAt: { type: "integer" },
                    },
                  },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
          },
        },
        get: {
          tags: ["Podcasts"],
          summary:
            "Descargar el archivo original de un episodio mediante proxy (Content-Disposition attachment; soporta Range 206/416)",
          security: [],
          parameters: [
            { name: "episodeId", in: "path", required: true, schema: { type: "integer" } },
            { name: "u", in: "query", required: true, schema: { type: "integer" } },
            { name: "exp", in: "query", required: true, schema: { type: "integer" } },
            { name: "sig", in: "query", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": {
              description: "Archivo original con Content-Disposition attachment",
              headers: {
                "Content-Disposition": {
                  description: "Nombre de archivo saneado (filename ASCII y filename* UTF-8)",
                  schema: { type: "string" },
                },
              },
            },
            "206": {
              description: "Contenido parcial (Range) con Content-Disposition attachment",
              headers: {
                "Content-Disposition": {
                  description: "Nombre de archivo saneado (filename ASCII y filename* UTF-8)",
                  schema: { type: "string" },
                },
                "Content-Range": {
                  description: "Rango devuelto por el origen",
                  schema: { type: "string" },
                },
                "Accept-Ranges": {
                  description: "Rangos aceptados por el origen",
                  schema: { type: "string" },
                },
              },
            },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
            "416": { description: "Rango no satisfacible (Range Not Satisfiable)" },
            "503": errorResponses["503"],
          },
        },
      },
      "/podcasts/episodes/{episodeId}/progress": {
        get: {
          tags: ["Podcasts"],
          summary: "Consultar progreso de un episodio",
          ...requireAuth,
          parameters: [
            { name: "episodeId", in: "path", required: true, schema: { type: "integer" } },
          ],
          responses: {
            "200": {
              description: "Progreso actual del episodio",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["progress"],
                    properties: {
                      progress: {
                        type: ["object", "null"],
                        properties: {
                          positionSec: { type: "integer" },
                          durationSec: { type: ["integer", "null"] },
                          completed: { type: "boolean" },
                          completedAt: { type: ["integer", "null"] },
                          updatedAt: { type: "integer" },
                        },
                      },
                    },
                  },
                },
              },
            },
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
          },
        },
        put: {
          tags: ["Podcasts"],
          summary: "Actualizar progreso y sesion de escucha de un episodio (idempotente)",
          ...requireAuth,
          parameters: [
            { name: "episodeId", in: "path", required: true, schema: { type: "integer" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["sessionId", "sequence", "positionSec", "listenedMs"],
                  properties: {
                    sessionId: { type: "string" },
                    sequence: { type: "integer", minimum: 0 },
                    positionSec: { type: "number", minimum: 0 },
                    durationSec: { type: ["number", "null"] },
                    listenedMs: { type: "number", minimum: 0 },
                    completed: { type: "boolean" },
                    occurredAt: { type: "integer" },
                    source: { type: "string", enum: ["web", "android", "desktop"] },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Progreso actualizado" },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
            "422": errorResponses["422"],
          },
        },
        post: {
          tags: ["Podcasts"],
          summary: "Alias POST de actualizacion de progreso (compatible con sendBeacon/keepalive)",
          ...requireAuth,
          parameters: [
            { name: "episodeId", in: "path", required: true, schema: { type: "integer" } },
          ],
          responses: {
            "200": { description: "Progreso actualizado" },
            "400": errorResponses["400"],
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
            "422": errorResponses["422"],
          },
        },
      },
      "/podcasts/episodes/{episodeId}/dismiss": {
        post: {
          tags: ["Podcasts"],
          summary: "Descartar un episodio de Continuar escuchando",
          ...requireAuth,
          parameters: [
            { name: "episodeId", in: "path", required: true, schema: { type: "integer" } },
          ],
          responses: {
            "200": {
              description: "Resultado del descarte",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["dismissed"],
                    properties: { dismissed: { type: "boolean" } },
                  },
                },
              },
            },
            "401": errorResponses["401"],
            "403": errorResponses["403"],
            "404": errorResponses["404"],
          },
        },
      },
    },
    components: {
      securitySchemes: bearer,
      schemas: {
        Error: errorSchema,
        ErrorDetail: { type: "object", required: ["field", "message"], properties: { field: { type: "string" }, message: { type: "string" } } },
        Station: stationSchema,
        User: userSchema,
        AuthResponse: authResponseSchema,
        Favorite: favoriteSchema,
        HistoryEntry: historyEntrySchema,
        Suggestion: suggestionSchema,
        StatsTopEntry: statsTopEntrySchema,
        StatsTimelineEntry: statsTimelineEntrySchema,
        StatsHabitEntry: statsHabitEntrySchema,
        StatsGenreEntry: statsGenreEntrySchema,
        StatsCountryEntry: statsCountryEntrySchema,
        StatsRecentEntry: statsRecentEntrySchema,
        PodcastSummary: podcastSummarySchema,
        PodcastEpisode: podcastEpisodeSchema,
        PodcastQueue: podcastQueueSchema,
        PodcastListSummary: podcastListSummarySchema,
        PodcastShare: podcastShareSchema,
        SharedContent: sharedContentSchema,
        SharedEpisode: sharedEpisodeSchema,
        PodcastList: podcastListSchema,
        SmartListRules: smartListRulesSchema,
        PodcastListPreview: podcastListPreviewSchema,
        PodcastSearchResult: podcastSearchResultSchema,
        PodcastStatsSummary: podcastStatsSummarySchema,
        PodcastStatsTopPodcast: podcastStatsTopPodcastSchema,
        PodcastStatsTopEpisode: podcastStatsTopEpisodeSchema,
        PodcastStatsCategory: podcastStatsCategorySchema,
        PodcastStatsRecent: podcastStatsRecentSchema,
      },
    },
  };
}

function pick<T extends Record<string, unknown>, K extends keyof T>(obj: T, keys: readonly K[]): Pick<T, K> {
  const out = {} as Pick<T, K>;
  for (const key of keys) {
    out[key] = obj[key];
  }
  return out;
}