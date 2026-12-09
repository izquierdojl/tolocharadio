# Design

## Context

Ver `proposal.md` (Why). El diálogo se monta actualmente dentro de `AboutSection`, que vive dentro de los menús desplegables de `AppShell`. Esos menús combinan `fade-slide-enter` (deja un `transform` activo por `animation-fill-mode: both`) y `overflow-hidden`; además, la cabecera usa `backdrop-blur`. Ese conjunto convierte a ancestros del diálogo en bloque contenedor de elementos `fixed` y recorta el resultado, de ahí que se vean cortados la versión y el resto de filas. En ventanas bajas, el diálogo tampoco cabe en el viewport.

## Goals / Non-Goals

**Goals:**
- Que el diálogo se renderice cubriendo el viewport, sin recortes de ningún menú.
- Mantener el diálogo controlado y reutilizable, con el mismo contenido y comportamiento de cierre.
- Que quepa en ventanas pequeñas con scroll interno del contenido.

**Non-Goals:**
- Rediseñar el contenido del diálogo ni añadir nuevas fuentes de datos.
- Introducir un sistema genérico de modales o portales para toda la aplicación.
- Cambiar el comportamiento de los enlaces externos ni de la comprobación de versión.

## Decisions

- **Elevar el diálogo a `AppShell` con un store Zustand ligero (`stores/aboutModal.ts`)** en lugar de usar `createPortal` dentro de `AboutSection`.
  - Motivo: con solo portar el nodo, el manejador de clic-fuera del menú de usuario seguiría cerrando el menú al pulsar dentro del diálogo; eso desmontaría `AboutSection` y con él el diálogo. Al elevar el estado, el diálogo sobrevive al cierre del menú.
  - Además, se cierra el menú al abrir el diálogo para que no quede abierto detrás de la superposición.
  - Alternativa descartada: quitar `overflow-hidden`/animación a los menús; no resuelve el bloque contenedor de `backdrop-blur`/`transform` y empeora la estética de los menús.
  - Se sigue el patrón ya existente de `stores/episodeDetail.ts` + un único diálogo montado en `AppShell`.

- **Mantener `AboutModal` como componente controlado** (`open`, `onClose`). `AppShell` lee el store y le pasa las props, igual que hace con otros diálogos. Así el componente sigue siendo fácil de probar y no acopla la presentación al store.

- **Altura máxima y scroll interno** en la tarjeta: `max-h-[calc(100dvh-2rem)]` (el `p-4` de la superposición ya reserva 2rem) con `flex flex-col` y `overflow-y-auto` en el cuerpo. La cabecera con el botón de cierre queda fuera del área con scroll.

- **`AboutSection` pasa a ser solo el botón** que invoca `open()` y, opcionalmente, cierra el menú que lo contiene mediante un callback `onOpen`, sin montar el diálogo.

## Risks / Trade-offs

- **Un único diálogo global** → si en el futuro se abre desde otro sitio, basta con usar el store; no hay riesgo de instancias duplicadas.
- **Cierre del menú al abrir** → cambia el estado visual del menú, pero el diálogo toma el foco visual y el menú no debe quedar detrás; no afecta a la navegación.
- **`100dvh` en navegadores antiguos** → la base del proyecto ya usa `dvh` (p. ej. `min-h-dvh`), así que no se introduce un requisito nuevo de compatibilidad.
- **Scroll interno en pantallas muy pequeñas** → el contenido sigue siendo accesible; la cabecera y el botón de cierre permanecen visibles.

## Migration Plan

No hay migración de datos ni de API. El cambio se despliega con el frontend; para revertir basta con restaurar los componentes y eliminar el store.
