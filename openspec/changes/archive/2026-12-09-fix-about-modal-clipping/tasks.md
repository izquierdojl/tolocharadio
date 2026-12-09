# Tasks

## 1. Estado global del diálogo

- [x] 1.1 Crear `apps/web/src/stores/aboutModal.ts` con el estado `isOpen` y las acciones `open()`/`close()`; verificar con un test unitario que abre, cierra y vuelve a abrir.
- [x] 1.2 Escribir `apps/web/src/stores/aboutModal.test.ts` cubriendo el ciclo abrir/cerrar y verificar que `npm run test --workspace @tolocharadio/web` lo pasa.

## 2. Montaje fuera de los menús

- [x] 2.1 Convertir `AboutSection` en un botón que invoca `open()` y acepta un callback `onOpen` para cerrar el menú contenedor; verificar con `npm run typecheck` que ambos puntos de uso compilan.
- [x] 2.2 Montar `AboutModal` una sola vez en `AppShell` conectado al store y pasar `onOpen` desde los menús de escritorio y móvil; verificar con `npm run typecheck` y que no queda ningún `<AboutModal>` dentro de los menús desplegables.

## 3. Adaptación al viewport

- [x] 3.1 Añadir al diálogo altura máxima `max-h-[calc(100dvh-2rem)]` con `flex flex-col` y scroll interno del cuerpo, manteniendo cabecera y botón de cierre visibles; verificar con `npm run build --workspace @tolocharadio/web` que las clases y la estructura compilan.

## 4. Verificación integrada

- [x] 4.1 Ejecutar `npm run verify` y confirmar que typecheck, lint y tests de todos los workspaces pasan.
- [x] 4.2 Probar en `npm run dev:web` con sesión iniciada: abrir "Acerca de..." desde el menú de escritorio y desde el menú móvil, comprobar que se ven la versión y todas las filas sin recortes, y que el diálogo cierra con X, Escape y clic fuera.
- [x] 4.3 Repetir la prueba con una ventana de poca altura y confirmar que el contenido hace scroll interno sin ocultar la cabecera.

## Workflow follow-up

- Archivar el change cuando la revisión esté aprobada.
- Tras archivar en `main`, ejecutar `node scripts/bump.js patch`, esperar el CI en verde y publicar el tag siguiendo la sección de versionado de `AGENTS.md`.
