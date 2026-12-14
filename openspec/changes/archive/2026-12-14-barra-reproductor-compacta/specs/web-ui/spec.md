# Spec Delta

## MODIFIED Requirements

### Requirement: Silueta de montaña visible
La silueta decorativa de montaña de la temática Sierra SHALL mostrarse como marca de agua tenue en el fondo interior del reproductor fijo inferior, en todos sus estados (vacío, radio y podcast), sin sobresalir por encima de la barra ni capturar la interacción. La barra SHALL tener un borde superior recto. La silueta SHALL ser perceptible pero discreta en ambos temas, sin perjudicar la legibilidad del texto ni de los controles.

#### Scenario: Silueta con reproductor activo
- **WHEN** un usuario autenticado navega con el reproductor visible en modo radio o podcast
- **THEN** la silueta de montaña se percibe como transparencia sutil dentro de la barra, sin cresta dentada que sobresalga por encima de su borde superior recto

#### Scenario: Silueta en el estado vacío
- **WHEN** un usuario autenticado no tiene ninguna emisora ni episodio seleccionado
- **THEN** la franja vacía del reproductor también muestra el borde superior recto y la silueta tenue integrada

#### Scenario: Silueta sin capturar interacción
- **WHEN** un usuario pulsa o enfoca los controles situados sobre la zona de la silueta
- **THEN** los controles reciben la interacción con normalidad y mantienen el contraste suficiente para su lectura

#### Scenario: Final de una página larga
- **WHEN** un usuario se desplaza hasta el final de una lista larga
- **THEN** el último elemento queda completamente visible por encima del reproductor

## ADDED Requirements

### Requirement: Barra inferior compacta en escritorio
En pantallas de escritorio (>= 640 px), el reproductor SHALL repartir sus controles en horizontal: en radio, una sola fila con miniatura, información, copiar enlace, reproducir/pausar, volumen y cerrar; en podcast, dos filas, con miniatura, distintivo, título, autor, volumen y cerrar arriba, y transporte, tiempos, progreso y velocidad integrados abajo. El estado vacío SHALL ser una franja recta de una línea.

#### Scenario: Radio en escritorio
- **WHEN** un usuario reproduce una emisora de radio en una pantalla de al menos 640 px
- **THEN** la barra muestra una sola fila compacta con la miniatura, la información de la emisora y los controles de copiar enlace, reproducir/pausar, volumen y cerrar

#### Scenario: Podcast en escritorio
- **WHEN** un usuario reproduce un episodio de podcast en una pantalla de al menos 640 px
- **THEN** la barra muestra dos filas: los metadatos y los controles de volumen y cerrar arriba, y en una sola línea el transporte, el tiempo actual, la barra de progreso, la duración y el selector de velocidad

#### Scenario: Estado vacío compacto
- **WHEN** un usuario autenticado no ha seleccionado ninguna emisora ni episodio en una pantalla de al menos 640 px
- **THEN** el reproductor muestra una franja recta de una sola línea, más baja que la barra activa, sin controles de reproducción

### Requirement: Reproductor de podcast compacto en móvil
En pantallas menores de 640 px, el reproductor de podcast SHALL mantener el transporte (`-15 s`, reproducir/pausar, `+30 s`) agrupado y el selector de velocidad en la misma fila, de modo que la fila de progreso contenga solo el tiempo actual, el deslizador y la duración. Los controles SHALL conservar objetivos táctiles de al menos 44×44 px y no SHALL provocar desbordamiento horizontal.

#### Scenario: Podcast en móvil
- **WHEN** un usuario ve el reproductor de podcast en una pantalla menor de 640 px
- **THEN** el selector de velocidad comparte fila con el transporte y la fila de progreso muestra solo tiempos y deslizador, sin desbordar

#### Scenario: Objetivos táctiles en móvil
- **WHEN** un usuario usa el reproductor de podcast en una pantalla táctil
- **THEN** cada control mantiene al menos 44×44 px de área pulsable y el botón de reproducir/pausar sigue siendo el mayor del transporte

### Requirement: Espacio inferior del contenido ajustado al reproductor
El espacio reservado al final del contenido SHALL corresponder a la altura real del reproductor visible más un margen de separación, actualizándose al cambiar entre estado vacío, radio y podcast y al redimensionar la ventana, en lugar de una reserva fija sobredimensionada. El último elemento de una lista larga SHALL quedar completamente visible por encima del reproductor.

#### Scenario: Cambio entre estados del reproductor
- **WHEN** el reproductor pasa de vacío a radio o de radio a podcast
- **THEN** el espacio inferior del contenido se ajusta a la nueva altura sin tapar la última fila ni dejar un hueco vacío excesivo

#### Scenario: Lista larga en móvil y escritorio
- **WHEN** un usuario se desplaza hasta el final de una lista larga en cualquier anchura de pantalla
- **THEN** el último elemento queda completamente visible por encima de la barra del reproductor
