# Spec Delta

## ADDED Requirements

### Requirement: Previsualización de podcasts desde Descubrir
La interfaz de Descubrir (`/podcasts/descubrir`) SHALL abrir un diálogo modal de previsualización al activar la tarjeta o el título de un resultado de búsqueda o del ranking de populares, sin abandonar la vista. Al abrirse, SHALL resolver el feed con `POST /api/v1/podcasts/resolve` sin crear suscripción y mostrar hasta los 10 episodios más recientes. El diálogo SHALL cerrarse con su botón, Escape o clic fuera y devolver el foco al disparador.

#### Scenario: Abrir la previsualización desde un resultado de búsqueda
- **WHEN** un usuario autenticado activa la tarjeta o el título de un resultado de búsqueda
- **THEN** se abre el modal de previsualización sobre la vista actual y se resuelve el feed indicado por su `feedUrl` sin crear suscripción

#### Scenario: Abrir la previsualización desde el ranking de populares
- **WHEN** un usuario autenticado activa la tarjeta o el título de un podcast del ranking de populares
- **THEN** se abre el modal de previsualización del mismo modo que desde la búsqueda

#### Scenario: El botón Suscribirse no abre la previsualización
- **WHEN** un usuario pulsa «Suscribirse» en una tarjeta de resultado o del ranking
- **THEN** se ejecuta la suscripción existente y el modal de previsualización no se abre

#### Scenario: Máximo de diez episodios
- **WHEN** la resolución del feed devuelve más de diez episodios
- **THEN** el modal muestra únicamente los diez más recientes, con título, fecha de publicación, duración y progreso cuando existan

#### Scenario: Estado de carga de la previsualización
- **WHEN** la resolución del feed aún está en curso
- **THEN** el modal muestra un indicador de carga accesible

#### Scenario: Error al resolver el feed
- **WHEN** la resolución del feed falla por URL inválida, feed caído o error de red
- **THEN** el modal permanece abierto y muestra un mensaje de error con opción de reintentar y de cerrar

#### Scenario: Cierre accesible
- **WHEN** el usuario pulsa el botón de cerrar, pulsa Escape o hace clic fuera del contenido del modal
- **THEN** el modal se cierra y el foco vuelve al elemento que lo abrió

#### Scenario: Un clic dentro del contenido no cierra el modal
- **WHEN** el usuario interactúa con el contenido o los controles dentro del modal
- **THEN** el modal permanece abierto

### Requirement: Reproducción compacta en la previsualización
En la previsualización, cada episodio SHALL ofrecer únicamente un control de reproducir/pausar, o de reintentar si la reproducción falla. Reproducir SHALL usar el reproductor de podcasts existente y registrar el episodio como episodio en reproducción de la cola sincronizada, aunque el usuario no esté suscrito. El modal NO SHALL mostrar controles de cola manual, listas, favorito, descarga ni apertura de ficha de episodio.

#### Scenario: Reproducir un episodio sin estar suscrito
- **WHEN** un usuario no suscrito pulsa reproducir en un episodio de la previsualización
- **THEN** el episodio comienza a reproducirse reanudando su progreso guardado y queda como episodio en reproducción en la cola del usuario

#### Scenario: Alternar el episodio en reproducción
- **WHEN** el usuario pulsa el control de un episodio que ya está cargado en el reproductor
- **THEN** la reproducción se pausa o reanuda sin reiniciar el episodio

#### Scenario: Reintentar un episodio fallido
- **WHEN** el episodio de la previsualización está en estado fallido y el usuario pulsa reintentar
- **THEN** el reproductor vuelve a intentar la reproducción y el control refleja el nuevo estado

#### Scenario: El episodio reproducido aparece en la cola
- **WHEN** el usuario reproduce un episodio desde la previsualización
- **THEN** el episodio figura como «En reproducción» en la cola sincronizada y el episodio anterior, si no está completado, pasa al principio de «A continuación»

#### Scenario: Sin acciones adicionales por episodio
- **WHEN** el usuario recorre la lista de episodios de la previsualización
- **THEN** cada fila solo muestra el control de reproducir/pausar o reintentar, sin cola manual, listas, favorito, descarga ni ficha de episodio

#### Scenario: La reproducción no se interrumpe al usar el modal
- **WHEN** el usuario abre o cierra la previsualización mientras suena un episodio
- **THEN** la reproducción continúa sin pausarse ni reiniciarse

### Requirement: Suscripción y enlace a la ficha desde la previsualización
La previsualización SHALL mostrar el estado de suscripción del podcast y ofrecer «Suscribirse» o «Suscrito» según corresponda, actualizando el estado y las listas relacionadas al suscribirse. También SHALL incluir un enlace «Ver todos» que navegue a la ficha `/podcasts/:podcastId` sin cambiar el comportamiento actual de la ficha.

#### Scenario: Suscribirse desde la previsualización
- **WHEN** un usuario no suscrito pulsa «Suscribirse» en la previsualización
- **THEN** se crea la suscripción mediante el endpoint existente, el botón pasa a «Suscrito» y se actualizan las suscripciones y el inicio

#### Scenario: Error al suscribirse desde la previsualización
- **WHEN** la suscripción falla por red o por un error del servidor
- **THEN** se muestra un aviso de error y el botón conserva su estado anterior

#### Scenario: Podcast ya suscrito
- **WHEN** el podcast resuelto ya está suscrito para el usuario
- **THEN** la previsualización muestra «Suscrito» en lugar de «Suscribirse»

#### Scenario: Enlace Ver todos
- **WHEN** el usuario activa «Ver todos» en la previsualización
- **THEN** el modal se cierra y la interfaz navega a `/podcasts/:podcastId`

#### Scenario: La ficha del podcast no cambia
- **WHEN** un usuario no suscrito abre la ficha de un podcast mediante «Ver todos»
- **THEN** la ficha mantiene las mismas vistas y acciones que antes de este cambio
