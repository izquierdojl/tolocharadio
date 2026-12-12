# ui-accessibility Specification

## Purpose

Garantiza que toda la interfaz web sea operable con teclado, con ratón/táctil y con lector de pantalla: foco visible, objetivos táctiles suficientes, reordenación por teclado, foco atrapado en diálogos y movimiento reducido respetado en toda la aplicación.

## Requirements

### Requirement: Foco visible al navegar con teclado

Todo elemento interactivo (botones, enlaces, inputs, selects, chips y controles de menú) SHALL mostrar un indicador de foco visible y consistente cuando recibe el foco mediante teclado, en ambos temas, sin depender del estilo por defecto del navegador ni limitarse a un cambio de borde de 1px.

#### Scenario: Recorrido con Tab por una página

- **WHEN** un usuario recorre una página pulsando Tab
- **THEN** cada elemento enfocable muestra un anillo u outline claramente visible sobre su fondo, en tema claro y en tema oscuro

#### Scenario: Foco en un input de texto

- **WHEN** un usuario entra en un campo de texto con teclado
- **THEN** el campo muestra el indicador de foco global además de cualquier realce de borde propio

### Requirement: Objetivos táctiles mínimos en acciones críticas

Las acciones de uso frecuente o destructivo operadas con el dedo SHALL tener un área de pulsación de al menos 44×44 px: el asa de arrastre para reordenar, descartar episodio, cancelar una suscripción, cerrar diálogos/menús y limpiar una búsqueda. Los iconos dentro de filas densas podrán ser visualmente menores si su área de pulsación cumple el mínimo o si la acción queda también disponible en un control de 44px.

#### Scenario: Reordenar la cola en móvil

- **WHEN** un usuario agarra el asa de un episodio en la cola en una pantalla táctil
- **THEN** el área de agarre mide al menos 44×44 px

#### Scenario: Cancelar una suscripción desde una tarjeta

- **WHEN** un usuario pulsa «Cancelar» en una tarjeta de podcast en móvil
- **THEN** la zona pulsable mide al menos 44px de alto y el texto no baja de 12px

### Requirement: Reordenación por teclado

La reordenación por arrastre (favoritos y cola de podcasts) SHALL poder realizarse íntegramente con el teclado (agarrar, desplazar con flechas, soltar), y el asa de cada elemento SHALL anunciar qué elemento reordena (p. ej. «Reordenar <nombre>»).

#### Scenario: Reordenar un favorito solo con teclado

- **WHEN** un usuario entra en el modo de edición de favoritos y usa solo el teclado
- **THEN** puede agarrar un favorito, desplazarlo con las flechas y soltarlo en otra posición, y el orden guardado coincide con la posición final

#### Scenario: Anuncio del elemento a reordenar

- **WHEN** un lector de pantalla llega al asa de arrastre de una emisora
- **THEN** escucha una etiqueta que incluye el nombre de esa emisora

### Requirement: Gestión de foco en diálogos

Todo diálogo modal SHALL recibir el foco al abrirse, atrapar el Tab dentro de su contenido mientras está abierto, devolver el foco al elemento que lo abrió al cerrarse, describirse con `aria-describedby` y mantener su panel alcanzable con scroll interno en pantallas bajas o apaisadas.

#### Scenario: Tab dentro de un diálogo de confirmación

- **WHEN** un usuario abre un diálogo de confirmación y pulsa Tab repetidamente
- **THEN** el foco nunca sale a controles situados tras el fondo oscurecido

#### Scenario: Cierre con Escape

- **WHEN** un usuario pulsa Escape en un diálogo abierto
- **THEN** el diálogo se cierra y el foco vuelve al botón que lo abrió

#### Scenario: Diálogo en pantalla apaisada baja

- **WHEN** un usuario abre el diálogo de creación de lista en un móvil apaisado
- **THEN** puede desplazar el contenido del panel y alcanzar los botones de acción

### Requirement: Etiquetas y texto completo disponibles

Ningún control SHALL depender del placeholder como única etiqueta: todo campo tendrá etiqueta visible o `aria-label`, y todo texto truncado con `truncate` mostrará su contenido completo (atributo `title` o alternativa equivalente) cuando sea el dato principal (títulos, autores, nombres).

#### Scenario: Campo de búsqueda de Explorar

- **WHEN** un usuario con lector de pantalla llega a la búsqueda y a los filtros de país, idioma y género
- **THEN** cada control se anuncia con su función («Buscar emisoras», «País», …) aunque el placeholder haya desaparecido al escribir

#### Scenario: Nombre truncado en una tarjeta

- **WHEN** un usuario pasa el ratón sobre el nombre truncado de una emisora o podcast
- **THEN** ve el nombre completo

### Requirement: Movimiento reducido respetado en toda la interfaz

Cuando el sistema pide movimiento reducido (`prefers-reduced-motion`), la aplicación SHALL desactivar además de sus animaciones propias los giros de spinner, los desplazamientos en hover y las demás transiciones no esenciales, manteniendo la información que transmiten («cargando» se anuncia también en texto).

#### Scenario: Sistema con movimiento reducido

- **WHEN** un usuario con movimiento reducido activado reproduce un episodio o aguarda una carga
- **THEN** ningún elemento se desplaza ni gira en bucle, y el estado de carga sigue siendo reconocible

### Requirement: Gráficos y mapas de calor utilizables sin ratón

Los gráficos de estadísticas SHALL ofrecer un resumen textual de los datos principales en la propia página (no solo en el tooltip de hover), y el mapa de hábitos SHALL poder recorrerse sin detenerse en cada una de sus celdas (resumen textual y/o navegación por flechas con una sola parada de Tab).

#### Scenario: Estadísticas sin ratón

- **WHEN** un usuario de teclado o lector de pantalla consulta la evolución de la escucha
- **THEN** puede conocer los valores principales sin depender de pasar el ratón sobre el gráfico

#### Scenario: Recorrido del mapa de hábitos

- **WHEN** un usuario recorre el mapa de hábitos con Tab
- **THEN** el número de paradas no es una por celda (168), y los patrones principales quedan descritos en texto
