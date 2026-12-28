# Tasks

## 1. Ramas y configuración de GitHub

- [x] 1.1 Crear la rama `dev` desde el último `main`, publicarla y configurarla como rama predeterminada del repositorio; verificar con `gh repo view` y `gh api repos/.../branches` que solo existen `dev`, `main` y las ramas de PRs abiertos.
- [x] 1.2 Ajustar la protección de `main` para exigir PR y el check `ci-ok` manteniendo `enforce_admins=false`; verificar con `gh api repos/.../branches/main/protection`.
- [x] 1.3 Podar las ramas locales y remotas ya integradas o cerradas; verificar que el árbol queda limpio y que `dev` y `main` apuntan al mismo commit de configuración.

## 2. Workflows

- [x] 2.1 Actualizar `.github/workflows/ci.yml` con disparadores en `dev`/`main`, concurrencia con cancelación solo fuera de `main`, filtros de código y Docker, salto de `quality` en PR `dev→main` y job agregador `ci-ok`; verificar YAML y ejecuciones en verde en `dev` y `main`.
- [x] 2.2 Sustituir `dependabot-automerge.yml` por `dependabot-auto-merge.yml`, limitado a PRs de Dependabot con base `dev`, esperando los checks y fusionando solo minor/patch de npm y GitHub Actions; verificar que los PRs de Rust no se fusionan solos.
- [x] 2.3 Actualizar el comentario de `.github/dependabot.yml` para reflejar que los PRs van a `dev` y que el auto-merge lo gestiona `dependabot-auto-merge`; verificar el YAML.

## 3. Documentación y tooling

- [x] 3.1 Actualizar `AGENTS.md` y `docs/desarrollo.md` con el flujo `dev` → `main`, la protección por `ci-ok`, Dependabot en `dev`, auto-merge y sincronización de `main` de vuelta en `dev` tras release; verificar que no quedan referencias al flujo antiguo de push directo a `main`.
- [x] 3.2 Actualizar el mensaje final de `scripts/bump.js` para publicar desde `main`; verificar con `node --check scripts/bump.js`.

## 4. Verificación e integración

- [x] 4.1 Ejecutar `npm run verify:full` y verificar que typecheck, lint, tests y build terminan en verde.
- [x] 4.2 Publicar el commit en `dev` y `main`, esperar el CI de ambas ramas y verificar que `ci-ok` queda en verde.
- [x] 4.3 Comprobar que Dependabot abre sus PRs nuevos contra `dev` y que el auto-merge no actúa sobre los crates de Rust.

## Workflow follow-up

- Archivar este change con `skip_specs: true` y commitear el archivado.
- En esta ocasión no se ejecuta `scripts/bump.js` ni se publica tag/release por indicación del usuario; el flujo habitual se retomará en el siguiente release desde `main`.
