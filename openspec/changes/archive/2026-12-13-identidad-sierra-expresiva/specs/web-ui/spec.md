# Spec Delta

## MODIFIED Requirements

### Requirement: Elevación y zoom en tarjetas de emisoras
Las tarjetas de emisoras SHALL elevarse ligeramente y ampliar su imagen de forma suave al pasar el puntero o enfocarlas con teclado, manteniendo la legibilidad y el layout existente. Las tarjetas de podcast y las filas de emisoras y episodios SHALL compartir el mismo énfasis al pasar el puntero o enfocarlas: borde con el color de acento de la marca y sombra del tema activo. La elevación con desplazamiento SHALL omitirse cuando el sistema indique movimiento reducido.

#### Scenario: Enfocar una tarjeta con el ratón
- **WHEN** el puntero está sobre una tarjeta de emisora
- **THEN** la tarjeta se eleva unos píxeles, intensifica su sombra y su imagen se amplía suavemente

#### Scenario: Enfocar una tarjeta con teclado
- **WHEN** el usuario navega con teclado hasta una tarjeta o su botón de reproducir
- **THEN** se muestra el mismo énfasis visual que con el ratón

#### Scenario: Énfasis coherente en podcasts y filas
- **WHEN** el puntero está sobre una tarjeta de podcast o una fila de emisora o episodio
- **THEN** su borde toma el color de acento de la marca y su sombra se intensifica igual que en las tarjetas de emisora

#### Scenario: Movimiento reducido en tarjetas
- **WHEN** el usuario tiene activado el movimiento reducido y pasa el puntero sobre una tarjeta
- **THEN** cambian el borde y la sombra, pero la tarjeta no se desplaza

## ADDED Requirements

### Requirement: Elevación calibrada para cada tema
Las sombras y la elevación de tarjetas, menús, diálogos y paneles SHALL estar calibradas para el tema activo: densas en tema oscuro y suaves, en tono de la paleta, en tema claro, sin halos negros sobre fondos claros.

#### Scenario: Elevación en tema claro
- **WHEN** un usuario con tema claro abre un menú o pasa el puntero sobre una tarjeta
- **THEN** la sombra es suave y en tono de la paleta, sin halos negros

#### Scenario: Elevación en tema oscuro
- **WHEN** un usuario con tema oscuro abre un diálogo
- **THEN** el diálogo se separa claramente del fondo mediante su sombra

### Requirement: Silueta de montaña visible
La silueta decorativa de montaña de la temática Sierra SHALL quedar visible en todas las pantallas de la zona autenticada, sin quedar tapada por el reproductor fijo, sin capturar la interacción y sin ocultar contenido de la página.

#### Scenario: Silueta con reproductor activo
- **WHEN** un usuario autenticado navega con el reproductor visible
- **THEN** la silueta de montaña se percibe en pantalla y no queda oculta tras el reproductor

#### Scenario: Final de una página larga
- **WHEN** un usuario se desplaza hasta el final de una lista larga
- **THEN** el último elemento queda completamente visible por encima de la silueta y del reproductor

### Requirement: Acción principal con estilo único
La acción principal de cada contexto SHALL presentarse con un único estilo de botón primario en toda la aplicación, incluidos la cabecera, la portada pública y los formularios, sin variantes de color alternativas para el mismo papel.

#### Scenario: Acción principal coherente
- **WHEN** un usuario sin sesión ve el acceso «Entrar» de la cabecera y los botones de la portada
- **THEN** la acción principal usa el mismo estilo de botón primario que el resto de la aplicación

### Requirement: Imagen de respaldo con monograma
Cuando una emisora, un podcast o un episodio no tenga imagen o su imagen no cargue, la interfaz SHALL mostrar en su lugar un monograma con sus iniciales sobre un tono de la paleta Sierra, en tarjetas, filas y reproductor. El tono SHALL derivarse del nombre de forma determinista, SHALL tener contraste suficiente en ambos temas y SHALL ser decorativo para lectores de pantalla.

#### Scenario: Favicon de emisora que no carga
- **WHEN** el favicon de una emisora de la rejilla falla al cargar
- **THEN** su tarjeta muestra el monograma de la emisora en lugar de un hueco vacío

#### Scenario: Mismo tono en cada visita
- **WHEN** un usuario ve la misma emisora sin imagen en Explorar, en Favoritos y tras recargar
- **THEN** su monograma tiene siempre las mismas iniciales y el mismo tono

#### Scenario: Reproductor sin carátula
- **WHEN** suena una emisora o un episodio cuya imagen no está disponible
- **THEN** el reproductor muestra el monograma en la miniatura en lugar de ocultarla

#### Scenario: Monograma en tema claro
- **WHEN** un usuario con tema claro ve un monograma
- **THEN** las iniciales se leen con claridad sobre su tono de fondo

### Requirement: Portada ambiental en la ficha de podcast
La cabecera de la ficha de un podcast con portada SHALL mostrar detrás un halo de color: la propia portada difuminada y atenuada. No SHALL comprometer la legibilidad del título ni de las acciones en ninguno de los dos temas. Sin portada disponible, la cabecera SHALL mostrarse sin halo.

#### Scenario: Ficha con portada
- **WHEN** un usuario abre la ficha de un podcast que tiene portada
- **THEN** la cabecera muestra un halo difuminado con los colores de la portada y el texto sigue siendo plenamente legible

#### Scenario: Ficha sin portada
- **WHEN** un usuario abre la ficha de un podcast sin portada o cuya portada no carga
- **THEN** la cabecera se muestra con el fondo habitual, sin halo ni restos de imagen rota

### Requirement: Cifras de ancho fijo
Los tiempos de reproducción, duraciones, contadores y valores técnicos numéricos (como el bitrate) SHALL mostrarse con cifras de ancho fijo, de modo que el texto no cambie de anchura mientras avanzan los valores.

#### Scenario: Tiempo de un episodio en reproducción
- **WHEN** un episodio está sonando y su tiempo transcurrido avanza cada segundo
- **THEN** el contador y los controles contiguos no se desplazan horizontalmente

### Requirement: Tema aplicado desde el primer pintado
La interfaz SHALL mostrar el tema preferido guardado en el dispositivo desde el primer pintado de la página, también el color de la barra del navegador, sin un destello previo del otro tema. La preferencia del perfil de un usuario con sesión SHALL seguir teniendo prioridad al cargarse.

#### Scenario: Recarga con tema claro
- **WHEN** un usuario con tema claro guardado en el dispositivo recarga la aplicación
- **THEN** la página se pinta directamente en tema claro, sin destello oscuro intermedio

#### Scenario: Sin preferencia guardada
- **WHEN** un usuario sin preferencia guardada abre la aplicación
- **THEN** la página se pinta directamente en tema oscuro
