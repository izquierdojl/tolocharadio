# Spec Delta

## MODIFIED Requirements

### Requirement: Orden y agrupación del transporte en podcasts
En modo podcast, el reproductor SHALL mantener el orden `retroceder 15 s` · `reproducir/pausar` · `avanzar 30 s` en cualquier anchura: retroceder inmediatamente a la izquierda del play y avanzar a su derecha. En escritorio (>= 640 px) el transporte SHALL integrarse en la misma fila que tiempos, progreso y velocidad; en móvil (< 640 px) SHALL permanecer agrupado y centrado en una fila junto a la velocidad, con el progreso debajo.

#### Scenario: Grupo de transporte centrado
- **WHEN** un usuario reproduce un episodio de podcast en una pantalla menor de 640 px
- **THEN** el transporte aparece agrupado y centrado en su fila junto al selector de velocidad, con retroceder a la izquierda del play y avanzar a su derecha, y la fila de progreso contiene solo tiempos y deslizador

#### Scenario: Transporte integrado en escritorio
- **WHEN** un usuario reproduce un episodio de podcast en una pantalla de al menos 640 px
- **THEN** la segunda fila de la barra muestra en una sola línea el transporte con retroceder a la izquierda del play y avanzar a su derecha, seguido de los tiempos, la barra de progreso y el selector de velocidad

#### Scenario: Orden de tabulación coherente
- **WHEN** un usuario recorre los controles del reproductor de podcast con el teclado
- **THEN** el foco pasa por retroceder, después reproducir/pausar y después avanzar, en el mismo orden en que se ven

#### Scenario: Radio en vivo sin saltos
- **WHEN** un usuario reproduce una emisora de radio en vivo
- **THEN** el reproductor mantiene el botón de reproducir/pausar en la fila superior junto a la información de la emisora y no muestra controles de salto
