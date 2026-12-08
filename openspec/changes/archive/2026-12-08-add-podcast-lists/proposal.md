# Proposal

## Why

Hoy un usuario solo puede agrupar episodios en la cola, que se vacía al escuchar, o en favoritos, que son un único cajón sin orden propio. Faltan listas con nombre, ordenadas y persistentes, expuestas en la API para que también las consuma la futura aplicación Android.

## What Changes

- Listas de episodios manuales y privadas de cada usuario: crear, renombrar, borrar, añadir, quitar y reordenar episodios.
- Nuevos endpoints bajo `/api/v1/podcasts/lists`, con reordenación protegida por revisión, altas y bajas idempotentes y documentación OpenAPI.
- Reproducir una lista la inserta delante de la cola de reproducción: la cola sigue gobernando la reproducción y la lista no cambia.
- La poda de episodios antiguos de un feed pasa a conservar los episodios incluidos en una lista.
- `GET /api/v1/config` anuncia la capacidad `podcastLists` y sus límites.
- Web: vistas de listas, acción «Añadir a lista» en los episodios y «Reproducir lista».

Fuera de alcance: la aplicación Android, la sincronización offline, las listas automáticas por reglas y compartir listas.

## Capabilities

### New Capabilities

- `podcast-lists`: listas personalizadas de episodios por usuario, su API, su reproducción a través de la cola y sus vistas web.

### Modified Capabilities

- `podcast-catalog`: la poda de episodios protege también los incluidos en listas.
- `public-api`: la configuración pública incluye la capacidad y los límites de las listas.
- `web-ui`: la cabecera de Podcasts rotula solo la opción activa para que quepa con la entrada «Listas».

## Impact

- API: esquema y migración nueva (dos tablas), servicio y rutas de listas, servicio de cola, poda del catálogo, `/config` y `openapi.ts`.
- Web: rutas, navegación de la sección Podcasts, cliente de API, filas y ficha de episodio.
- Sin dependencias nuevas ni cambios incompatibles en endpoints existentes.
