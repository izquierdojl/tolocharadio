# Tasks

## 1. API y modelo de datos de preferencias de inicio

- [x] 1.1 Añadir `defaultPodcastView` al esquema de usuarios y tipos de API (`apps/api/src/db/schema.ts`, `config/env.ts`, `context.ts`) y generar la migración aditiva con `npm run db:generate --workspace @tolocharadio/api`; verificar que existe la migración `ALTER TABLE ... default_podcast_view` con default `inicio` y que `npm run typecheck --workspace @tolocharadio/api` pasa.
- [x] 1.2 Ampliar `defaultView` con `estadisticas` y `mis-emisoras`, validar y persistir `defaultPodcastView` en `routes/users.ts` y `services/auth.ts`, devolver ambos en los datos públicos del perfil e incluir `defaultSection`, `defaultView` y `defaultPodcastView` en el esquema OpenAPI de `openapi.ts`; verificar que la API acepta los nuevos valores y rechaza los inválidos.
- [x] 1.3 Añadir/actualizar pruebas de API para `PATCH /api/v1/users/me` (valores válidos de Radio y Podcasts, inválidos, actualización parcial y compatibilidad) y para `GET /api/v1/users/me` (valores por defecto y migración de usuario existente); ejecutar `npm run test --workspace @tolocharadio/api` y verificar que pasan.

## 2. Ruta inicial y configuración agrupada en el perfil web

- [x] 2.1 Actualizar `apps/web/src/lib/types.ts` y `apps/web/src/lib/defaultView.ts` con las cinco opciones de Radio, las siete de Podcasts (por defecto `inicio`) y la resolución de `defaultEntryPath()` según `defaultSection`; ampliar `apps/web/src/lib/defaultView.test.ts` con todas las rutas, valores por defecto y desconocidos, y ejecutar `npm run test --workspace @tolocharadio/web -- src/lib/defaultView.test.ts` verificando que pasa.
- [x] 2.2 Sustituir los formularios de vista inicial y sección inicial en `apps/web/src/pages/Profile.tsx` por un único bloque «Inicio» con sección inicial, vista inicial de Radio y vista inicial de Podcasts, un solo botón Guardar que envíe solo los campos modificados y oculte las opciones de Podcasts cuando `features.podcasts` sea `false`; añadir pruebas de renderizado/unitarias del perfil (guardado conjunto, error y ocultación de Podcasts) y verificar con `npm run test --workspace @tolocharadio/web`.
- [x] 2.3 Actualizar `docs/uso.md` con la nueva configuración de inicio por sección en el perfil y verificar que la descripción coincide con los textos y rutas implementados.

## 3. Cabecera, navegación colapsada y menús

- [x] 3.1 Unificar en `apps/web/src/components/AppShell.tsx` la navegación de Radio y Podcasts para mostrar solo la etiqueta de la opción activa desde `sm`, dejando el resto como iconos con `title` y `sr-only`; verificar en 640, 768, 1024 y 1280 px que no hay desbordamiento horizontal y que la opción activa se ve en ambas secciones.
- [x] 3.2 Mover `ViewModeToggle` y el enlace GitHub al menú desplegable de usuario en escritorio y al menú hamburguesa móvil con el orden Perfil, Tema, Vista tarjeta/lista, GitHub, Acerca de..., Cerrar sesión, manteniendo el icono de GitHub en la cabecera solo para invitados de escritorio; extraer el icono de GitHub si hace falta para no duplicar el SVG y verificar cierre del menú al seleccionar.
- [x] 3.3 Añadir pruebas de renderizado de `AppShell` (o del menú y navegación) que cubran el orden de acciones en escritorio y móvil, la ausencia de iconos sueltos de GitHub/Vista con sesión, el icono de GitHub del invitado y las etiquetas accesibles de la nav colapsada; ejecutar `npm run test --workspace @tolocharadio/web` y verificar que pasan.
- [x] 3.4 Hacer que el selector `Radio | Podcasts` de la cabecera navegue a la vista inicial configurada de la sección elegida (`defaultView` o `defaultPodcastView`) mediante `defaultPathForSection`, sin alterar las preferencias guardadas; añadir pruebas del helper en `defaultView.test.ts` y verificar que pasan.

## 4. «Acerca de» y README raíz

- [x] 4.1 Añadir en `apps/web/src/components/AboutModal.tsx` la fila «Cliente Android» con enlace a `https://www.github.com/izquierdojl/tolocharadio-android` en nueva pestaña con `rel="noopener noreferrer"`; añadir prueba de renderizado que verifique texto, URL, `target` y `rel`, y ejecutar `npm run test --workspace @tolocharadio/web`.
- [x] 4.2 Añadir en `README.md` raíz el apartado «Clientes» con la aplicación web/escritorio y el cliente Android enlazado a `https://github.com/izquierdojl/tolocharadio-android`; verificar que los enlaces del apartado apuntan a las URLs correctas.

## 5. Integración y verificación

- [x] 5.1 Ejecutar `npm run verify:full` (typecheck, lint, tests y build) y corregir cualquier fallo antes de dar la implementación por terminada.
- [x] 5.2 Confirmar en Docker con `docker compose up --build -d`, aplicar la migración y verificar con smoke que se guardan y redirigen las preferencias de Radio y Podcasts, que la nav colapsa igual en ambas secciones, que los menús tienen el orden acordado y que «Acerca de» muestra el enlace Android.
- [x] 5.3 Revisar visualmente en 360, 640, 768, 1024 y 1280 px y en temas claro y oscuro el perfil, la cabecera, los menús y el modal «Acerca de», sin desbordamientos ni pérdida de accesibilidad.

## Workflow follow-up

- Archivar el change, sincronizar las specs (`web-ui`, `auth`, `about-modal`) y commitear todo el código y artefactos antes de fusionar a `main`.
- Desde `main` actualizado y con CI en verde, generar la release con `node scripts/bump.js minor`, esperar al CI del commit de release y publicar con `git push origin main` y `git push origin --tags`.
