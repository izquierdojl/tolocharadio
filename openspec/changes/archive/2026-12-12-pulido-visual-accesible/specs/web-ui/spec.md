# Spec Delta

## ADDED Requirements

### Requirement: Contraste mínimo de texto en ambos temas

Todo texto de tamaño normal, incluidos los metadatos pequeños (fechas, bitrate, contadores, placeholders) y los textos de acento y estado, SHALL alcanzar un contraste de al menos 4,5:1 contra el fondo sobre el que se muestra, tanto en tema claro como en tema oscuro.

#### Scenario: Contraste en tema claro

- **WHEN** un usuario con el tema claro lee los enlaces de acento (p. ej. «Regístrate»), los estados («Completado») y los metadatos de las tarjetas
- **THEN** todos esos textos se leen con claridad sobre el fondo claro, sin quedar casi invisibles

#### Scenario: Contraste en tema oscuro

- **WHEN** un usuario con el tema oscuro lee fechas, bitrates y contadores en tarjetas y filas
- **THEN** esos textos secundarios se distinguen del fondo sin esfuerzo, aunque sean de 12px

### Requirement: Fondo temático efectivamente visible

El fondo ambiental de la temática Sierra SHALL ser efectivamente visible detrás del contenido en todas las pantallas interiores, sin quedar tapado por superficies opacas de página completa, y sin interferir con la legibilidad del texto superpuesto.

#### Scenario: Pantalla interior con fondo Sierra

- **WHEN** un usuario abre cualquier pantalla interior de la aplicación, en cualquier tema
- **THEN** percibe el degradado ambiental sutil detrás del contenido, y el texto sigue siendo plenamente legible

### Requirement: Notificaciones coherentes con el tema y sin solapar el reproductor

Las notificaciones emergentes (toasts) SHALL mostrarse con el tema activo de la aplicación (oscuro o claro) y SHALL situarse de modo que no tapen los controles del reproductor fijo inferior ni queden ocultas tras él.

#### Scenario: Toast de «Añadida a favoritos» en tema oscuro

- **WHEN** un usuario añade un favorito con el tema oscuro activo
- **THEN** la notificación se muestra oscura, coherente con la interfaz, y no oculta el botón de reproducción del reproductor

#### Scenario: Cambio de tema con sesión

- **WHEN** un usuario alterna a tema claro y después recibe una notificación
- **THEN** la notificación sigue al tema claro vigente

### Requirement: Indicador de reproducción en tarjetas y filas

Cuando una emisora o episodio está sonando, su tarjeta o fila SHALL mostrarlo de forma distinguible del resto (cambio de icono a pausa o ecualizador visible, además del color del botón), y al pausar SHALL seguir reconociéndose cuál es el elemento seleccionado.

#### Scenario: Emisora sonando en la rejilla

- **WHEN** un usuario está escuchando una emisora de la rejilla de Explorar
- **THEN** su tarjeta se distingue visualmente del resto sin necesidad de buscar el reproductor inferior

### Requirement: Botón de reproducción visible en filas de episodio

El botón de reproducción de cada fila de episodio de podcasts SHALL ser siempre visible sobre la fila (con fondo semitransparente cuando se superpone a la portada), sin depender de hover, también en pantallas táctiles y en móvil cuando la portada se oculta.

#### Scenario: Fila de episodio en móvil

- **WHEN** un usuario ve una fila de episodios en un smartphone sin portada
- **THEN** la acción de reproducir es descubrible a primera vista, sin tocar primero la fila

### Requirement: Reproductor fijo respeta las áreas seguras del dispositivo

El reproductor fijo inferior SHALL incluir en su espacio inferior el área segura del sistema (`env(safe-area-inset-bottom)`) para que sus controles no queden bajo el indicador de inicio de los dispositivos con gestos ni bajo la barra de navegación del sistema en la PWA instalada.

#### Scenario: PWA en un dispositivo con indicador de inicio

- **WHEN** un usuario abre la PWA instalada en un smartphone con indicador inferior de gestos
- **THEN** los controles del reproductor quedan por encima del indicador, sin solaparse
