# Proposal

## Why

La barra inferior del reproductor ocupa demasiado alto en pantallas de escritorio y desaprovecha el ancho disponible. En modo podcast apila tres bandas (metadatos, transporte y progreso) y, además, la cresta dentada de la sierra sobresale 24-32 px por encima de la barra, superponiéndose al contenido y obligando a reservar 208 px fijos al final de `<main>` aunque el reproductor esté vacío o sea de radio. El resultado es una barra de ~212 px en podcast con grandes huecos horizontales a ambos lados del transporte centrado.

La silueta de la sierra sigue siendo un rasgo característico, pero puede integrarse como marca de agua sutil dentro de la barra en lugar de ocupar espacio exterior, dejando un borde superior recto y una barra más estrecha en altura.

## What Changes

- Se elimina la cresta dentada que sobresale por encima de la barra en todos los estados (vacío, radio y podcast). La barra pasa a tener borde superior recto y se integra la silueta de la sierra como transparencia tenue de fondo dentro de la propia barra, decorativa y sin capturar interacción.
- En modo podcast de escritorio, la barra pasa de tres filas a dos:
  - fila superior: miniatura, distintivo, título, autor y controles de volumen y cerrar;
  - fila inferior integrada: transporte (`-15 s`, play/pausa, `+30 s`), tiempo actual, barra de progreso, duración y selector de velocidad en una sola línea.
- El transporte de podcasts deja de ocupar una fila propia centrada en escritorio; se integra horizontalmente con el progreso. En móvil mantiene la agrupación centrada, pero comparte fila con el selector de velocidad para que la fila de progreso quede reducida a tiempos y deslizador.
- En modo radio de escritorio se mantiene una sola fila compacta, con la misma cabecera recta, silueta tenue de fondo y controles actuales (copiar enlace, play/pausa, volumen, cerrar).
- El estado vacío del reproductor se convierte en una franja recta y fina de una sola línea, también con la silueta sutil integrada.
- El hueco inferior reservado en `<main>` deja de ser fijo (`13rem`) y se ajusta a la altura real de la barra del reproductor, de modo que el último elemento de las listas largas siga siendo visible sin desperdiciar espacio.
- Se mantienen los objetivos táctiles mínimos (44×44 px, con el play como control mayor), el orden de controles, el contraste en ambos temas, las áreas seguras y la funcionalidad de reproducción.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `web-ui`: se modifica el requisito de la silueta de montaña visible (ahora integrada como marca de agua dentro de la barra, con borde superior recto) y se especifica la barra inferior compacta y el reparto horizontal de componentes en radio, podcast y estado vacío, incluido el espacio inferior dinámico para el contenido.
- `podcast-playback`: se modifica el requisito de orden y agrupación del transporte en podcasts (en escritorio se integra en la fila de progreso; en móvil el transporte comparte fila con la velocidad), manteniendo el orden y los tamaños táctiles.

## Impact

- `apps/web/src/components/PlayerBar.tsx`: se retira `MountainRidge` exterior; nueva cabecera recta, silueta de fondo integrada, estado vacío compacto y medición de altura para exponerla al layout.
- `apps/web/src/components/podcasts/EpisodePlayerControls.tsx`: reorganización responsive de transporte, progreso y velocidad; se mantiene la Media Session API.
- `apps/web/src/components/AppShell.tsx`: espacio inferior de `<main>` basado en la altura real del reproductor.
- `apps/web/src/index.css` (si hace falta): variable CSS de altura del reproductor o estilos de la marca de agua.
- Pruebas: actualización de `apps/web/src/components/podcasts/EpisodePlayerControls.test.tsx` y nuevas pruebas de renderizado de `PlayerBar` para estado vacío, radio y podcast.
- Sin cambios en API, stores, motor de reproducción ni dependencias.
