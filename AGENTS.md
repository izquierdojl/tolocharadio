# AGENTS.md — TolochaRadio

## Proyecto

Monorepo TypeScript con `apps/api` (Express 5 + Drizzle/better-sqlite3) y `apps/web` (React + Vite + Zustand). Flujo de trabajo spec-driven con OpenSpec: las features/mejoras entran como *changes* en `openspec/changes/`.

## Reglas generales

- Hablar y escribir textos (UI, commits, docs) en **español**.
- No publicar secretos: `.env` está gitignored; no comitearlo ni exponerlo.
- No empezar implementaciones nuevas sin que exista un change OpenSpec propuesto.
- Calidad antes de terminar una tarea: `npm run verify:full` (equivale a typecheck + lint + tests de todos los workspaces + build). Para el día a día, `npm run verify` (sin build).
- Confirmar en Docker tras cambios del backend: `docker compose up --build -d` + smoke.
- **Ramas:** `dev` es la rama de integración y la predeterminada; recibe directos los cambios pequeños y por PR los de ramas o worktrees cuando son más complejos. `main` es producción: está protegida, recibe los cambios desde `dev` y es la única que publica imágenes (tags `v*`). Dependabot, incluidas las actualizaciones de seguridad, abre sus PRs contra `dev`.
- **Carriles:** los cambios pequeños (pocos archivos, sin dependencias, Dockerfile, esquema ni desktop) pueden ir directos a `dev`; los cambios grandes van por rama/worktree + PR a `dev` (merge squash). `main` no recibe commits directos salvo el commit/tag de release del administrador. En ambos casos el CI y el release gateado siguen aplicando.
- **Archivar = commitear TODO incluido codigo.** Al archivar un change, los cambios de codigo (componentes, CSS, etc.) DEBEN estar commiteados en la rama de trabajo **antes** de mergeear a `dev`. No commitear solo los openspec y el bump: verificar con `git status` que no quedan archivos modificados sin commitear.

## Versionado y release (IMPORTANTE — a prueba de `openspec update`)

Cada vez que se **archive un change OpenSpec**, tras el archivado hay que generar obligatoriamente
una nueva versión de la aplicación, **siempre desde `main`**. Nunca se etiqueta desde `dev` ni
desde una rama de trabajo: el workflow `release` comprueba en un job `preflight` que el tag
apunta a un commit de `main` **y que el CI de ese commit está en verde**; si no, no publica nada.

1. En la rama de trabajo: commitear TODO (código + archivado/sync de specs) y fusionarla a `dev`
   (directo si es un cambio pequeño, o con PR si es grande). El CI de `dev` debe quedar en verde.
2. Cuando toque liberar, fusionar `dev` en `main` mediante PR.
3. Ya en `main` actualizado, ejecutar la release:
   - `node scripts/bump.js minor` para un change de feature/infra/docs (lo habitual), o
   - `node scripts/bump.js patch` si el change era un bugfix/hotfix.
   El script sincroniza la versión en raíz + workspaces (+ `tauri.conf.json` y `Cargo.toml`), crea el commit `chore: release vX.Y.Z` y el tag `vX.Y.Z`.
4. `git push origin main`, esperar a que el CI del commit de release esté en verde y después
   `git push origin --tags`. El tag dispara `release` (solo si está en `main` y el CI está verde)
   → GHCR; el workflow `desktop` publica los instaladores solo si cambió `apps/desktop`.
   El workflow `release` crea además la release de GitHub (con notas generadas y `Latest`) si aún no existe, de modo que toda versión tiene su release; `desktop` la reutiliza para adjuntar los instaladores.
5. Tras la release, fusionar `main` de vuelta en `dev` para que `dev` tenga el commit de versión.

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
  El workflow `release` escanea la imagen definitiva con Trivy (`HIGH`/`CRITICAL` con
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
- La protección de `main` requiere PR y el check `ci-ok` de `ci` (`changes`, `quality` y
  `docker`; los checks skipped cuentan como correctos). `enforce_admins=false`: el
  administrador puede saltarse la protección para empujar el commit y el tag de release
  generados por `scripts/bump.js`.
- No añadir `npm`/`npx` a la etapa de ejecución: el servicio solo necesita `node` y así se
  evitan las dependencias internas de npm (con CVEs propios) en la imagen publicada.

Primera versión estable: cuando el usuario la decida, `node scripts/bump.js major` (→ 1.0.0).

Esta regla está anclada aquí (y no solo en el skill `openspec-archive-change`) porque
`openspec update` regenera los archivos de `.opencode/skills/*` sobreescribiendo modificaciones
propias. Si tras `openspec update` el skill perdió el paso de release, esta sección sigue
aplicando tal cual; opcionalmente se puede re-aplicar el paso 7 al skill
(`git restore .opencode/skills/openspec-archive-change/SKILL.md` NO sirve si el template cambió:
mejor re-añadir el paso manualmente).