// Versión única del proyecto.
//   node scripts/version.js set X.Y.Z   actualiza todos los paquetes y manifiestos
//   node scripts/version.js check       exige que la versión supere a la última publicada
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

export const isVersion = (version) => SEMVER.test(version);

/** Orden de versiones semánticas: negativo si `a` es anterior a `b`. */
export function compareVersions(a, b) {
  const [x, y] = [a, b].map((version) => {
    const match = SEMVER.exec(version);
    if (!match) throw new Error(`«${version}» no es una versión semántica`);
    return { core: match.slice(1, 4).map(Number), pre: match[4]?.split(".") };
  });
  for (let i = 0; i < 3; i++) if (x.core[i] !== y.core[i]) return x.core[i] - y.core[i];
  if (!x.pre || !y.pre) return Number(!x.pre) - Number(!y.pre);
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i++) {
    const [p, q] = [x.pre[i], y.pre[i]];
    if (p === q) continue;
    if (p === undefined || q === undefined) return p === undefined ? -1 : 1;
    const [n, m] = [/^\d+$/.test(p), /^\d+$/.test(q)];
    if (n && m) return Number(p) - Number(q);
    if (n !== m) return n ? -1 : 1;
    return p < q ? -1 : 1;
  }
  return 0;
}

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const writeJson = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);

/** Carpetas de los workspaces declarados en el `package.json` raíz. */
function workspaces(root) {
  const patterns = readJson(join(root, "package.json")).workspaces ?? [];
  return patterns
    .flatMap((pattern) =>
      pattern.endsWith("/*")
        ? readdirSync(join(root, pattern.slice(0, -2))).map((name) => `${pattern.slice(0, -2)}/${name}`)
        : [pattern],
    )
    .filter((dir) => existsSync(join(root, dir, "package.json")));
}

const DESKTOP_DIR = "apps/desktop/src-tauri";

function desktopFiles(root) {
  const dir = join(root, DESKTOP_DIR);
  return {
    tauriConf: join(dir, "tauri.conf.json"),
    cargoToml: join(dir, "Cargo.toml"),
    cargoLock: join(dir, "Cargo.lock"),
  };
}

function cargoPackageName(cargoToml) {
  return /^name = "([^"]+)"/m.exec(cargoToml)?.[1];
}

function cargoPackageVersion(cargoLock, packageName) {
  const block = new RegExp(
    `\\[\\[package\\]\\]\\r?\\nname = "${packageName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"\\r?\\nversion = "([^"]+)"`,
  ).exec(cargoLock);
  return block?.[1];
}

export function setVersion(root, version) {
  if (!isVersion(version)) throw new Error(`«${version}» no es una versión semántica`);
  const dirs = ["", ...workspaces(root)];
  for (const dir of dirs) {
    const path = join(root, dir, "package.json");
    writeJson(path, { ...readJson(path), version });
  }

  const lockPath = join(root, "package-lock.json");
  if (existsSync(lockPath)) {
    const lock = readJson(lockPath);
    lock.version = version;
    if (lock.packages?.[""]) lock.packages[""].version = version;
    for (const dir of dirs) if (lock.packages?.[dir]) lock.packages[dir].version = version;
    writeJson(lockPath, lock);
  }

  const { tauriConf, cargoToml, cargoLock } = desktopFiles(root);
  if (existsSync(tauriConf)) writeJson(tauriConf, { ...readJson(tauriConf), version });
  if (existsSync(cargoToml)) {
    const text = readFileSync(cargoToml, "utf8");
    const updated = text.replace(/^version\s*=\s*"[^"]*"/m, `version = "${version}"`);
    if (updated === text && !new RegExp(`^version\\s*=\\s*"${version}"`, "m").test(text)) {
      throw new Error(`No se encontró la versión en ${cargoToml}`);
    }
    writeFileSync(cargoToml, updated);
    const packageName = cargoPackageName(text);
    if (packageName && existsSync(cargoLock)) {
      const lockText = readFileSync(cargoLock, "utf8");
      const pattern = new RegExp(
        `(\\[\\[package\\]\\]\\r?\\nname = "${packageName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"\\r?\\nversion = ")[^"]*(")`,
      );
      if (!pattern.test(lockText)) throw new Error(`No se encontró ${packageName} en ${cargoLock}`);
      writeFileSync(cargoLock, lockText.replace(pattern, `$1${version}$2`));
    }
  }
}

/** Devuelve los problemas encontrados; vacío si la versión se puede publicar. */
export function checkVersion(root, published) {
  const { version } = readJson(join(root, "package.json"));
  if (!isVersion(version)) return [`La versión «${version}» no es una versión semántica`];
  const problems = [];

  for (const dir of workspaces(root)) {
    const pkg = readJson(join(root, dir, "package.json"));
    if (pkg.version !== version) {
      problems.push(`El paquete ${pkg.name} tiene la versión ${pkg.version} y el proyecto la ${version}`);
    }
  }

  const lockPath = join(root, "package-lock.json");
  if (existsSync(lockPath)) {
    const lock = readJson(lockPath);
    if (lock.version !== undefined && lock.version !== version) {
      problems.push(`package-lock.json tiene la versión ${lock.version} y el proyecto la ${version}`);
    }
    for (const dir of ["", ...workspaces(root)]) {
      const entry = lock.packages?.[dir];
      if (entry?.version !== undefined && entry.version !== version) {
        problems.push(`package-lock.json (${dir || "raíz"}) tiene la versión ${entry.version} y el proyecto la ${version}`);
      }
    }
  }

  const { tauriConf, cargoToml, cargoLock } = desktopFiles(root);
  if (existsSync(tauriConf)) {
    const desktop = readJson(tauriConf).version;
    if (desktop !== version) {
      problems.push(`tauri.conf.json tiene la versión ${desktop} y el proyecto la ${version}`);
    }
  }
  if (existsSync(cargoToml)) {
    const cargo = readFileSync(cargoToml, "utf8");
    const cargoVersion = /^version\s*=\s*"([^"]*)"/m.exec(cargo)?.[1];
    if (cargoVersion !== version) {
      problems.push(`Cargo.toml tiene la versión ${cargoVersion} y el proyecto la ${version}`);
    }
    if (existsSync(cargoLock)) {
      const packageName = cargoPackageName(cargo);
      const lockVersion = packageName ? cargoPackageVersion(readFileSync(cargoLock, "utf8"), packageName) : undefined;
      if (lockVersion !== version) {
        problems.push(`Cargo.lock tiene la versión ${lockVersion} y el proyecto la ${version}`);
      }
    }
  }

  if (published && compareVersions(version, published) <= 0) {
    problems.push(`La versión ${version} no supera a la publicada ${published}`);
  }
  return problems;
}

/** La mayor de las etiquetas `vX.Y.Z` del repositorio. */
export function latestPublished(root) {
  return execFileSync("git", ["tag", "--list", "v*"], { cwd: root, encoding: "utf8" })
    .split("\n")
    .map((tag) => tag.slice(1))
    .filter(isVersion)
    .sort(compareVersions)
    .at(-1);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMain) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const [command, value] = process.argv.slice(2);
  if (command === "set" && value) {
    setVersion(root, value);
    console.log(`Versión ${value} en todos los paquetes y manifiestos.`);
  } else if (command === "check") {
    const published = latestPublished(root);
    const problems = checkVersion(root, published);
    for (const problem of problems) console.error(problem);
    if (problems.length) process.exitCode = 1;
    else console.log(`Versión correcta. Última publicada: ${published ?? "ninguna"}.`);
  } else {
    console.error("Uso: node scripts/version.js set X.Y.Z | check");
    process.exitCode = 1;
  }
}
