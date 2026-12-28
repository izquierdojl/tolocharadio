# Design

## Context

Ver `proposal.md` para los fallos observados en la primera ejecución de `publish` con `v0.55.2`. `publish` y `desktop` se disparan tras el merge en `main`; el `ci` de `main` debe detectar los cambios del merge aunque `dev` y `main` tengan el mismo árbol.

## Goals / Non-Goals

**Goals:**

- Detectar cambios reales del push en `main` (y en `dev`) para ejecutar `quality` y `docker` cuando corresponda.
- No depender de un check que puede quedar `skipped` en `desktop`.
- Corregir la vulnerabilidad de `zbus` sin ignorar el aviso.

**Non-Goals:**

- Cambiar el modelo de publicación ni la versión `0.55.2` ya publicada.
- Tocar la aplicación, la API o el esquema.

## Decisions

- **`base` explícito en `paths-filter`**: en push se usa `github.event.before` (commit anterior de la rama), porque con `dev` como rama predeterminada la comparación automática `dev...main` ve 0 archivos en un merge que solo avanza `main`. En PR se conserva `pull_request.base.sha` (equivalente al comportamiento anterior).
- **`desktop` espera `ci-ok`**: `ci-ok` agrega `changes`, `version`, `quality` y `docker` y es el check que ya usa `publish`; esperar `quality` fallaba cuando el job quedaba `skipped`. Si `ci-ok` está en verde, el CI del commit es válido.
- **`zbus 5.19.1`**: actualización mínima de lockfile con `cargo update -p zbus --precise 5.19.1`; `zbus_macros` acompaña la versión. Satisface el rango parcheado `^5.19.1` de `RUSTSEC-2026-0724` sin cambiar `Cargo.toml`.
- **Versión `0.55.3`**: patch necesario para pasar por `publish` (la versión `0.55.2` ya tiene tag) y publicar la corrección con el flujo nuevo.

## Risks / Trade-offs

- **Doble publicación seguida**: `v0.55.2` queda sin assets de escritorio; `v0.55.3` incluirá el cliente compilado al haber cambiado `Cargo.lock`. Es aceptable y deja el flujo corregido para las siguientes releases.
- **`base` en pushes nuevos**: si algún día se crea una rama con `before` en ceros, `paths-filter` puede requerir ajuste; `main` y `dev` ya existen y siempre tienen padre.
- **`ci-ok` agregador**: si un job falla, `ci-ok` falla; si se salta un job por filtro, se considera válido, igual que en la protección de `main`.

## Migration Plan

1. Subir versión a `0.55.3` en `dev` con los cambios de workflow y `Cargo.lock`.
2. PR `dev` → `main`; verificar `version`, `docker` y `ci-ok`.
3. Fusionar; `publish` debe detectar `quality` en push `main`, publicar `0.55.3`, crear tag/release y lanzar `desktop` correctamente.
4. Ejecutar `security` manualmente para confirmar que `cargo audit` pasa sin el aviso.
