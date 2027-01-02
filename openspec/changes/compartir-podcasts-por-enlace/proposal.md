# Proposal

## Why

Hoy no se puede enseñar un episodio o un podcast a alguien sin cuenta: todas las rutas de podcasts exigen sesión. Hace falta un enlace que abra solo ese contenido, utilizable desde la web y desde la aplicación móvil que consume la API, sin dar acceso al resto del servidor.

## What Changes

- Un usuario con sesión puede crear un enlace para **un episodio** o para **un podcast** (su ficha y sus episodios activos).
- Quien recibe el enlace ve y escucha ese contenido sin cuenta, en una página propia. No accede a nada más, ni a datos de quien comparte.
- Los enlaces **caducan**: 30 días por defecto, entre 1 y 365 a elección. No hay enlaces permanentes.
- Cada usuario ve sus enlaces activos y puede **retirarlos**; un enlace retirado deja de funcionar.
- Un enlace a un episodio puede empezar en un momento concreto (`?t=segundos`).
- Web: acción «Compartir» en la ficha del episodio y en la del podcast, con el menú de compartir del sistema cuando exista y copia al portapapeles; gestión de enlaces en el perfil.
- API: endpoints autenticados de gestión y endpoints públicos limitados al enlace, documentados en OpenAPI para la aplicación móvil.
- El administrador puede desactivar la función con `PODCAST_SHARING_ENABLED=false`. `GET /api/v1/config` anuncia la capacidad y sus límites.
- La poda del catálogo conserva los episodios con un enlace vigente.

Fuera de alcance: la interfaz de la [aplicación Android](https://github.com/izquierdojl/tolocharadio-android), que vive en otro repositorio, compartir listas personales o emisoras de radio, enlaces con contraseña, descarga desde el enlace, clips y estadísticas de visitas.

## Capabilities

### New Capabilities

- `podcast-sharing`: creación, caducidad, retirada y consumo público de enlaces a un episodio o a un podcast, con sus límites de acceso y su interfaz web.

### Modified Capabilities

- `podcast-catalog`: la poda de episodios protege también los que tienen un enlace vigente.
- `public-api`: la configuración pública incluye la capacidad y los límites de los enlaces compartidos.

## Impact

- **Seguridad**: es el primer acceso anónimo a contenido de podcasts y consume ancho de banda del servidor. Requiere aprobación humana antes de implementarse.
- API: tabla y migración nuevas (solo añaden), servicio y rutas de enlaces, proxy de audio compartido con `routes/podcasts.ts`, poda del catálogo, `/config`, `openapi.ts` y entrega del HTML de la página pública en `app.ts`.
- Web: ruta pública `/compartido/:token` fuera del shell, diálogo de compartir, sección en el perfil, cliente de API y exclusión de la ruta en el Service Worker.
- Configuración: variable nueva en `.env.example`, `docker-compose.yml` y `docs/`.
- Sin dependencias nuevas ni cambios incompatibles en los endpoints existentes.
