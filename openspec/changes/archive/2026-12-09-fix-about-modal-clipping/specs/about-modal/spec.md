# Spec Delta

## MODIFIED Requirements

### Requirement: Modal abierto desde menú

El sistema SHALL mostrar un botón "Acerca de..." en los menús de usuario (escritorio y móvil) que, al ser pulsado, abre un diálogo modal con la información del proyecto.

#### Scenario: Usuario abre Acerca de desde menú de escritorio
- **WHEN** el usuario pulsa "Acerca de..." en el menú desplegable de escritorio
- **THEN** se abre un diálogo modal centrado con la información del proyecto

#### Scenario: Usuario abre Acerca de desde menú móvil
- **WHEN** el usuario pulsa "Acerca de..." en el menú hamburguesa móvil
- **THEN** se abre un diálogo modal centrado con la información del proyecto

#### Scenario: El diálogo no queda recortado por el menú
- **WHEN** el usuario abre "Acerca de..." desde cualquiera de los menús
- **THEN** el diálogo se muestra sobre el viewport completo, por encima del resto de la interfaz, sin que los contenedores del menú recorten su contenido

#### Scenario: El menú se cierra al abrir el diálogo
- **WHEN** el usuario pulsa "Acerca de..." en un menú
- **THEN** el menú correspondiente se cierra y el diálogo permanece abierto

## ADDED Requirements

### Requirement: Adaptación a ventanas pequeñas

El diálogo SHALL limitar su altura al espacio disponible del viewport y SHALL permitir el desplazamiento interno del contenido cuando este no quepa, manteniendo visibles la cabecera y el botón de cierre.

#### Scenario: Ventana con poca altura
- **WHEN** la altura del viewport es menor que el contenido del diálogo
- **THEN** el diálogo no excede el viewport, su contenido se puede desplazar y la cabecera con el botón de cierre sigue visible
