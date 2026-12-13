# Spec Delta

## MODIFIED Requirements

### Requirement: Legibilidad en móvil y temas

La página SHALL ser legible en móvil (<640px) sin desplazamiento horizontal forzado y SHALL respetar los temas claro y oscuro con contraste suficiente en textos, ejes y celdas. Los colores de las series de los gráficos SHALL adaptarse al tema activo, conservando la paleta Sierra y distinguiéndose del fondo en ambos temas.

#### Scenario: Vista móvil

- **WHEN** el usuario abre las estadísticas en un móvil
- **THEN** las secciones se apilan en vertical y cada gráfico sigue siendo interpretable sin zoom horizontal

#### Scenario: Cambio de tema

- **WHEN** el usuario alterna entre tema claro y oscuro
- **THEN** todos los gráficos y el mapa de calor mantienen contraste y no quedan textos invisibles

#### Scenario: Series adaptadas al tema

- **WHEN** el usuario ve la evolución, el ranking o la distribución por género o país con el tema claro
- **THEN** las barras, áreas y sectores usan tonos de la paleta calibrados para el fondo claro y se distinguen entre sí y del fondo
