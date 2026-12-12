# Proposal

## Why

La interfaz ya tiene un sistema de diseño (tokens pine/ocre, tema claro/oscuro por `data-theme`, iconos Lucide), pero una auditoría de solo lectura demuestra que parte no llega a pantalla o se rompe al cambiar de tema: la fuente Inter está declarada y nunca se carga, el degradado ambiental del fondo queda tapado por un fondo sólido, y en tema claro varios textos quedan ilegibles (`text-ochre-300` sobre blanco ≈ 1,72:1; `--faint` oscuro ≈ 2,86:1). A ello se suman fricciones acumuladas: foco de teclado casi invisible (un solo `focus-visible` en toda la app), cero skeletons con saltos de layout al cargar, targets táctiles de 16–32px, diálogos sin trampa de foco y botones primarios e inputs duplicados con dos lenguajes visuales. El resultado se percibe menos profesional de lo que el diseño subyacente merece, sin que falte ninguna capacidad técnica: todo el arreglo se hace con las dependencias y patrones que el proyecto ya tiene.

## What Changes

- **Tokens y tema (`index.css`)**: recalibrar `--faint`/`--muted` en oscuro y `--brand` en claro hasta cumplir contraste AA; nuevos tokens de texto de error/éxito y de peligro por tema; color de selección; dejar visible el degradado ambiental (quitar el fondo sólido que lo tapa en `AppShell`); retirar la declaración de Inter no cargada y asumir explícitamente la pila de fuentes de sistema; `env(safe-area-inset-bottom)` en el reproductor fijo.
- **Lenguaje común (solo clases)**: regla global de `focus-visible` en `@layer base`; constantes compartidas de botón primario/secundario/peligro/reintentar, de input, de badges, de menús y de barras de progreso; cabecera de página compartida; en `EmptyState` variantes de error y compacta. Se eliminan las redefiniciones locales de la clase de input y los dos lenguajes de botón primario (verde/ocre sin criterio).
- **Contraste en claro**: sustituir los colores hardcodeados sobre superficies claras (`text-ochre-300/400`, `text-moss-400`, `text-rose-300/400`, `text-pine-300`) por los tokens semánticos correspondientes (`text-brand`, error/éxito por tema), conservando intactas las «islas oscuras» sobre imagen y el reproductor, donde esos colores sí contrastan.
- **Estados**: skeletons (`animate-pulse` sobre alturas reales de tarjeta/fila) en las cargas principales; patrón único de error con botón «Reintentar» reutilizando el `refetch` existente en todas las páginas y secciones de estadísticas; `role="status"` en textos de carga; estados vacíos con siguiente paso claro.
- **Interacción y teclado**: targets ≥ 44px en las acciones críticas (asa de arrastre de la cola reutilizando la clase `.drag-handle` existente, descartar episodio, cancelar suscripción, cierres); `KeyboardSensor` de dnd-kit en la reordenación de favoritos, copiando el patrón ya usado en `QueuePanel`; trampa y restauración de foco en todos los diálogos copiando el patrón de `EpisodeDetailDialog`, con `aria-describedby`; play siempre visible en filas de episodio (sin depender de hover); indicador visual de «sonando» en tarjetas/filas (ecualizador); `prefers-reduced-motion` extendido a spinners y hovers con desplazamiento.
- **Toasts y chrome**: Sonner con el tema de la app (hoy sale claro por defecto) y desplazado por encima del reproductor fijo; sincronizar `theme-color` con el tema activo si resulta viable sin tocar el manifiesto PWA.
- **No incluye** (fuera de alcance, cambios separados si se desea): corregir el bug de propagación de `EpisodeQueueMenu` y el código muerto de paginación en `Explore` (son correcciones de lógica, no de pulido); la fase de identidad Sierra más expresiva (walls/fondos decorativos) queda como change posterior; ninguna dependencia nueva (nada de librerías de animación, componentes ni fuentes externas, coherente con el autoalojamiento y la privacidad que declara la portada); ninguna variante `dark:` de Tailwind (el tema se gobierna por `data-theme`); ningún cambio de API ni de comportamiento de reproducción, dnd-kit o diálogos más allá de foco y presentación.

## Capabilities

### New Capabilities

- `ui-accessibility`: foco visible y navegación por teclado en toda la interfaz — indicador `focus-visible` global, targets mínimos en acciones críticas, reordenación por teclado, gestión de foco en diálogos (trampa y restauración), etiquetas asociadas a controles, `prefers-reduced-motion` completo y accesibilidad de gráficos sin ratón.
- `ui-states`: lenguaje único de estados de interfaz — carga con skeleton que reserva el espacio y se anuncia, error con acción de reintentar, vacío con siguiente paso y variantes de `EmptyState` (error/compacta).

### Modified Capabilities

- `web-ui`: se endurecen sus requisitos visuales vigentes — la temática Sierra debe ser legible en ambos temas con contraste AA para texto normal (hoy hay textos a 1,6–3,1:1), el fondo temático debe ser efectivamente visible sin taparse, los toasts deben respetar el tema y no solapar el reproductor, y el estado «sonando» debe distinguirse visualmente en tarjetas y filas. El botón de reproducción visible sin hover (ya exigido para emisoras) se extiende como criterio a las filas de episodio de podcasts.

## Impact

- **Código afectado** (solo presentación, sin lógica): `apps/web/src/index.css` (tokens y reglas base), `components/AppShell.tsx`, `PlayerBar.tsx`, `StationCard.tsx`, `StationListItem.tsx`, `EmptyState.tsx`, `FavoriteButton.tsx`, `ThemeToggle.tsx`, `ViewModeToggle.tsx`, `main.tsx` (props del `Toaster`); páginas de radio y podcasts; `components/podcasts/*` y `components/stats/*` (clases, skeletons, estados, `title` en truncados). La app de escritorio consume la misma web, sin cambios propios.
- **Sin impacto en**: API (`apps/api`), stores, motor de reproducción, dnd-kit (salvo añadir el sensor de teclado ya presente en otra pantalla), manifiesto PWA (salvo, en su caso, el valor de `theme-color` en tiempo de ejecución) y dependencias (`package.json` no cambia).
- **Compatibilidad**: los tests existentes buscan por rol/etiqueta, no por clases CSS, así que el pulido no debería romperlos; se verifica con `npm run verify:full` y pase visual en ambos temas, a ancho móvil y solo con teclado.
