# Spec Delta

## ADDED Requirements

### Requirement: Fecha de publicación en el detalle de una lista
En la web, cada fila de episodio del detalle de una lista SHALL mostrar la fecha de publicación del episodio cuando esté disponible, tanto en listas manuales como inteligentes, usando el formato de fecha del resto de la aplicación. Si el episodio no tiene fecha de publicación, la fila SHALL omitirla sin dejar separadores vacíos.

#### Scenario: Lista manual con fecha de publicación
- **WHEN** un usuario abre el detalle de una lista manual que contiene un episodio con fecha de publicación conocida
- **THEN** la fila del episodio muestra esa fecha formateada junto al podcast y la duración

#### Scenario: Lista inteligente con fecha de publicación
- **WHEN** un usuario abre el detalle de una lista inteligente cuyos episodios evaluados tienen fecha de publicación conocida
- **THEN** las filas de los episodios muestran su fecha de publicación formateada

#### Scenario: Episodio sin fecha de publicación
- **WHEN** un episodio de una lista no tiene fecha de publicación
- **THEN** su fila no muestra fecha ni un separador vacío entre los datos restantes
