# Web UI Specification

## Purpose

Interfaz web de TolochaRadio: portada pública con temática de la Sierra de Tolocha y gestión autenticada de la exploración de emisoras (rejilla, búsqueda y filtros), favoritos e historial, consumiendo la API del proyecto.

## Requirements

### Requirement: Interfaz en español
Todos los textos visibles de la interfaz SHALL estar en español, incluidos menús, botones, estados de error y mensajes de la aplicación.

#### Scenario: Textos de la aplicación
- **WHEN** un usuario navega por cualquier pantalla de la aplicación
- **THEN** todos los textos y mensajes de la interfaz se muestran en español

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

### Requirement: Exploración de emisoras en rejilla
La exploración de emisoras en rejilla SHALL estar disponible únicamente para usuarios con sesión abierta. La pantalla muestra las emisoras en tarjetas responsive (adaptable a móvil y escritorio), cada una con imagen, nombre y acciones rápidas (reproducir y añadir a favoritos). El botón de reproducción SHALL ser siempre visible sobre la imagen de la tarjeta con un fondo semi-transparente, sin depender del hover del ratón. Un usuario sin sesión que intente acceder a la exploración SHALL ser conducido a la portada o al inicio de sesión, sin ver la rejilla. En pantallas de smartphones (menores de 640px), la navegación principal SHALL ocultarse tras un menú hamburguesa para maximizar el espacio disponible para el contenido. Todas las tarjetas en la rejilla SHALL tener altura uniforme, autoajustándose al contenido más alto de la fila, para mantener un diseño visual consistente.

#### Scenario: Rejilla de tarjetas
- **WHEN** un usuario autenticado está en la pantalla de exploración
- **THEN** ve las emisoras dispuestas en tarjetas que se reorganizan según el tamaño de pantalla

#### Scenario: Acciones rápidas en la tarjeta
- **WHEN** un usuario ve una tarjeta de emisora
- **THEN** puede reproducirla o añadirla a favoritos sin salir de la rejilla, siendo el botón de reproducción siempre visible

#### Scenario: Botón de reproducción siempre visible
- **WHEN** un usuario ve una tarjeta o fila de emisora en cualquier dispositivo (desktop o móvil)
- **THEN** el botón de reproducción se muestra siempre sobre la imagen con fondo semi-transparente, sin necesidad de hover

#### Scenario: Invitado no ve la rejilla
- **WHEN** un usuario sin sesión intenta acceder a la exploración
- **THEN** no ve la lista de emisoras ni la búsqueda y es redirigido a la portada o al inicio de sesión

#### Scenario: Navegación con menú hamburguesa en móvil
- **WHEN** un usuario autenticado visualiza la aplicación en una pantalla menor a 640px de ancho
- **THEN** la cabecera muestra únicamente el logotipo a la izquierda y un icono de menú hamburguesa a la derecha, y la navegación (Explorar, Favoritos, Historial, Mis emisoras) se oculta tras el menú hamburguesa

#### Scenario: Apertura del menú hamburguesa
- **WHEN** un usuario toca el icono de menú hamburguesa en la cabecera
- **THEN** se despliega un panel lateral o dropdown con las rutas de navegación, el enlace de GitHub, el control de tema y las acciones de sesión (Perfil, Cerrar sesión)

#### Scenario: Cierre del menú hamburguesa
- **WHEN** el usuario toca fuera del menú hamburguesa o selecciona una opción del menú
- **THEN** el panel se cierra y se muestra la vista seleccionada

#### Scenario: Tarjetas con altura uniforme
- **WHEN** un usuario autenticado ve la rejilla de emisoras con tarjetas que tienen diferente cantidad de tags o texto descriptivo
- **THEN** todas las tarjetas de la fila tienen la misma altura, autoajustándose al contenido más alto, sin que unas tarjetas sean más grandes que otras

### Requirement: Búsqueda y filtros
El sistema SHALL ofrecer en la interfaz una barra de búsqueda por nombre y filtros de país, idioma y género (tipo de emisora) mediante controles combobox con búsqueda directa, que muestran las opciones disponibles del catálogo y permiten escribir para filtrarlas y seleccionarlas, actualizando la rejilla con los resultados obtenidos de la API. La búsqueda y los filtros SHALL estar disponibles únicamente para usuarios autenticados, SIN permitir tampoco que un invitado busque ni filtre. La interfaz SHALL mostrar, junto a la búsqueda, una fila de sugerencias de género personalizadas del usuario: cada sugerencia es una chip con un género que al pulsarla aplica el filtro de género y actualiza la rejilla. El usuario autenticado SHALL poder añadir una sugerencia eligiendo un género del catálogo y eliminar cualquiera de sus sugerencias desde la propia fila. Si el usuario aún no tiene sugerencias, la fila SHALL mostrarse en un estado que invite a añadir la primera.

#### Scenario: Búsqueda por texto
- **WHEN** un usuario autenticado escribe un término en la barra de búsqueda
- **THEN** la rejilla se actualiza con las emisoras que coinciden

#### Scenario: Filtros combinados
- **WHEN** un usuario autenticado combina búsqueda, país, idioma y género
- **THEN** la rejilla muestra las emisoras que cumplen todos los criterios

#### Scenario: Sin resultados
- **WHEN** una búsqueda o filtro no devuelve emisoras
- **THEN** la interfaz muestra un estado vacío comprensible con acción para reintentar o quitar filtros

#### Scenario: Selección de opción en el combobox
- **WHEN** un usuario abre el combobox de país, idioma o género y escribe para buscar una opción
- **THEN** la lista desplegable filtra las opciones disponibles del catálogo y el usuario puede seleccionar una

#### Scenario: Filtrado por género
- **WHEN** un usuario selecciona un género en el filtro
- **THEN** la rejilla muestra únicamente emisoras de ese género

#### Scenario: Sugerencia que aplica el filtro de género
- **WHEN** un usuario autenticado pulsa una chip de sugerencia de género
- **THEN** la rejilla se actualiza mostrando únicamente las emisoras de ese género

#### Scenario: Añadir una sugerencia de género
- **WHEN** un usuario autenticado añade una sugerencia eligiendo un género del catálogo
- **THEN** la sugerencia aparece en la fila de sugerencias y queda guardada en su cuenta

#### Scenario: Eliminar una sugerencia
- **WHEN** un usuario autenticado elimina una de sus sugerencias de género
- **THEN** la sugerencia desaparece de la fila y queda eliminada de su cuenta

#### Scenario: Sin sugerencias guardadas
- **WHEN** un usuario autenticado sin sugerencias guardadas ve la exploración
- **THEN** la fila de sugerencias muestra un estado que invita a añadir su primera sugerencia

#### Scenario: Opciones del catálogo no disponibles
- **WHEN** no es posible cargar los países, idiomas o géneros disponibles del catálogo
- **THEN** el filtro correspondiente permanece utilizable (permite indicar un valor) y la interfaz comunica el problema sin romper la búsqueda

#### Scenario: Invitado sin búsqueda
- **WHEN** un usuario sin sesión está en la aplicación
- **THEN** no se le muestra la barra de búsqueda, los filtros de emisoras ni la fila de sugerencias

### Requirement: Reproductor flotante persistente
La interfaz SHALL mostrar un reproductor fijo en la parte inferior, visible en todas las vistas mientras haya una sesión abierta, que muestre la emisora en reproducción (o la última seleccionada) con controles de reproducir/pausar, volumen y eliminar/cambiar emisora. Cuando haya una emisora seleccionada, el reproductor SHALL mostrar la información técnica de la emisora (bitrate y formato/códec de audio, cuando estén disponibles) y SHALL ofrecer un botón para copiar el enlace de emisión al portapapeles. La reproducción SHALL continuar al cambiar de vista. Cuando exista un título actual de la emisora en reproducción, el reproductor SHALL mostrarlo bajo el nombre de la emisora precedido de "Ahora suena", en lugar de país/idioma; los mensajes de estado (reconexión o error) SHALL tener prioridad sobre él. En pantallas de smartphones (menores de 640px), el reproductor SHALL simplificarse: se oculta el botón de copiar enlace y la información técnica (bitrate/codec), mostrando únicamente la miniatura, el nombre de la emisora, país/idioma (o el título actual cuando exista), y los controles de play/pause y stop. El control de volumen ya se oculta en este rango de pantalla.

#### Scenario: Reproductor siempre disponible
- **WHEN** un usuario navega entre secciones con el reproductor activo
- **THEN** el reproductor permanece visible y la música no se interrumpe

#### Scenario: Controles del reproductor
- **WHEN** un usuario usa reproducir, pausar o el control de volumen
- **THEN** el reproductor responde de inmediato reflejando el nuevo estado

#### Scenario: Sin nada que reproducir
- **WHEN** el usuario no ha seleccionado ninguna emisora en la sesión
- **THEN** el reproductor aparece en estado vacío o minimizado sin reproducir nada, sin mostrar información técnica

#### Scenario: Información técnica disponible
- **WHEN** una emisora seleccionada en el reproductor tiene bitrate y formato/códec de audio
- **THEN** el reproductor muestra tanto el bitrate (p. ej. "128 kbps") como el formato de audio (p. ej. "MP3", "AAC")

#### Scenario: Información técnica ausente
- **WHEN** la emisora seleccionada en el reproductor no dispone de bitrate o de formato/códec
- **THEN** el reproductor omite el dato faltante y sigue mostrando el resto de la información sin romper el diseño

#### Scenario: Copiar enlace de emisión
- **WHEN** un usuario pulsa el botón de copiar enlace de emisión en el reproductor
- **THEN** la aplicación copia al portapapeles la URL pública del stream de la emisora (`station.url`) y confirma visualmente que se ha copiado

#### Scenario: Reproductor simplificado en móvil
- **WHEN** un usuario ve el reproductor en una pantalla menor a 640px de ancho
- **THEN** el reproductor muestra únicamente la miniatura de la emisora, el nombre, país/idioma (o el título actual cuando exista), y los controles play/pause y stop, sin botón de copiar enlace ni información técnica (bitrate/codec)

#### Scenario: Estado vacío del reproductor en móvil
- **WHEN** el usuario no ha seleccionado ninguna emisora y ve la aplicación en una pantalla menor a 640px
- **THEN** el reproductor muestra un mensaje conciso de una línea invitando a elegir una emisora

#### Scenario: Título actual disponible
- **WHEN** la emisora en reproducción tiene un título actual válido
- **THEN** el reproductor muestra bajo el nombre "Ahora suena" seguido del título, recortado con puntos suspensivos si no cabe y con el texto completo accesible al pasar el ratón

#### Scenario: Sin título actual
- **WHEN** la emisora en reproducción no tiene título actual
- **THEN** el reproductor muestra país/idioma como hasta ahora

#### Scenario: Estado prioritario sobre el título
- **WHEN** el reproductor está reconectando o ha fallado y existe un título actual
- **THEN** el reproductor muestra el mensaje de estado en lugar del título

### Requirement: Autenticación desde la interfaz
La interfaz SHALL ofrecer pantallas de registro e inicio de sesión, gestionar la persistencia de la sesión con tokens (acceso y refresco) y permitir cerrar sesión y ver el perfil. Cuando el registro esté deshabilitado en el servidor, la interfaz SHALL ocultar o indicar la indisponibilidad del registro.

#### Scenario: Registro e inicio de sesión
- **WHEN** un usuario no autenticado accede a la aplicación
- **THEN** puede registrarse o iniciar sesión y al hacerlo obtiene acceso a sus funcionalidades personales

#### Scenario: Sesión persistente
- **WHEN** un usuario recarga la página con una sesión activa o reutiliza un token de refresco vigente
- **THEN** recupera su sesión sin volver a introducir credenciales

#### Scenario: Cierre de sesión
- **WHEN** un usuario autenticado cierra sesión
- **THEN** la interfaz revoca la sesión y muestra el estado de invitado

#### Scenario: Registro deshabilitado
- **WHEN** el servidor tiene el registro desactivado
- **THEN** la interfaz no ofrece registro funcional y lo comunica si el usuario lo intenta

### Requirement: Vistas de favoritos e historial
La interfaz SHALL ofrecer secciones de favoritos e historial que muestren las emisoras del usuario, con acciones de reproducción directa, eliminación de favorito y limpieza de historial, y estados vacíos adecuados. En la vista de historial en modo tarjeta, el botón de eliminar SHALL mostrarse como un overlay fijo en la esquina superior derecha de la tarjeta con un icono de papelera (Trash2), sin deformar el layout de la tarjeta. En modo lista, el botón de eliminar SHALL mostrarse inline a la derecha de la fila.

#### Scenario: Ver favoritos
- **WHEN** un usuario autenticado abre la sección de favoritos
- **THEN** ve sus emisoras guardadas con acción de reproducir y de quitar de favoritos

#### Scenario: Sin favoritos
- **WHEN** un usuario no tiene favoritos
- **THEN** la sección muestra un estado vacío con invitación a explorar emisoras

#### Scenario: Ver historial
- **WHEN** un usuario autenticado abre la sección de historial
- **THEN** ve su historial reciente con reproducción directa y opción de limpiarlo

#### Scenario: Sin historial
- **WHEN** un usuario no tiene historial
- **THEN** la sección muestra un estado vacío indicando que aún no ha escuchado nada

#### Scenario: Botón de eliminar en historial modo tarjeta
- **WHEN** un usuario autenticado ve el historial en modo tarjeta
- **THEN** cada tarjeta muestra un botón con icono de papelera (Trash2) como overlay fijo en la esquina superior derecha, sin deformar la imagen ni el layout de la tarjeta

#### Scenario: Botón de eliminar en historial modo lista
- **WHEN** un usuario autenticado ve el historial en modo lista
- **THEN** cada fila muestra un botón con icono de papelera (Trash2) inline a la derecha

### Requirement: Temática visual de la Sierra de Tolocha
La interfaz SHALL aplicar una identidad visual inspirada en la Sierra de Tolocha: paleta de verdes bosque y ocres de montaña, fondos sutiles con imágenes de bosque de pinos o montañas (sin interferir con la legibilidad), y elementos decorativos discretos coherentes con el tema. La interfaz SHALL ofrecer al usuario un control para alternar entre un tema claro y un tema oscuro, y SHALL aplicar la temática Tolocha de forma coherente y legible en ambos temas. El tema oscuro SHALL ser el predeterminado.

#### Scenario: Paleta y fondos temáticos
- **WHEN** un usuario ve la aplicación
- **THEN** las superficies y fondos utilizan la paleta y las imágenes de montaña/bosque de forma sutil y legible

#### Scenario: Identidad coherente
- **WHEN** un usuario navega por la aplicación
- **THEN** los colores, iconos y detalles decorativos mantienen una coherencia visual con el tema Tolocha en todas las secciones y estados

#### Scenario: Alternancia de tema
- **WHEN** un usuario pulsa el control de tema (sol/luna) en la interfaz
- **THEN** la interfaz alterna entre el tema claro y el oscuro conservando la identidad Tolocha y la legibilidad

#### Scenario: Tema por defecto oscuro
- **WHEN** un usuario sin preferencia guardada abre la aplicación
- **THEN** la interfaz se muestra en tema oscuro

### Requirement: Preferencia de tema recordada
La interfaz SHALL recordar la preferencia de tema del usuario: si hay sesión abierta, la preferencia guardada en el perfil del usuario (proporcionada por la API) SHALL aplicarse y mantenerse al navegar, recargar y volver a entrar; si no hay sesión, la preferencia elegida SHALL persistir en el dispositivo (localStorage) y aplicarse también tras recargar la página. La preferencia del perfil de un usuario con sesión SHALL tener prioridad sobre la del dispositivo.

#### Scenario: Preferencia con sesión abierta
- **WHEN** un usuario autenticado con una preferencia de tema guardada en su perfil abre o recarga la aplicación
- **THEN** la interfaz se muestra en ese tema sin volver a elegir

#### Scenario: Preferencia como invitado
- **WHEN** un usuario sin sesión elige un tema y recarga la página
- **THEN** la interfaz conserva el tema elegido en ese dispositivo

#### Scenario: La preferencia del perfil tiene prioridad
- **WHEN** un usuario inicia sesión y su preferencia de perfil difiere de la guardada en el dispositivo
- **THEN** la interfaz aplica la preferencia del perfil

#### Scenario: Guardado al cambiar con sesión
- **WHEN** un usuario autenticado cambia de tema desde la interfaz
- **THEN** la nueva preferencia se envía a la API y se aplica inmediatamente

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

### Requirement: Descarte de episodios en «Continuar escuchando»

En `/podcasts`, cada episodio de «Continuar escuchando» SHALL ofrecer una acción de descarte accesible. Al descartarlo, SHALL desaparecer de la sección sin marcarlo como completado ni alterar su progreso, y SHALL mantenerse oculto tras recargar y en otros dispositivos. Si el usuario vuelve a escuchar el episodio y se registra nuevo progreso, SHALL volver a aparecer.

#### Scenario: Descartar un episodio en progreso
- **WHEN** un usuario autenticado pulsa la acción de descarte de un episodio de «Continuar escuchando»
- **THEN** el episodio desaparece de la sección y la portada se actualiza sin recargar

#### Scenario: Descarte persistente entre dispositivos
- **WHEN** un usuario descarta un episodio y abre `/podcasts` en otro dispositivo o tras recargar la página
- **THEN** el episodio sigue sin aparecer en «Continuar escuchando»

#### Scenario: El descarte no altera el progreso
- **WHEN** un usuario descarta un episodio en progreso
- **THEN** su posición, duración y estado de completado se conservan, y el episodio sigue disponible en la ficha del podcast

#### Scenario: Reaparición al reanudar la escucha
- **WHEN** un usuario descarta un episodio y después reproduce y registra nuevo progreso en él
- **THEN** el episodio vuelve a aparecer en «Continuar escuchando»

#### Scenario: Error al descartar
- **WHEN** el descarte falla por un error de red o del servidor
- **THEN** la interfaz muestra un mensaje en español y el episodio permanece en la sección

### Requirement: Indicador de cola en la navegación

Cuando la funcionalidad de podcasts esté activa, el ítem «Cola» de la navegación de Podcasts SHALL mostrar un badge con el número de episodios en cola. El badge SHALL ocultarse cuando el conteo sea cero y SHALL actualizarse al añadir, quitar o avanzar automáticamente la cola. La portada `/podcasts` NO SHALL mostrar una tarjeta de resumen de cola.

#### Scenario: Badge con episodios en cola
- **WHEN** un usuario autenticado tiene episodios en la cola y navega por cualquier vista de podcasts
- **THEN** el ítem «Cola» del menú muestra un badge pequeño con el número de episodios

#### Scenario: Badge oculto con la cola vacía
- **WHEN** la cola del usuario está vacía
- **THEN** el ítem «Cola» no muestra badge

#### Scenario: Actualización del badge
- **WHEN** un usuario añade, quita o deja avanzar automáticamente un episodio de la cola
- **THEN** el badge refleja el nuevo conteo sin recargar la página

#### Scenario: Sin tarjeta de resumen en la portada
- **WHEN** un usuario autenticado abre `/podcasts`
- **THEN** no se muestra el bloque «Cola de reproducción» y el acceso a la cola sigue disponible desde la navegación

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

### Requirement: Integración con el cliente de escritorio
La interfaz SHALL detectar cuándo se ejecuta dentro del cliente de escritorio de TolochaRadio y, en ese caso, SHALL publicar el estado del reproductor (emisora actual, reproducción/pausa, carga y volumen) y SHALL obedecer comandos de reproducción (reproducir/pausar, detener, volumen) enviados por el contenedor. Fuera del cliente de escritorio, la interfaz SHALL comportarse igual que en navegador y PWA, sin requerir las APIs nativas.

#### Scenario: Publicación del estado del reproductor
- **WHEN** la interfaz se ejecuta dentro del cliente de escritorio y cambia la emisora o el estado de reproducción
- **THEN** comunica el nuevo estado al contenedor para que la bandeja y el centro de medios lo reflejen

#### Scenario: Obediencia de comandos del contenedor
- **WHEN** el contenedor envía un comando de reproducir/pausar, detener o cambiar el volumen
- **THEN** el reproductor de la interfaz aplica ese comando y actualiza su estado visible

#### Scenario: Comportamiento intacto fuera del cliente de escritorio
- **WHEN** la interfaz se abre en un navegador o como PWA instalada
- **THEN** funciona igual que antes, sin depender de APIs nativas ni mostrar errores por su ausencia

#### Scenario: Comando sin emisora seleccionada
- **WHEN** el contenedor envía un comando de reproducción sin que haya una emisora seleccionada
- **THEN** la interfaz ignora el comando de forma segura, sin errores visibles ni cambios de estado inconsistentes

### Requirement: Estado de error y reintento en el reproductor
El reproductor SHALL comunicar en español cuando una emisora no se puede reproducir, SHALL ofrecer una acción para reintentar y SHALL mostrar un estado de reconexión mientras lo intenta. NO SHALL mostrar un indicador de buffering indefinido cuando la reproducción ha fallado.

#### Scenario: Error de reproducción
- **WHEN** una emisora no se puede reproducir
- **THEN** el reproductor muestra un mensaje en español y un botón para reintentar

#### Scenario: Reconexión en curso
- **WHEN** el reproductor está reintentando tras una interrupción
- **THEN** la barra muestra un estado de reconexión distinto del de reproducción normal

#### Scenario: Recuperación
- **WHEN** la emisora vuelve a sonar tras un reintento
- **THEN** el mensaje de error desaparece y el reproductor vuelve al estado normal

#### Scenario: Reintento manual
- **WHEN** el usuario pulsa reintentar tras agotar los reintentos automáticos
- **THEN** el reproductor vuelve a intentar la emisora seleccionada

#### Scenario: Emisora no disponible antes de reproducir
- **WHEN** la comprobación de disponibilidad indica que la emisora no es reproducible
- **THEN** la interfaz lo comunica antes de iniciar la reproducción

### Requirement: Navegación de primer nivel entre Radio y Podcasts
Cuando `features.podcasts` esté activo en `/api/v1/config`, `AppShell` SHALL mostrar un selector `Radio | Podcasts` en escritorio y móvil. En `Radio` SHALL mostrar las vistas de radio (`/explorar`, `/favoritos`, `/historial`, `/estadisticas`, `/mis-emisoras`, con alias `/radio/*`); en `Podcasts`, las de podcasts (`/podcasts/*`). Si `features.podcasts` es `false`, el selector y las rutas de podcasts SHALL ocultarse.

#### Scenario: Cambio de sección sin interrumpir el audio
- **WHEN** un usuario autenticado con audio en reproducción cambia entre `Radio` y `Podcasts` en la cabecera
- **THEN** la barra de navegación contextual cambia a las vistas de la sección elegida y la reproducción activa continúa sin cortes

#### Scenario: Redirección de alias `/radio/*` a rutas canónicas
- **WHEN** un usuario accede a `/radio/explorar` o `/radio/favoritos`
- **THEN** el router redirige de forma transparente a `/explorar` o `/favoritos` conservando la compatibilidad con marcadores y el cliente de escritorio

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

### Requirement: Respuesta a la pulsación en botones
La interfaz SHALL dar respuesta visual inmediata a la pulsación en los botones principales (reproducir en tarjeta y fila, favorito, copiar enlace, reintentar, controles del reproductor y toggles de cabecera) mediante una reducción de escala breve al presionar.

#### Scenario: Pulsar reproducir en una tarjeta
- **WHEN** el usuario presiona el botón de reproducir de una tarjeta de emisora
- **THEN** el botón se reduce visualmente durante la pulsación y vuelve a su tamaño al soltar

#### Scenario: Pulsar control del reproductor
- **WHEN** el usuario presiona reproducir/pausar o detener en el reproductor
- **THEN** el botón muestra la misma respuesta de escala breve sin retrasar la acción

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

### Requirement: Animación del botón de favorito
El botón de favorito SHALL animarse con un "pop" breve (ampliación y retorno) al añadir o quitar una emisora de favoritos, además del cambio de color y relleno actual.

#### Scenario: Añadir a favoritos
- **WHEN** el usuario añade una emisora a favoritos
- **THEN** el corazón muestra una ampliación breve antes de quedar en estado marcado

#### Scenario: Quitar de favoritos
- **WHEN** el usuario quita una emisora de favoritos
- **THEN** el botón muestra la misma animación breve antes de quedar en estado sin marcar

### Requirement: Entrada y salida animada de menús y diálogos
Los menús desplegables (hamburguesa, menú de usuario), el desplegable del combobox de filtros y el diálogo de confirmación SHALL aparecer y desaparecer con una transición breve de opacidad combinada con escala o deslizamiento corto, en lugar de hacerlo de forma instantánea.

#### Scenario: Abrir el menú hamburguesa
- **WHEN** el usuario abre el menú hamburguesa en móvil
- **THEN** el panel aparece con fundido y deslizamiento corto descendente

#### Scenario: Cerrar un menú
- **WHEN** el usuario elige una opción, pulsa fuera o pulsa Escape
- **THEN** el panel desaparece con la transición inversa breve sin bloquear la navegación

#### Scenario: Abrir el diálogo de confirmación
- **WHEN** se abre un diálogo de confirmación
- **THEN** el fondo se funde y la caja aparece con escala y subida breve

#### Scenario: Abrir el desplegable del combobox
- **WHEN** el usuario abre un combobox de país, idioma o género
- **THEN** la lista aparece con fundido y deslizamiento corto y el chevron rota como hasta ahora

### Requirement: Entrada animada del reproductor y detalle vivo
El reproductor SHALL aparecer con un deslizamiento ascendente breve al elegirse la primera emisora o episodio, y el texto secundario ("Ahora suena" o país/idioma) SHALL transicionar con fundido al cambiar. Cuando haya reproducción en curso, el reproductor SHALL mostrar un ecualizador animado de 3 barras junto al estado.

#### Scenario: Elegir la primera emisora
- **WHEN** el usuario elige una emisora sin reproductor visible
- **THEN** el reproductor entra desde abajo con un deslizamiento breve

#### Scenario: Cambiar de emisora
- **WHEN** cambia la emisora o el título actual durante la reproducción
- **THEN** el texto secundario cambia con un fundido breve sin mover el resto de controles

#### Scenario: Reproducir y pausar
- **WHEN** la reproducción está en curso
- **THEN** se ve el ecualizador animado, y al pausar queda detenido en estado estático

### Requirement: Respeto al movimiento reducido
Todas las animaciones nuevas SHALL desactivarse o reducirse a fundidos instantáneos cuando el sistema indique `prefers-reduced-motion: reduce`, manteniendo intacta la funcionalidad.

#### Scenario: Usuario con movimiento reducido
- **WHEN** el usuario tiene activada la preferencia de movimiento reducido y pulsa un botón o abre un menú
- **THEN** la acción se ejecuta sin escalas, deslizamientos ni ecualizador animado

### Requirement: Sección «Populares» en la búsqueda de podcasts
Cuando la caja de búsqueda de podcasts esté vacía y el descubrimiento externo esté habilitado, la pantalla de búsqueda SHALL mostrar la sección «Populares» con el ranking del país seleccionado, reutilizando las tarjetas de resultado y la acción de suscripción existentes. El país por defecto SHALL ser España y la elección de país y categoría SHALL recordarse en el navegador. Al escribir un término, la sección SHALL dar paso a los resultados de búsqueda.

#### Scenario: Populares con la búsqueda vacía
- **WHEN** un usuario abre la búsqueda de podcasts sin haber elegido país antes
- **THEN** se muestra «Populares» con el ranking de España y se puede suscribir a cualquier elemento

#### Scenario: Cambio de país recordado
- **WHEN** un usuario elige otro país en el selector y recarga la página
- **THEN** «Populares» muestra el ranking del país elegido

#### Scenario: Filtro por categoría no disponible
- **WHEN** el ranking por categoría responde con error
- **THEN** la sección muestra un aviso discreto, mantiene el ranking general y la búsqueda manual sigue operativa

#### Scenario: Descubrimiento deshabilitado
- **WHEN** el servidor tiene el descubrimiento externo deshabilitado
- **THEN** la sección «Populares» no se muestra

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

### Requirement: Actividad en las tarjetas de descubrimiento
Las tarjetas de resultado de búsqueda y de «Populares» SHALL mostrar, cuando estén disponibles, la fecha del último episodio con su antigüedad relativa, el número de episodios y la frecuencia estimada con una etiqueta legible. Si el último episodio tiene más de un año, SHALL mostrar el aviso «Sin actividad reciente» y resaltar la fecha en ámbar. Los datos ausentes SHALL omitirse sin dejar huecos ni textos vacíos, y la tarjeta NO SHALL desbordarse en móvil.

#### Scenario: Podcast con datos completos
- **WHEN** un resultado incluye `latestEpisodeAt`, `episodeCount` y `estimatedFrequency`
- **THEN** la tarjeta muestra la fecha del último episodio con su antigüedad relativa, el número de episodios y la etiqueta de frecuencia estimada

#### Scenario: Podcast sin frecuencia estimada
- **WHEN** el resultado tiene fecha y número de episodios pero `estimatedFrequency` es `null`
- **THEN** la tarjeta muestra la fecha y el número de episodios y omite la etiqueta de frecuencia

#### Scenario: Podcast sin datos de actividad
- **WHEN** el resultado no tiene `latestEpisodeAt` ni `episodeCount`
- **THEN** la tarjeta no muestra la línea de actividad y conserva el resto de su contenido y la acción de suscripción

#### Scenario: Podcast sin actividad reciente
- **WHEN** el último episodio del resultado se publicó hace más de un año
- **THEN** la tarjeta resalta la fecha y muestra el aviso «Sin actividad reciente»

#### Scenario: Misma tarjeta en búsqueda y Populares
- **WHEN** el usuario consulta resultados de búsqueda o el ranking de «Populares»
- **THEN** ambas vistas muestran la información de actividad con el mismo formato

#### Scenario: Tarjeta en móvil
- **WHEN** la tarjeta se muestra en una pantalla estrecha con todos los datos de actividad
- **THEN** la línea de actividad se ajusta o trunca sin provocar desbordamiento horizontal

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

### Requirement: Elevación calibrada para cada tema
Las sombras y la elevación de tarjetas, menús, diálogos y paneles SHALL estar calibradas para el tema activo: densas en tema oscuro y suaves, en tono de la paleta, en tema claro, sin halos negros sobre fondos claros.

#### Scenario: Elevación en tema claro
- **WHEN** un usuario con tema claro abre un menú o pasa el puntero sobre una tarjeta
- **THEN** la sombra es suave y en tono de la paleta, sin halos negros

#### Scenario: Elevación en tema oscuro
- **WHEN** un usuario con tema oscuro abre un diálogo
- **THEN** el diálogo se separa claramente del fondo mediante su sombra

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
