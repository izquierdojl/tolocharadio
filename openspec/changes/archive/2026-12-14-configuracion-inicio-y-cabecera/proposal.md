# Proposal

## Why

El perfil solo permite configurar la sección inicial (`Radio` o `Podcasts`) y la vista inicial dentro de Radio; al elegir Podcasts siempre se entra en `/podcasts`. Además, la navegación de Radio no colapsa igual que la de Podcasts, la cabecera acumula iconos de GitHub y cambio de vista, y ni el modal «Acerca de» ni el README enlazan con el cliente Android. Unificar las preferencias de inicio y la organización de la cabecera mejora la coherencia y aprovecha mejor el espacio.

## What Changes

- Ampliar las preferencias de inicio por sección del usuario:
  - `defaultSection` (`radio` | `podcasts`) se mantiene sin cambios.
  - `defaultView` de Radio pasa a aceptar las 5 entradas de la navegación: `explorar`, `favoritos`, `historial`, `estadisticas` y `mis-emisoras` (por defecto `explorar`).
  - Nuevo campo aditivo `defaultPodcastView` con las 7 entradas de Podcasts: `inicio` (por defecto), `descubrir`, `suscripciones`, `cola`, `listas`, `favoritos` y `estadisticas`.
  - La redirección inicial tras iniciar sesión, registrarse o abrir `/` resolverá la vista de la sección activa; el selector `Radio | Podcasts` de la cabecera llevará a la vista inicial configurada de la sección elegida.
- Perfil (`/perfil`): un único bloque «Inicio» con la sección inicial, la vista inicial de Radio y la vista inicial de Podcasts, con un solo botón Guardar. Si el servidor tiene `features.podcasts=false`, se ocultan las opciones de Podcasts.
- Cabecera:
  - Radio y Podcasts comparten la misma regla de navegación colapsada: el texto solo se muestra en la opción activa desde `sm` (640 px); el resto son iconos con tooltip y nombre accesible.
  - Mover «Vista de tarjetas/lista» y «GitHub» al menú desplegable de usuario de escritorio y al menú hamburguesa móvil, con el mismo orden: Perfil, Tema, Vista tarjeta/lista, GitHub, Acerca de..., Cerrar sesión. En escritorio con sesión desaparecen ambos iconos de la barra superior; los invitados mantienen el icono de GitHub en la cabecera.
- «Acerca de...»: añadir una fila «Cliente Android» con enlace a `https://www.github.com/izquierdojl/tolocharadio-android`, abierto en nueva pestaña con `rel="noopener noreferrer"`.
- README raíz: añadir un apartado «Clientes» con la aplicación web/escritorio y el enlace al cliente Android. Actualizar `docs/uso.md` con las nuevas preferencias de inicio.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `web-ui`: navegación superior homogénea y colapsada en Radio y Podcasts; ubicación de GitHub y del cambio de vista en los menús; configuración de inicio por sección en el perfil, incluida la vista inicial de Podcasts, y redirección asociada.
- `auth`: contrato de preferencias de inicio del perfil (`defaultView` ampliado y nuevo `defaultPodcastView`), validación y valores por defecto.
- `about-modal`: contenido del modal con el enlace al cliente Android y tratamiento como enlace externo.

## Impact

- API: `apps/api/src/db/schema.ts`, nueva migración Drizzle, `apps/api/src/config/env.ts`, `context.ts`, `routes/users.ts`, `services/auth.ts`, `openapi.ts` y pruebas de API.
- Web: `apps/web/src/lib/types.ts`, `lib/defaultView.ts` y sus tests, `pages/Profile.tsx`, `components/AppShell.tsx`, `components/AboutModal.tsx`, `components/ViewModeToggle.tsx`/`ThemeToggle.tsx` si hace falta y pruebas de UI.
- Documentación: `README.md`, `docs/uso.md`.
- Sin dependencias nuevas; los cambios de API son aditivos y compatibles con clientes existentes.
