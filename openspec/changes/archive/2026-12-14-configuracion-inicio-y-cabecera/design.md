# Design

## Context

Ver `proposal.md` para la motivación. El estado actual relevante:

- La tabla `users` almacena `default_view` (enum de tres valores de Radio) y `default_section` (`radio` | `podcasts`). `PATCH /api/v1/users/me` valida ambos con Zod y `AuthService.updateProfile`. El esquema OpenAPI del usuario no documenta `defaultSection`.
- `defaultEntryPath()` en `apps/web/src/lib/defaultView.ts` devuelve siempre `/podcasts` cuando `defaultSection` es `podcasts`; para Radio mapea `explorar`, `favoritos` e `historial`.
- En `AppShell.tsx`, la navegación de Radio muestra todas las etiquetas desde `lg` y la de Podcasts deja solo la activa (con `hidden lg:inline`), por lo que el comportamiento difiere entre secciones y por debajo de `lg` no se ve ninguna etiqueta activa. En escritorio con sesión, GitHub y `ViewModeToggle` son iconos sueltos en la cabecera; en móvil el orden de acciones del menú hamburguesa difiere del menú de usuario de escritorio.
- `AboutModal.tsx` solo enlaza al repositorio principal. El README raíz no menciona el cliente Android.

## Goals / Non-Goals

**Goals:**

- Preferencias de inicio por sección persistentes en el perfil y compatibles con clientes existentes.
- Configuración de inicio agrupada en el perfil, con un solo guardado y ocultando Podcasts si la capacidad está desactivada.
- Navegación superior homogénea y colapsada en Radio y Podcasts.
- Menús de usuario y hamburguesa con el mismo orden de acciones, sin iconos sueltos de GitHub ni cambio de vista en la cabecera autenticada de escritorio.
- Enlace al cliente Android en «Acerca de...» y en el README raíz.

**Non-Goals:**

- Cambiar el contrato de autenticación, tokens o sesiones.
- Añadir valores de vista para Podcasts fuera de las siete entradas de la navegación.
- Sincronizar el modo tarjeta/lista en el servidor (sigue en localStorage).
- Modificar la app Android ni el cliente de escritorio.

## Decisions

### Modelo de datos y API aditivo

- Mantener `defaultSection` y ampliar `defaultView` con `estadisticas` y `mis-emisoras`.
- Añadir `defaultPodcastView` (texto, no nulo, default `inicio`) con los valores `inicio`, `descubrir`, `suscripciones`, `cola`, `listas`, `favoritos` y `estadisticas`.
- Actualizar en cadena: `schema.ts`, migración Drizzle generada (`ALTER TABLE users ADD default_podcast_view ...`), `config/env.ts` (tipos `UserDefaultView`/`UserDefaultPodcastView` y `PublicUser`), `context.ts`, `routes/users.ts` (Zod), `services/auth.ts` (validación y `toPublicUser`), `openapi.ts` (incluir también `defaultSection`, hoy ausente) y `apps/web/src/lib/types.ts`.
- **Por qué aditivo**: evita romper clientes existentes que envían o leen `defaultView`/`defaultSection`, no requiere migración destructiva y mantiene compatibilidad con Android/escritorio. Alternativa descartada: sustituir `defaultView` por un objeto o renombrarlo, que rompería el contrato actual.

### Resolución de ruta inicial

- En `lib/defaultView.ts`, mantener `DEFAULT_VIEW_OPTIONS` para Radio con las cinco opciones y añadir `DEFAULT_PODCAST_VIEW_OPTIONS` con las siete rutas:
  - Radio: `explorar -> /explorar`, `favoritos -> /favoritos`, `historial -> /historial`, `estadisticas -> /estadisticas`, `mis-emisoras -> /mis-emisoras`.
  - Podcasts: `inicio -> /podcasts`, `descubrir -> /podcasts/descubrir`, `suscripciones -> /podcasts/suscripciones`, `cola -> /podcasts/cola`, `listas -> /podcasts/listas`, `favoritos -> /podcasts/favoritos`, `estadisticas -> /podcasts/estadisticas`.
- `defaultEntryPath()` elige la vista de Podcasts cuando `defaultSection === "podcasts"` y la de Radio en caso contrario; valores nulos o desconocidos caen a `inicio` (`/podcasts`) o `explorar` (`/explorar`).
- `defaultPathForSection(section, user)` comparte la misma resolución para el selector `Radio | Podcasts` de la cabecera: al pulsar una sección navega a la vista inicial configurada de esa sección sin modificar las preferencias guardadas.
- Login, Register y Home ya consumen `defaultEntryPath()`; solo cambia la función y sus pruebas. No se consulta `features.podcasts` aquí: si Podcasts está desactivado, `PodcastsGate` ya redirige a `/explorar` como hasta ahora.

### Perfil agrupado

- Sustituir los dos formularios actuales (`Vista inicial por defecto` y `Sección inicial`) por un único bloque «Inicio» con tres grupos de radio:
  1. Sección inicial (`Radio` | `Podcasts`).
  2. Vista inicial de Radio (cinco opciones).
  3. Vista inicial de Podcasts (siete opciones).
- Un solo botón Guardar deshabilitado mientras no haya cambios visibles o haya una mutación en curso. Al guardar se envía a `PATCH /api/v1/users/me` solo el diff de campos modificados (evita sobrescribir valores ocultos). Se muestra toast de éxito o error en español.
- Cuando `config.features.podcasts` es `false`, se ocultan el selector de sección Podcasts y el grupo de vista de Podcasts; el valor guardado se conserva en estado para no clobberarlo si el usuario cambia solo preferencias de Radio.
- Reutilizar el componente visual de opciones radio existente; los textos de opciones provienen de las constantes de `defaultView.ts`.

### Navegación colapsada homogénea

- En `AppShell.tsx`, unificar el renderizado de etiquetas para Radio y Podcasts:
  - La opción activa muestra su etiqueta visible desde `sm` (cuando la nav ya está visible).
  - Las no activas usan `sr-only` para conservar el nombre accesible y el atributo `title` para la ayuda emergente.
  - Se elimina la condición por `section` y el `hidden lg:inline` que ocultaba la etiqueta activa por debajo de `lg`.
- Mantener el badge de cola de Podcasts sin cambios.
- Verificar a 640, 768, 1024 y 1280 px que la cabecera no desborda; si hiciera falta, ajustar paddings/gaps de los ítems antes de tocar el selector de sección.

### Menús unificados y cabecera

- Extraer el icono de GitHub a un componente compartido (`GitHubIcon`) o reutilizar el SVG actual con un enlace de estilo `menuItem` para el menú.
- Escritorio con sesión: en la cabecera solo quedan logotipo, selector de sección, navegación y `UserMenu`. Dentro de `UserMenu`, en orden: Perfil, `ThemeToggle`, `ViewModeToggle` (con `menuItem`, `onClose` para cerrar), GitHub (enlace `target="_blank"` con `rel="noopener noreferrer"` y cierre del menú al pulsar), `AboutSection` y Cerrar sesión.
- Escritorio invitado: se conserva el icono de GitHub visible en la cabecera junto a `ThemeToggle` y Entrar.
- Menú hamburguesa móvil: tras el selector de sección y las rutas de navegación, mismo orden de acciones que escritorio; las acciones no disponibles para invitados se omiten (Tema, GitHub, Acerca de... y Entrar).
- `ViewModeToggle` y `ThemeToggle` ya soportan `menuItem`; solo se ajustan props/orden.

### «Acerca de» y README

- `AboutModal.tsx`: constante `ANDROID_REPO_URL` y fila «Cliente Android» con enlace externo (`target="_blank"`, `rel="noopener noreferrer"`, icono `ExternalLink`), junto a la fila del repositorio principal.
- `README.md` raíz: añadir sección «Clientes» con la aplicación web/escritorio (este repositorio y `docs/escritorio.md`) y el cliente Android enlazado a `https://github.com/izquierdojl/tolocharadio-android`.
- `docs/uso.md`: actualizar la descripción del perfil con la sección inicial, la vista inicial de Radio y la de Podcasts.

### Pruebas

- API: pruebas de `PATCH /users/me` con `defaultView` ampliado y `defaultPodcastView` válido/inválido, valor por defecto en registro y migración/usuario existente; comprobar que `GET /users/me` devuelve los campos.
- Web: ampliar `lib/defaultView.test.ts` con las nuevas rutas de Radio y Podcasts y valores desconocidos; pruebas de renderizado del perfil (guardado conjunto, ocultación de Podcasts) y de la navegación/menús si el entorno de test existente lo permite (Vitest + Testing Library ya usado en componentes).

## Risks / Trade-offs

- [Desbordamiento de la cabecera al mostrar la etiqueta activa desde `sm`] → Verificar anchos de 640/768/1024/1280 y ajustar paddings/gaps o el ancho del selector de sección; el movimiento de GitHub y Vista al menú libera ~90 px.
- [Sobrescribir `defaultPodcastView` guardado al ocultarlo por `features.podcasts=false`] → Enviar solo el diff de campos modificados y mantener el valor en estado.
- [Clientes estrictos con valores nuevos de `defaultView`] → Solo se amplía el enum con valores que el usuario elige explícitamente; los valores previos y el valor por defecto no cambian. `defaultPodcastView` es un campo nuevo que clientes antiguos ignoran.
- [Migración en bases existentes] → Columna nueva con `DEFAULT 'inicio' NOT NULL`; Drizzle genera la migración aditiva sin pérdida de datos.
- [Doble SVG de GitHub en cabecera y menú] → Centralizar el icono en un componente para no duplicar el path.

## Migration Plan

1. Generar migración Drizzle aditiva y aplicarla al arrancar el servidor.
2. Desplegar API y web junto con `docker compose up --build -d`; el campo nuevo tiene valor por defecto, por lo que bases y clientes antiguos siguen funcionando.
3. Rollback: revertir el código deja la columna extra inofensiva; no requiere migración inversa.
