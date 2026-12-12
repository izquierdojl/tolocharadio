# ui-states Specification

## Purpose

Define un lenguaje único para los estados transitorios y finales de las pantallas: carga con reserva de espacio anunciada, error con reintentar, y vacío distinguible del error con un siguiente paso claro para el usuario.

## Requirements

### Requirement: Carga con reserva de espacio y anuncio

Mientras una lista, rejilla o sección carga SHALL mostrar un skeleton con la forma y altura aproximadas del contenido final (sin saltos de layout al llegar los datos), y el estado de carga SHALL anunciarse a lectores de pantalla (`role="status"` o equivalente) además de verse en pantalla.

#### Scenario: Carga inicial de Explorar

- **WHEN** un usuario abre Explorar y el catálogo aún no ha llegado
- **THEN** ve siluetas de tarjetas en la rejilla en lugar de un texto centrado, y al llegar los datos la página no salta

#### Scenario: Carga de una sección de estadísticas

- **WHEN** una sección de estadísticas está pendiente de datos
- **THEN** ocupa el área de su tarjeta con un skeleton y un lector de pantalla anuncia que está cargando

### Requirement: Error con acción de reintentar

Cuando una carga falla, la pantalla o sección SHALL mostrar el error como tal (distinguible del estado vacío) y ofrecer un botón «Reintentar» que repite la carga sin recargar la página; ningún error de página completa quedará sin salida salvo recargar manualmente.

#### Scenario: Fallo al cargar favoritos

- **WHEN** la petición de favoritos falla
- **THEN** la página muestra el error con icono y tono de error y un botón «Reintentar» que vuelve a pedir los datos

#### Scenario: Fallo en una sección de estadísticas

- **WHEN** falla una sola sección (p. ej. la evolución) pero hay datos del resto
- **THEN** solo esa sección muestra el error con su reintentar, sin bloquear las demás

### Requirement: Vacío con siguiente paso

Los estados vacíos de las pantallas principales SHALL ofrecer un siguiente paso accionable cuando exista (ir a Explorar, descubrir podcasts, quitar filtros), y SHALL distinguirse visualmente del estado de error. Dentro de una tarjeta o sección, el vacío SHALL usar una variante compacta que no duplique el marco y el padding de la sección contenedora.

#### Scenario: Sin favoritos todavía

- **WHEN** un usuario sin favoritos abre la sección de favoritos
- **THEN** el estado vacío le ofrece ir a Explorar, no solo un texto informativo

#### Scenario: Sección de estadísticas sin datos

- **WHEN** un gráfico se queda sin datos para el rango elegido
- **THEN** el vacío compacto llena la tarjeta sin crear una segunda caja anidada desproporcionada

### Requirement: Un solo patrón de estado por contexto

Las páginas y secciones SHALL usar el mismo patrón de estado (carga/error/vacío) en todo el producto: quedan fuera los párrafos sueltos de error sin reintentar, los textos «Cargando…» como único contenido y los componentes de vacío clonados por pantalla.

#### Scenario: Revisión de consistencia entre secciones

- **WHEN** un usuario recorre radio, podcasts y estadísticas en estados de carga, error y vacío
- **THEN** cada estado se presenta con el mismo lenguaje visual y las mismas acciones disponibles
