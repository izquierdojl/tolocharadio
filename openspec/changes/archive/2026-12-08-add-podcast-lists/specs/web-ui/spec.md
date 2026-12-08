# Spec Delta

## ADDED Requirements

### Requirement: Cabecera de la sección Podcasts sin desbordamiento
En la sección Podcasts, la navegación de la cabecera SHALL mostrar texto solo en la opción activa; las demás se muestran como iconos que conservan su nombre accesible y como ayuda emergente.

#### Scenario: Escritorio
- **WHEN** un usuario autenticado abre una pantalla de Podcasts con un ancho de 1024 px o más
- **THEN** la cabecera completa, incluido el menú de usuario, cabe sin desplazamiento horizontal

#### Scenario: Opción no activa
- **WHEN** el usuario pasa el puntero sobre una opción que solo muestra su icono
- **THEN** ve el nombre de la opción
