# Proposal

## Why

En la pantalla de Descubrir, las tarjetas de resultados de búsqueda y del ranking de populares solo ofrecen el botón «Suscribirse». Para ver los últimos episodios de un podcast o reproducir uno sin comprometerse a una suscripción, el usuario debe suscribirse primero, aunque la API de reproducción ya no exige suscripción. Esto añade fricción innecesaria al descubrimiento.

## What Changes

- Pulsar una tarjeta de búsqueda o del ranking de populares (fuera del botón «Suscribirse») abre un modal de previsualización del podcast.
- El modal resuelve el feed mediante el endpoint existente `POST /api/v1/podcasts/resolve` (sin crear suscripción) y muestra hasta los **10 últimos episodios** de forma compacta.
- Cada episodio del modal ofrece únicamente **Reproducir/Pausar** (y reintentar si falla). Reproducir usa el reproductor existente y registra el episodio como «En reproducción» en la cola sincronizada.
- El modal incluye el botón **Suscribirse/Suscrito** y el enlace **Ver todos** hacia la ficha `/podcasts/:podcastId`.
- No se añaden acciones de cola manual, listas, favorito, descarga ni ficha de episodio en el modal.
- Sin cambios en la API ni en el backend. La ficha del podcast mantiene su comportamiento actual (todas sus acciones aunque el usuario no esté suscrito).

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `podcast-library`: se añade el comportamiento de previsualización de podcasts desde Descubrir (modal, lista compacta de últimos episodios, reproducción sin suscripción, suscripción desde el modal, enlace a la ficha y estados de carga/error/accesibilidad).

## Impact

- Frontend web: `apps/web/src/pages/podcasts/PodcastSearch.tsx`, `apps/web/src/components/podcasts/PodcastSearchResultCard.tsx`, `apps/web/src/components/podcasts/TopPodcastsSection.tsx` y un nuevo componente de modal de previsualización; pruebas de componentes/página.
- API: sin cambios. Se reutiliza `POST /api/v1/podcasts/resolve`, `POST /api/v1/podcasts/subscriptions` y el flujo existente de reproducción/cola.
- Dependencias y datos: sin cambios de esquema ni dependencias nuevas.
