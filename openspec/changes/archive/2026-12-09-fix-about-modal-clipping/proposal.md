# Proposal

## Why

El diálogo "Acerca de..." se renderiza dentro del menú desplegable de usuario (y del menú móvil), cuya animación crea un bloque contenedor para elementos `position: fixed` y cuyo `overflow-hidden` recorta el contenido. El resultado es que el modal aparece cortado y no se ven bien la versión ni el resto de datos. Además, en ventanas de poca altura el diálogo puede exceder el viewport sin ofrecer scroll.

## What Changes

- Renderizar el diálogo "Acerca de..." al nivel de `AppShell`, fuera de los menús desplegables, para que cubra el viewport y no lo recorte ningún contenedor.
- Mantener el botón "Acerca de..." en el menú de escritorio y en el menú móvil, que pasarán a abrir el diálogo mediante un estado global ligero (Zustand).
- Cerrar el menú correspondiente al abrir el diálogo, para que no quede abierto detrás de la superposición.
- Limitar la altura del diálogo al viewport y permitir scroll interno del contenido, manteniendo visibles la cabecera y el botón de cierre.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `about-modal`: se concreta que el diálogo se muestra por encima del resto de la interfaz sin recortes y que se adapta a ventanas pequeñas con scroll interno.

## Impact

- `apps/web/src/components/AboutModal.tsx`: altura máxima y scroll interno.
- `apps/web/src/components/AboutSection.tsx`: pasa a ser un botón que abre el diálogo global.
- `apps/web/src/components/AppShell.tsx`: renderiza el diálogo una sola vez y conecta ambos menús.
- `apps/web/src/stores/aboutModal.ts` (nuevo): estado de apertura del diálogo.
- Sin cambios en la API, en dependencias ni en el backend.
