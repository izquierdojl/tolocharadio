# AGENTS.md — TolochaRadio

## Proyecto

Monorepo TypeScript con `apps/api` (Express 5 + Drizzle/better-sqlite3) y `apps/web` (React + Vite + Zustand). Flujo de trabajo spec-driven con OpenSpec: las features/mejoras entran como *changes* en `openspec/changes/`.

## Reglas generales

- Hablar y escribir textos (UI, commits, docs) en **español**.
- No publicar secretos: `.env` está gitignored; no comitearlo ni exponerlo.
- No empezar implementaciones nuevas sin que exista un change OpenSpec propuesto.
- Al terminar una tarea o un ajuste se ejecutan los tipos (`npm run typecheck`), el lint (`npm run lint`), los tests unitarios de la web (`npm test -w @tolocharadio/web`, la batería entera) y solo los tests afectados de la API (`npm test -w @tolocharadio/api -- --changed`, donde unitarios e integración comparten `test/`). No hay tests de navegador.
  - Por archivo: `npm test -w @tolocharadio/api -- test/stations.test.ts` o `npm test -w @tolocharadio/web -- src/components/PlayerBar.test.tsx`. No filtrar con `npm test` desde la raíz: el filtro se aplica a los dos workspaces y falla en el que no tiene ese archivo.
  - `--changed` solo mira lo que está sin commitear (tras commitear, `--changed origin/dev`) y solo sigue los `import`: no detecta cambios en archivos que se leen al ejecutar, como las migraciones de `apps/api/drizzle`.
- Si hay dudas sobre a qué afecta un cambio, o toca algo común (esquema de datos o migraciones, sesión, componentes compartidos, configuración o dependencias), se ejecuta la batería completa (`npm test`).
- La batería completa (`npm run verify:full`: typecheck + lint + tests de todos los workspaces + build) se ejecuta una vez con el código definitivo, antes de cerrar el change. Si después cambia el código, se repite lo afectado.
- Los retoques mínimos de un trabajo en curso, como un texto o un dato que se muestra, los hace el agente principal directamente, sin lanzar un subagente ni repetir una verificación completa. Si cambian lo que dice una especificación, también se actualiza.
- Confirmar en Docker tras cambios del backend: `docker compose up --build -d` + smoke.
- **Ramas:** `dev` es la rama de integración y la predeterminada; recibe directos los cambios pequeños y por PR los de ramas o worktrees cuando son más complejos. `main` es producción: está protegida, recibe los cambios desde `dev` y al fusionar en `main` se publica automáticamente la imagen, la etiqueta y la release. Dependabot, incluidas las actualizaciones de seguridad, abre sus PRs contra `dev`.
- **Carriles:** los cambios pequeños (pocos archivos, sin dependencias, Dockerfile, esquema ni desktop) pueden ir directos a `dev`; los cambios grandes van por rama/worktree + PR a `dev` (merge squash). `main` no recibe commits directos (salvo una operación puntual del administrador); se actualiza con PR desde `dev`. En ambos casos el CI y el release gateado siguen aplicando.
- **Archivar = commitear TODO incluido codigo.** Al archivar un change, los cambios de codigo (componentes, CSS, etc.) DEBEN estar commiteados en la rama de trabajo **antes** de mergeear a `dev`. No commitear solo los openspec y el bump: verificar con `git status` que no quedan archivos modificados sin commitear.

## Versionado y release (IMPORTANTE — a prueba de `openspec update`)

La versión se prepara en `dev` y se publica **automáticamente al fusionar en `main`**. Nunca se
etiqueta ni se empujan tags a mano: el workflow `publish` se dispara con el push a `main`, espera
a que el CI (`ci-ok`) esté en verde, construye, escanea con Trivy y prueba la imagen, la publica
en GHCR (`X.Y.Z`, `latest` y `node<versión>`), crea y sube el tag `vX.Y.Z` en el commit de merge
y crea la release de GitHub. Después lanza `desktop`, que compila y adjunta los instaladores solo
si cambió `apps/desktop` desde la release anterior.

Cada vez que se **archive un change OpenSpec**, tras el archivado hay que generar una nueva
versión de la aplicación:

1. En la rama de trabajo: commitear TODO (código + archivado/sync de specs) y fusionarla a `dev`
   (directo si es un cambio pequeño, o con PR si es grande). El CI de `dev` debe quedar en verde.
2. En `dev`, subir la versión antes de abrir el PR a `main`:
   - `node scripts/bump.js minor` (o `npm run release:spec`) para un change de feature/infra/docs (lo habitual), o
   - `node scripts/bump.js patch` (o `npm run release:fix`) si el change era un bugfix/hotfix;
   - `node scripts/bump.js major` (o `npm run release:major`) para un cambio incompatible o la primera versión estable.
   También se puede fijar una versión explícita con `npm run version:set -- X.Y.Z`. El script actualiza raíz, workspaces, `package-lock.json`, `tauri.conf.json`, `Cargo.toml` y `Cargo.lock`, pero no crea commit ni tag.
3. Commitear el cambio de versión en `dev` y abrir el PR `dev` → `main`. El check `version` de `ci` exige que la versión supere a la última etiqueta `v*`; no se puede fusionar sin subirla.
4. Fusionar el PR en `main`. El push resultante dispara `publish`, que espera el CI y publica imagen, tag y release. Si una publicación falla a medias, relanzar `publish` (`gh workflow run publish.yml --ref main`) completa lo que falte: no duplica un tag del mismo commit y, si el tag existe en otro commit, falla antes de construir.
5. Tras la release, fusionar `main` de vuelta en `dev` para que `dev` tenga el commit de merge.

### Imagen al día con Node y herramientas

El workflow `node-image` mantiene al día la base Node/Alpine de **la última release publicada**:
se ejecuta al cambiar `.nvmrc` o el propio workflow en `main`, **a diario** y a mano. Compara
el último parche `26.x` de `nodejs.org/dist/index.json` **y el digest de
`node:26-alpine`** con lo que lleva la imagen `:latest`; si cambia cualquiera, reconstruye
el tag de la última release y publica `:latest` y `:node<versión>` (por ejemplo,
`node26.14.0`) sin tocar la versión de la aplicación. **Nunca construye desde `main`**, para
que `:latest` no contenga código sin liberar. Para lanzarlo manualmente:
`gh workflow run node-image.yml --ref main` (fuerza con `-f force=true`). Los tags de
release también incluyen `:node<versión>`, y el `Dockerfile` acepta
`--build-arg NODE_VERSION=<x.y.z>`.

### Dependencias y acciones

- `npm audit --omit=dev --audit-level=high` (solo producción) bloquea la CI en cada PR y push a `dev`.
  El workflow `publish` escanea la imagen definitiva con Trivy (`HIGH`/`CRITICAL` con
  corrección) **antes de publicarla**; el workflow `security` escanea a diario la imagen
  publicada (SARIF) y audita los crates Rust con `cargo audit`. La CI solo construye la
  imagen en PRs que tocan archivos que afectan a la imagen (Dockerfile, entrypoint, dependencias,
  configuración o migraciones).
- Dependabot (`.github/dependabot.yml`) abre PRs semanales contra `dev` (rama predeterminada)
  para npm (grupos de producción y desarrollo con parches y menores) y GitHub Actions, y
  mensuales para los crates de `apps/desktop/src-tauri`. Las alertas y actualizaciones de
  seguridad están activadas en el repositorio y también van a `dev`.
- `dependabot-auto-merge.yml` fusiona en `dev` los PRs minor/patch de npm y GitHub Actions
  cuando todos los checks están en verde; las actualizaciones major y los crates Rust se revisan
  a mano. Espera explícitamente al CI y fusiona con `--squash --match-head-commit` (no usa
  `gh pr merge --auto`, porque `dev` no tiene checks requeridos).
- La protección de `main` requiere PR y el check `ci-ok` de `ci` (`changes`, `version`,
  `quality` y `docker`; los checks skipped cuentan como correctos). `enforce_admins=false`:
  el administrador puede saltarse la protección si hace falta para una operación de release.
  `publish` también espera a `ci-ok` antes de construir la imagen.
- No añadir `npm`/`npx` a la etapa de ejecución: el servicio solo necesita `node` y así se
  evitan las dependencias internas de npm (con CVEs propios) en la imagen publicada.

Primera versión estable: cuando el usuario la decida, `node scripts/bump.js major` (→ 1.0.0).

Esta regla está anclada aquí (y no solo en el skill `openspec-archive-change`) porque
`openspec update` regenera los archivos de `.opencode/skills/*` sobreescribiendo modificaciones
propias. Si tras `openspec update` el skill perdió el paso de release, esta sección sigue
aplicando tal cual; opcionalmente se puede re-aplicar el paso 7 al skill
(`git restore .opencode/skills/openspec-archive-change/SKILL.md` NO sirve si el template cambió:
mejor re-añadir el paso manualmente).