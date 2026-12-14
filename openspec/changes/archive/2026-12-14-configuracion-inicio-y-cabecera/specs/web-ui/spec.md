# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Cabecera de la sección Podcasts sin desbordamiento`
- TO: `### Requirement: Cabecera de navegación colapsada en Radio y Podcasts`

## MODIFIED Requirements

### Requirement: Portada de inicio temática
La pantalla de inicio de la aplicación (`/`) SHALL ser pública y mostrar la temática de la Sierra de TolochaRadio: titular, ilustración/fono de la sierra (montañas y radio), botones hacia el inicio de sesión y el registro, y, si el usuario ya tiene sesión, SHALL redirigir automáticamente a su vista inicial por defecto según su sección y preferencias (vista inicial de Radio o de Podcasts) sin mostrar la portada.

#### Scenario: Invitado en la portada
- **WHEN** un usuario sin sesión abre la aplicación
- **THEN** ve la portada temática con llamadas a la acción de iniciar sesión o registrarse

#### Scenario: Acceso desde la portada
- **WHEN** un usuario en la portada pulsa el acceso a iniciar sesión o a registrarse
- **THEN** se muestra la pantalla correspondiente de autenticación

#### Scenario: Usuario autenticado en la portada
- **WHEN** un usuario con sesión abierta abre la raíz (`/`)
- **THEN** es redirigido automáticamente a la vista inicial que le corresponde por su sección y preferencia (Radio o Podcasts) en lugar de ver la portada

### Requirement: Modo de vista de emisoras (tarjeta/lista)
La interfaz SHALL ofrecer, para usuarios autenticados, un control que alterna entre dos modos de presentación de las emisoras: el modo tarjeta (rejilla responsive de tarjetas, el modo por defecto) y el modo lista (filas densas con los datos y las acciones de la emisora). El modo seleccionado SHALL aplicarse globalmente a todas las vistas que listan emisoras del usuario — exploración/búsqueda, favoritos e historial — y SHALL mantenerse al navegar entre ellas. La aplicación SHALL recordar el modo elegido en el dispositivo (localStorage) y aplicarlo al recargar la página. El modo tarjeta SHALL ser el predeterminado cuando no exista una preferencia guardada. El control SHALL estar en el menú de usuario en escritorio (justo debajo del cambio de tema) y en el menú hamburguesa en móvil (en la misma posición), de modo que el usuario pueda alternar entre modos sin salir de la pantalla actual.

#### Scenario: Alternar modo desde la cabecera
- **WHEN** un usuario autenticado en escritorio pulsa el control de modo de vista en el menú de usuario de la cabecera
- **THEN** la presentación de las emisoras alterna entre tarjeta (rejilla) y lista en todas las vistas que la usan

#### Scenario: Alternar modo en móvil
- **WHEN** un usuario autenticado visualiza la aplicación en una pantalla menor a 640px de ancho y pulsa el control de modo de vista en el menú hamburguesa
- **THEN** la presentación de las emisoras alterna entre tarjeta y lista en todas las vistas que la usan

#### Scenario: Control accesible en móvil
- **WHEN** un usuario autenticado visualiza la aplicación en una pantalla menor a 640px de ancho
- **THEN** el control de modo de vista es visible y accesible dentro del menú hamburguesa sin salir de la pantalla actual

#### Scenario: Aplicación global entre secciones
- **WHEN** un usuario cambia al modo lista y navega entre explorar, favoritos e historial
- **THEN** las tres secciones muestran las emisoras en modo lista sin repetir la elección

#### Scenario: Vista de tarjeta
- **WHEN** un usuario autenticado está en modo tarjeta
- **THEN** las emisoras se muestran en la rejilla responsive de tarjetas con imagen, nombre y acciones rápidas

#### Scenario: Vista de lista
- **WHEN** un usuario autenticado está en modo lista
- **THEN** cada emisora se muestra como una fila con sus datos (nombre, país, idioma, géneros) y las mismas acciones que la tarjeta (reproducir y añadir/quitar favorito)

#### Scenario: Preferencia recordada
- **WHEN** un usuario autenticado elige un modo de vista y recarga la página o vuelve a entrar en ese dispositivo
- **THEN** la aplicación conserva y aplica el modo elegido

#### Scenario: Modo por defecto
- **WHEN** un usuario sin preferencia de vista guardada abre la aplicación
- **THEN** las emisoras se muestran en modo tarjeta

#### Scenario: Invitado sin control de modo
- **WHEN** un usuario sin sesión ve la aplicación
- **THEN** no ve el control de modo de vista (las emisoras solo se muestran a usuarios autenticados)

### Requirement: Modo de vista de podcasts (tarjeta/lista)

Los listados de podcasts (`/podcasts` y `/podcasts/suscripciones`) SHALL respetar el modo global tarjeta/lista. En `/podcasts`, «Tus podcasts», «Continuar escuchando» y «Novedades» SHALL cambiar de presentación: tarjeta usa rejilla responsive (episodios en dos columnas en pantallas anchas) y lista usa una sola columna densa. En modo lista, cada podcast muestra portada, título, autor, episodios, estado de suscripción y la acción contextual. El modo tarjeta SHALL ser el predeterminado.

#### Scenario: Alternar modo desde la cabecera en podcasts
- **WHEN** un usuario autenticado está en una vista de podcasts y pulsa el control de modo de vista en el menú de usuario o hamburguesa de la cabecera
- **THEN** los listados de podcasts alternan entre la rejilla de tarjetas y las filas de lista

#### Scenario: Aplicación global entre radio y podcasts
- **WHEN** un usuario cambia al modo lista en las vistas de radio y navega a cualquiera de los listados de podcasts
- **THEN** dichos listados muestran los podcasts en modo lista sin repetir la elección

#### Scenario: Vista de tarjeta de podcasts
- **WHEN** un usuario autenticado está en modo tarjeta
- **THEN** los podcasts se muestran en la rejilla responsive de tarjetas con portada, título, autor y número de episodios, y «Continuar escuchando» y «Novedades» usan dos columnas en pantallas anchas

#### Scenario: Vista de lista de podcasts
- **WHEN** un usuario autenticado está en modo lista
- **THEN** cada podcast se muestra como una fila densa con portada, título, autor, número de episodios y estado de suscripción, y «Continuar escuchando» y «Novedades» usan una sola columna

#### Scenario: Portada completa en modo lista
- **WHEN** un usuario autenticado abre `/podcasts` en modo lista
- **THEN** «Tus podcasts» muestra filas y «Continuar escuchando» y «Novedades» muestran sus episodios en una sola columna

#### Scenario: Acción contextual en ambos modos
- **WHEN** un usuario autenticado ve sus suscripciones en modo tarjeta o en modo lista
- **THEN** cada podcast ofrece la misma acción de cancelar suscripción en ambas presentaciones

#### Scenario: Coherencia entre portada y suscripciones
- **WHEN** un usuario autenticado alterna el modo de vista y recorre `/podcasts` y `/podcasts/suscripciones`
- **THEN** ambos listados usan el mismo modo elegido sin desincronizarse entre sí

#### Scenario: Preferencia recordada en podcasts
- **WHEN** un usuario autenticado elige un modo de vista en una vista de podcasts y recarga la página o vuelve a entrar en ese dispositivo
- **THEN** la aplicación conserva y aplica el modo elegido a los listados de podcasts

#### Scenario: Modo por defecto en podcasts
- **WHEN** un usuario sin preferencia de vista guardada abre una vista de podcasts
- **THEN** los podcasts se muestran en modo tarjeta

### Requirement: Enlace al repositorio de GitHub
La interfaz SHALL ofrecer, visible y accesible desde todas las vistas, un enlace al repositorio (`https://www.github.com/izquierdojl/tolocharadio`) que se abrirá en pestaña nueva con `rel="noopener noreferrer"`. Con sesión en escritorio estará en el menú de usuario; en móvil, en el menú hamburguesa; los invitados en escritorio conservarán el icono en la cabecera. Mantendrá el estilo y la coherencia visual del resto de la interfaz.

#### Scenario: Enlace visible en la cabecera
- **WHEN** un usuario ve la aplicación desde cualquier vista
- **THEN** tiene acceso al enlace de GitHub desde el menú de usuario (con sesión en escritorio), el menú hamburguesa (móvil) o el icono de la cabecera (invitado en escritorio)

#### Scenario: Enlace en el menú de usuario con sesión
- **WHEN** un usuario autenticado en escritorio abre el menú de usuario
- **THEN** ve la opción «GitHub» y al pulsarla se abre el repositorio en una pestaña nueva

#### Scenario: Enlace en el menú hamburguesa móvil
- **WHEN** un usuario autenticado o invitado abre el menú hamburguesa en móvil
- **THEN** ve la opción «GitHub» y al pulsarla se abre el repositorio en una pestaña nueva

#### Scenario: Abrir el repositorio
- **WHEN** un usuario pulsa el enlace de GitHub en cualquiera de sus ubicaciones
- **THEN** el repositorio se abre en una pestaña nueva del navegador

#### Scenario: Disponible sin sesión
- **WHEN** un usuario sin sesión abierta ve la aplicación en escritorio
- **THEN** la cabecera muestra el icono de GitHub como enlace operativo al repositorio

#### Scenario: Cabecera despejada con sesión
- **WHEN** un usuario autenticado ve la cabecera en escritorio
- **THEN** no se muestra un icono suelto de GitHub fuera del menú de usuario

### Requirement: Vista inicial por defecto configurable
La interfaz SHALL ofrecer en `/perfil` un selector de vista inicial de Radio con las opciones Explorar, Favoritos, Historial, Estadísticas y Mis emisoras, que muestre y permita cambiar el valor guardado con confirmación visual. Tras iniciar sesión o registrarse, con sección Radio, SHALL dirigir a esa vista. La preferencia del perfil SHALL ser la única fuente de verdad (sin localStorage), con `explorar` por defecto; todos los textos estarán en español.

#### Scenario: Selector visible en el perfil
- **WHEN** un usuario autenticado abre su perfil
- **THEN** ve un selector de vista inicial de Radio con las opciones Explorar, Favoritos, Historial, Estadísticas y Mis emisoras marcando su valor actual

#### Scenario: Cambio de vista por defecto
- **WHEN** un usuario autenticado elige otra opción en el selector de Radio y guarda
- **THEN** la preferencia se envía a la API, se confirma visualmente que se ha guardado y el selector refleja el nuevo valor

#### Scenario: Error al guardar la preferencia
- **WHEN** el guardado de la nueva vista por defecto falla (error de red o de validación)
- **THEN** la interfaz muestra un mensaje de error comprensible en español y mantiene el valor anterior en el selector

#### Scenario: Redirección tras iniciar sesión
- **WHEN** un usuario inicia sesión con sección inicial Radio y una vista por defecto distinta de Explorar
- **THEN** la aplicación lo dirige directamente a la ruta de esa vista (`/favoritos`, `/historial`, `/estadisticas` o `/mis-emisoras`)

#### Scenario: Redirección tras registrarse
- **WHEN** un usuario completa el registro (con vista por defecto `explorar` y sección Radio)
- **THEN** la aplicación lo dirige a `/explorar`

#### Scenario: Vista por defecto sin preferencia guardada
- **WHEN** un usuario autenticado sin preferencia de vista guardada accede o abre la aplicación con sección Radio
- **THEN** la aplicación lo dirige a `/explorar`

### Requirement: Sección inicial por defecto configurable (`defaultSection`)
El perfil (`/perfil` y `PATCH /api/v1/users/me`) SHALL permitir elegir la sección inicial (`defaultSection`: `"radio"` o `"podcasts"`, por defecto `"radio"`). Al acceder a `/` o iniciar sesión, el usuario SHALL ser redirigido a la vista inicial de Podcasts si `defaultSection` es `"podcasts"`, o a la de Radio si es `"radio"`. Con `features.podcasts` en `false`, las opciones de Podcasts SHALL ocultarse en el perfil.

#### Scenario: Usuario con sección inicial en Podcasts
- **WHEN** un usuario autenticado con `defaultSection: "podcasts"` abre `/` o inicia sesión
- **THEN** la aplicación lo redirige automáticamente a su vista inicial de Podcasts o, si no tiene preferencia guardada, a `/podcasts`

#### Scenario: Usuario con sección inicial en Radio
- **WHEN** un usuario autenticado con `defaultSection: "radio"` abre `/` o inicia sesión
- **THEN** la aplicación lo redirige automáticamente a su vista inicial de Radio o, si no tiene preferencia guardada, a `/explorar`

#### Scenario: Podcasts desactivados en el perfil
- **WHEN** un usuario autenticado abre el perfil en un servidor con `features.podcasts` en `false`
- **THEN** no se muestran la opción de sección inicial Podcasts ni el selector de vista inicial de Podcasts

### Requirement: Cabecera de navegación colapsada en Radio y Podcasts
En las secciones Radio y Podcasts, la navegación de la cabecera SHALL aplicar la misma regla: mostrar texto solo en la opción activa desde `sm` (640 px), y mostrar el resto de opciones como iconos que conservan su nombre accesible y su ayuda emergente. La opción activa SHALL ser visible desde `sm` en ambas secciones y la cabecera completa, incluido el menú de usuario, SHALL caber sin desplazamiento horizontal.

#### Scenario: Escritorio
- **WHEN** un usuario autenticado abre una pantalla de Radio o Podcasts con un ancho de 1024 px o más
- **THEN** la navegación muestra el texto de la opción activa, el resto de opciones como iconos y la cabecera completa cabe sin desplazamiento horizontal

#### Scenario: Ancho intermedio
- **WHEN** un usuario autenticado visualiza la aplicación entre 640 y 1023 px de ancho
- **THEN** la opción activa muestra su texto y el resto solo su icono, sin desbordamiento horizontal

#### Scenario: Opción no activa
- **WHEN** el usuario pasa el puntero sobre una opción que solo muestra su icono
- **THEN** ve el nombre de la opción como ayuda emergente

#### Scenario: Nombre accesible en opciones colapsadas
- **WHEN** un lector de pantalla recorre una opción que solo muestra su icono
- **THEN** anuncia el nombre de la opción aunque el texto no sea visible

## ADDED Requirements

### Requirement: Vista inicial de Podcasts configurable (`defaultPodcastView`)
El perfil (`/perfil` y `PATCH /api/v1/users/me`) SHALL permitir elegir la vista inicial de Podcasts (`defaultPodcastView`) entre Inicio, Descubrir, Suscripciones, Cola, Listas, Favoritos y Estadísticas, con `inicio` por defecto. La preferencia del perfil SHALL ser la única fuente de verdad y SHALL llevar al usuario a la ruta de esa vista tras iniciar sesión, registrarse o abrir `/` cuando `defaultSection` sea `podcasts`.

#### Scenario: Selector visible en el perfil
- **WHEN** un usuario autenticado con podcasts activos abre su perfil
- **THEN** ve un selector de vista inicial de Podcasts con Inicio, Descubrir, Suscripciones, Cola, Listas, Favoritos y Estadísticas marcando su valor actual

#### Scenario: Cambio de vista inicial de Podcasts
- **WHEN** un usuario autenticado elige otra opción en el selector de Podcasts y guarda
- **THEN** la preferencia se envía a la API, se confirma visualmente y el selector refleja el nuevo valor

#### Scenario: Redirección a la vista inicial de Podcasts
- **WHEN** un usuario con `defaultSection: "podcasts"` y vista inicial de Podcasts `cola` inicia sesión o abre `/`
- **THEN** la aplicación lo dirige a `/podcasts/cola`

#### Scenario: Valor por defecto de Podcasts
- **WHEN** un usuario con sección inicial Podcasts no tiene vista inicial de Podcasts guardada
- **THEN** la aplicación lo dirige a `/podcasts`

### Requirement: Configuración de inicio agrupada en el perfil
El perfil SHALL agrupar la sección inicial, la vista inicial de Radio y la vista inicial de Podcasts en un único bloque «Inicio» con un solo botón Guardar. Al guardar SHALL enviar las preferencias modificadas y mostrar confirmación visual o error en español. Si `features.podcasts` es `false`, el bloque SHALL ocultar las opciones de Podcasts y mostrar solo la configuración de Radio.

#### Scenario: Guardado conjunto
- **WHEN** un usuario autenticado cambia la sección inicial y/o las vistas iniciales en el bloque «Inicio» y pulsa Guardar
- **THEN** las preferencias se envían a la API y se confirma visualmente el guardado

#### Scenario: Error al guardar
- **WHEN** falla el guardado del bloque «Inicio»
- **THEN** la interfaz muestra un error comprensible en español y conserva los valores anteriores

#### Scenario: Podcasts desactivados
- **WHEN** `features.podcasts` es `false`
- **THEN** el bloque «Inicio» solo muestra la sección Radio y la vista inicial de Radio

### Requirement: Menú de usuario unificado en escritorio y móvil
El menú desplegable de usuario en escritorio y el menú hamburguesa móvil SHALL compartir el mismo orden de acciones: Perfil, Tema, Vista tarjeta/lista, GitHub, Acerca de... y Cerrar sesión, omitiendo las no disponibles para invitados. En escritorio con sesión, GitHub y el cambio de vista SHALL residir únicamente en el menú de usuario, no como iconos de la cabecera; los invitados en escritorio SHALL conservar el icono de GitHub. Seleccionar una opción SHALL cerrar el menú.

#### Scenario: Orden en escritorio con sesión
- **WHEN** un usuario autenticado abre el menú de usuario en escritorio
- **THEN** las acciones aparecen en orden Perfil, Tema, Vista tarjeta/lista, GitHub, Acerca de... y Cerrar sesión

#### Scenario: Orden en móvil con sesión
- **WHEN** un usuario autenticado abre el menú hamburguesa en móvil
- **THEN** las acciones aparecen en el mismo orden que en escritorio, después de la navegación de la sección

#### Scenario: Cabecera sin iconos de GitHub ni vista con sesión
- **WHEN** un usuario autenticado ve la cabecera en escritorio
- **THEN** no aparecen iconos sueltos de GitHub ni de cambio de vista junto al menú de usuario

#### Scenario: Invitado en escritorio
- **WHEN** un usuario sin sesión ve la cabecera en escritorio
- **THEN** conserva el icono de GitHub visible y el control de tema

#### Scenario: Cierre al seleccionar
- **WHEN** el usuario pulsa GitHub, Vista tarjeta/lista o Acerca de... en cualquiera de los menús
- **THEN** el menú se cierra tras ejecutar la acción

### Requirement: El selector de sección respeta la vista inicial preferida
Al cambiar entre Radio y Podcasts desde el selector de la cabecera, la aplicación SHALL navegar a la vista inicial configurada de la sección elegida (`defaultView` en Radio o `defaultPodcastView` en Podcasts, con sus valores por defecto), sin modificar las preferencias guardadas.

#### Scenario: Cambio a Podcasts con vista preferida
- **WHEN** un usuario con `defaultPodcastView: "cola"` pulsa Podcasts en el selector de sección
- **THEN** la aplicación navega a `/podcasts/cola` sin modificar sus preferencias

#### Scenario: Cambio a Radio con vista preferida
- **WHEN** un usuario con `defaultView: "mis-emisoras"` pulsa Radio en el selector de sección
- **THEN** la aplicación navega a `/mis-emisoras` sin modificar sus preferencias

#### Scenario: Cambio de sección sin preferencias guardadas
- **WHEN** un usuario sin vistas iniciales guardadas pulsa Radio o Podcasts en el selector
- **THEN** la aplicación navega a `/explorar` o `/podcasts` respectivamente
