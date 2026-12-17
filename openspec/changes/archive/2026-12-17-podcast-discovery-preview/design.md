# Design

## Context

Ver `proposal.md` para la motivación. La pantalla de Descubrir (`/podcasts/descubrir`) usa `PodcastSearchResultCard` tanto para los resultados de búsqueda como para el ranking de populares. Los resultados (`PodcastSearchResult`) solo contienen metadatos y `feedUrl`; los episodios no vienen del directorio externo.

El backend ya ofrece `POST /api/v1/podcasts/resolve` con `{ feedUrl }`: valida y descarga el feed con protección SSRF, persiste podcast y episodios en el catálogo global sin crear suscripción, reutiliza los datos si el feed se resolvió hace menos de una hora y devuelve `{ podcast, episodes }` con hasta 20 episodios recientes, progreso y favoritos del usuario. La reproducción (`useEpisodePlayback` / `usePlayerStore.playEpisode`) no exige suscripción y publica el episodio como actual de la cola mediante `PUT /api/v1/podcasts/queue/current`, dejando el anterior al principio de «A continuación».

El proyecto ya tiene un patrón de diálogo modal accesible (`EpisodeDetailDialog`): fondo con blur, cierre por botón/Escape/clic fuera, bloqueo de scroll y devolución del foco.

## Goals / Non-Goals

**Goals:**

- Añadir una previsualización modal desde las tarjetas de búsqueda y populares con los 10 últimos episodios y reproducción inmediata sin suscribirse.
- Reutilizar sin cambios el contrato de API existente, de forma que la app móvil pueda replicar el mismo flujo.
- Mantener el comportamiento actual del botón «Suscribirse» de las tarjetas y de la ficha `/podcasts/:podcastId`.

**Non-Goals:**

- Cambiar endpoints, esquema de base de datos o lógica de suscripciones/reproducción del backend.
- Añadir acciones de cola manual, listas, favorito, descarga o ficha de episodio dentro de la previsualización.
- Restringir acciones en la ficha del podcast para usuarios no suscritos.
- Implementar la app móvil en este change.

## Decisions

### Reutilizar `POST /api/v1/podcasts/resolve` como carga de previsualización

- **Decisión:** al abrir el modal se llama a `resolvePodcastFeed(feedUrl)` (función ya existente en `apps/web/src/lib/api.ts`) y se muestran los 10 primeros elementos de `episodes.items`.
- **Motivo:** evita cambios de API, reutiliza la ingesta segura y cacheada del backend y deja el mismo contrato disponible para móvil. El límite de 10 se aplica en el cliente porque la respuesta ya está acotada a 20 episodios y el payload no es problemático.
- **Alternativas descartadas:** un endpoint nuevo `GET /podcasts/preview` o un parámetro `limit` en `resolve` (cambio de API innecesario); pedir episodios al proveedor de directorio (Apple/Podcast Index no garantizan el listado completo ni reproducible).

### Estado del modal centralizado en `PodcastSearch`

- **Decisión:** `PodcastSearch` mantiene el `feedUrl` (o resultado) seleccionado para la previsualización y renderiza un único `PodcastPreviewDialog`. `PodcastSearchResultCard` recibe un callback `onPreview` y `TopPodcastsSection` lo propaga.
- **Motivo:** una sola instancia del modal y de la consulta de resolución; evita duplicar estado y peticiones por tarjeta.
- **Alternativa descartada:** que cada tarjeta gestione su propio modal, con más complejidad de foco y consultas repetidas.

### Carga y estados con React Query

- **Decisión:** la resolución se modela como consulta cacheada por `feedUrl` (clave propia de previsualización, `staleTime` corto) con estados de carga y error, y botón de reintento que vuelve a lanzar la petición. Cerrar el modal descarta la vista sin afectar a la reproducción.
- **Motivo:** reabrir el mismo podcast en la sesión evita repetir la petición; el backend además cachea la resolución una hora. Los errores del feed se muestran dentro del modal sin cerrarlo.
- **Nota:** la llamada persiste el podcast en el catálogo global (comportamiento ya existente de `resolve`); no crea suscripción.

### Fila compacta y reproducción con el reproductor existente

- **Decisión:** crear una fila compacta específica dentro del modal que use `useEpisodePlayback(episode, podcast)` y muestre título, fecha, duración, progreso y un único botón reproducir/pausar/reintentar. No reutilizar `EpisodeRow`.
- **Motivo:** `EpisodeRow` incluye cola, listas, favorito, descarga y apertura de la ficha de episodio, que quedan fuera del alcance. `useEpisodePlayback` ya cubre estado actual, pausa/reanudación, reintento y la llamada al reproductor que registra el episodio en la cola.
- **Alternativa descartada:** reutilizar `EpisodeRow` con un modo compacto; añade condicionales a un componente usado en muchas vistas y arrastra acciones no deseadas.

### Suscripción y «Ver todos»

- **Decisión:** el botón del modal muestra «Suscribirse» o «Suscrito» según `podcast.isSubscribed` (y el éxito de la mutación). Suscribirse llama a `subscribePodcast({ feedUrl })`, muestra aviso, actualiza el estado local y invalida `podcast-subscriptions` y `podcast-home`, igual que el resto de la app. «Ver todos» es un enlace a `/podcasts/:podcastId` que cierra el modal al navegar.
- **Motivo:** reutiliza la mutación y las claves de caché existentes; la ficha no necesita cambios.

### Interacción en la tarjeta y accesibilidad

- **Decisión:** seguir el patrón de `EpisodeRow`: el título es un botón accesible que abre la previsualización y el clic en zonas no interactivas de la tarjeta también la abre; los clics en botones/enlaces internos (en especial «Suscribirse») se ignoran o detienen su propagación. El modal reutiliza el patrón de foco de `EpisodeDetailDialog` (foco inicial en cerrar, trampa de tabulador, Escape, clic fuera, devolución del foco al disparador, bloqueo de scroll, `role="dialog"` y `aria-modal`).
- **Motivo:** coherencia con la ficha de episodio existente y accesibilidad por teclado y lector de pantalla.

## Risks / Trade-offs

- **Resolución lenta o fallida de feeds:** abrir un podcast puede tardar en descargar el RSS o fallar por feed caído → se muestra estado de carga y error con reintento dentro del modal; no se bloquea la lista de Descubrir.
- **Catálogo global con podcasts previsualizados:** resolver persiste el feed aunque el usuario no se suscriba → es el comportamiento actual de `resolve`; el refresco periódico solo cubre suscriptores, pero reabrir el modal revalida si pasó más de una hora.
- **Reproducción sin suscripción y acciones de biblioteca:** el episodio reproducido puede acabar en la cola o en progreso sin suscripción → es comportamiento aceptado y coherente con la API actual; la ficha conserva sus acciones.
- **Estado de suscripción desactualizado en la tarjeta:** las tarjetas de búsqueda no muestran estado de suscripción → el modal usa el `isSubscribed` devuelto por `resolve` y el estado local tras suscribirse; las listas relacionadas se invalidan.
- **Contrato compartido con móvil:** cualquier cambio futuro en `resolve` (por ejemplo, límite de episodios) afectaría a ambos clientes → el diseño fija el contrato actual y el recorte a 10 en cliente.

## Migration Plan

Sin migración de datos ni cambios de backend. El cambio se despliega solo en la interfaz web; para revertir basta con retirar la apertura del modal y el componente nuevo, sin afectar a datos ni al catálogo global.
