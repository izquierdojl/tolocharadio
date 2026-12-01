# Spec Delta

## ADDED Requirements

### Requirement: Restauración del episodio en reproducción en el reproductor
Al abrir la aplicación con sesión iniciada y el reproductor vacío, el cliente web SHALL cargar el episodio en reproducción del usuario en el panel inferior, en pausa y en su posición guardada, sin iniciar audio. Al pulsar reproducir SHALL continuar desde esa posición, aunque esté en los primeros 5 s o en los últimos 30 s.

#### Scenario: Abrir en otro dispositivo
- **WHEN** un usuario dejó un episodio en el minuto 12:00 en un dispositivo y abre la aplicación en otro
- **THEN** el panel inferior muestra ese episodio en pausa en 12:00 y, al pulsar reproducir, continúa desde ahí

#### Scenario: Sin reproducción automática
- **WHEN** la aplicación restaura el episodio en reproducción
- **THEN** no suena nada ni se contabiliza escucha hasta que el usuario pulsa reproducir

#### Scenario: Ajustar la posición antes de reproducir
- **WHEN** el usuario avanza o retrocede el episodio restaurado sin haberlo reproducido
- **THEN** la nueva posición se guarda y la reproducción comienza en ella

#### Scenario: Sin episodio en reproducción
- **WHEN** el usuario no tiene episodio en reproducción
- **THEN** el panel inferior se muestra vacío como hasta ahora

### Requirement: Actualización del reproductor en pausa
Mientras no haya audio activo y el reproductor esté vacío o con un episodio en pausa o fallido, el cliente SHALL consultar el episodio en reproducción al volver a primer plano y periódicamente (cada 30 s como máximo) mientras sea visible, y reflejar los cambios de episodio y posición hechos en otros dispositivos. NO SHALL alterar un reproductor activo ni uno con una emisora cargada.

#### Scenario: Avance en otro dispositivo
- **WHEN** un dispositivo con el episodio en pausa en 10:00 vuelve a primer plano después de que otro lo llevara a 30:00
- **THEN** el panel muestra 30:00 sin iniciar la reproducción

#### Scenario: Cambio de episodio en otro dispositivo
- **WHEN** otro dispositivo selecciona un episodio distinto y este vuelve a primer plano con el anterior en pausa
- **THEN** el panel muestra el nuevo episodio en pausa en su posición

#### Scenario: Terminado o quitado en otro dispositivo
- **WHEN** el servidor ya no tiene episodio en reproducción y este reproductor tiene en pausa el que lo era
- **THEN** el panel inferior queda vacío

#### Scenario: Reproductor activo
- **WHEN** hay un episodio sonando, conectando o reconectando y otro dispositivo cambia el episodio en reproducción
- **THEN** la reproducción local continúa sin cambios

#### Scenario: Emisora cargada
- **WHEN** el reproductor tiene una emisora de radio, sonando o en pausa
- **THEN** la sincronización no la sustituye

#### Scenario: Consulta fallida
- **WHEN** la consulta del episodio en reproducción falla
- **THEN** el reproductor conserva su estado sin mostrar un error

### Requirement: Publicación del episodio en reproducción desde el reproductor
Al iniciar un episodio, el cliente SHALL registrarlo como episodio en reproducción del usuario, reintentando mientras siga sonando si el registro falla. El botón de cerrar del reproductor SHALL guardar la posición y liberar el episodio. Cambiar a una emisora o cerrar sesión NO SHALL liberarlo.

#### Scenario: Iniciar un episodio
- **WHEN** el usuario reproduce un episodio desde una lista, una ficha, favoritos o la cola
- **THEN** ese episodio pasa a ser su episodio en reproducción en todos sus dispositivos

#### Scenario: Cerrar el reproductor
- **WHEN** el usuario pulsa el botón de cerrar con un episodio cargado
- **THEN** el panel queda vacío, se guarda la posición y el episodio vuelve al principio de la cola

#### Scenario: Cambiar a la radio
- **WHEN** el usuario pasa de un episodio a una emisora y más tarde vuelve a abrir la aplicación
- **THEN** el episodio reaparece en el panel inferior en la posición donde lo dejó

#### Scenario: Cierre de sesión
- **WHEN** el usuario cierra sesión con un episodio cargado
- **THEN** el reproductor se vacía en ese dispositivo y el episodio sigue siendo su episodio en reproducción

### Requirement: Envío de progreso solo ante cambios locales
El cliente SHALL enviar el progreso de un episodio únicamente cuando su posición, tiempo escuchado o estado de finalización hayan cambiado en ese dispositivo desde el último envío confirmado. Un reproductor restaurado o en pausa sin actividad nueva NO SHALL sobrescribir el progreso guardado por otro dispositivo.

#### Scenario: Cerrar un dispositivo que quedó atrás
- **WHEN** un dispositivo pausó en 10:00, otro avanzó hasta 30:00 y el primero se oculta o se cierra
- **THEN** el progreso guardado sigue en 30:00

#### Scenario: Restaurar y cerrar sin reproducir
- **WHEN** se abre la aplicación, se restaura el episodio y se cierra sin interactuar
- **THEN** no se envía ningún progreso

### Requirement: Salto manual al siguiente episodio
Al pedir «siguiente» desde los controles multimedia con un episodio cargado, el cliente SHALL reproducir el primer episodio de «a continuación» desde su posición guardada reanudable y enviar el saltado al final de la cola. Si no hay siguiente, SHALL mantener la reproducción actual.

#### Scenario: Saltar con cola
- **WHEN** con A en reproducción y B y C a continuación, el usuario pulsa «siguiente»
- **THEN** suena B y la cola a continuación queda como C, A

#### Scenario: Saltar sin cola
- **WHEN** no hay episodios a continuación y el usuario pulsa «siguiente»
- **THEN** la reproducción actual no cambia
