// Despliegue de SoporTI en Cloudflare Workers + D1 (plan Free).
// Uso: doble clic en DESPLEGAR-CLOUDFLARE.bat (o `node scripts/deploy-cloudflare.mjs`).
import { spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);
mkdirSync("docs/evidencias", { recursive: true });
const LOG = "docs/evidencias/despliegue.log";
writeFileSync(LOG, `Despliegue de SoporTI en Cloudflare - ${new Date().toISOString()}\n`);

const log = (msg = "") => {
  console.log(msg);
  appendFileSync(LOG, msg + "\n");
};

function run(title, command, { input, interactive = false, allowFail = false, quiet = false } = {}) {
  log(`\n=== ${title} ===`);
  log(`> ${command}`);
  const res = spawnSync(command, {
    cwd: root,
    shell: true,
    encoding: "utf8",
    input,
    env: interactive ? process.env : { ...process.env, CI: "true", WRANGLER_SEND_METRICS: "false" },
    stdio: interactive ? "inherit" : ["pipe", "pipe", "pipe"],
    maxBuffer: 50 * 1024 * 1024,
  });
  const out = `${res.stdout ?? ""}${res.stderr ?? ""}`;
  if (!interactive && !quiet) log(out.trim());
  if (res.status !== 0 && !allowFail) {
    log(`\nERROR: el paso "${title}" terminó con código ${res.status}.`);
    process.exit(1);
  }
  return { status: res.status, out };
}

log("SoporTI - Mesa de Ayuda TI (OTI UNSCH) :: despliegue en Cloudflare");

// 1. Sesión de Cloudflare (wrangler login abre el navegador una sola vez)
let who = run("1. Verificar sesión de Cloudflare", "npx wrangler whoami", { allowFail: true, quiet: true });
if (who.status !== 0 || /not authenticated/i.test(who.out)) {
  log("No hay sesión activa: se abrirá el navegador. Pulsa 'Allow' en la página de Cloudflare.");
  run("1b. Iniciar sesión (wrangler login)", "npx wrangler login", { interactive: true });
  who = run("1c. Verificar sesión", "npx wrangler whoami", { quiet: true });
}
log("Sesión de Cloudflare verificada.");

// 2. Base de datos D1 soporti-db
const listDbs = () => {
  const r = run("2. Listar bases D1", "npx wrangler d1 list --json", { quiet: true });
  const start = r.out.indexOf("[");
  return JSON.parse(r.out.slice(start, r.out.lastIndexOf("]") + 1));
};
let db = listDbs().find((d) => d.name === "soporti-db");
if (!db) {
  run("2b. Crear base D1 soporti-db", "npx wrangler d1 create soporti-db");
  db = listDbs().find((d) => d.name === "soporti-db");
}
if (!db) {
  log("ERROR: no se pudo obtener el ID de la base soporti-db.");
  process.exit(1);
}
log(`Base D1 soporti-db lista (database_id ${db.uuid}).`);

// 3. Escribir el database_id real en wrangler.jsonc
const cfgPath = "wrangler.jsonc";
const cfg = readFileSync(cfgPath, "utf8");
writeFileSync(cfgPath, cfg.replace(/"database_id":\s*"[^"]*"/, `"database_id": "${db.uuid}"`));
log("\n=== 3. wrangler.jsonc actualizado con el database_id remoto ===");

// 4. Migraciones remotas (esquema + datos semilla)
run("4. Aplicar migraciones en D1 remoto", "npx wrangler d1 migrations apply soporti-db --remote");

// 5. Compilar
run("5. Compilar (tsc + vite build)", "npm run build");

// 6. Desplegar el Worker con sus Static Assets
const dep = run("6. Desplegar Worker soporti-app", "npx wrangler deploy");
const url = (dep.out.match(/https:\/\/[^\s]+\.workers\.dev/) || [])[0];

// 7. Secreto JWT (aleatorio, nunca se muestra ni se guarda en el código)
const secret = randomBytes(32).toString("hex");
run("7. Configurar secreto JWT_SECRET", "npx wrangler secret put JWT_SECRET", { input: `${secret}\n` });

// 8. Verificación en producción
if (url) {
  writeFileSync("docs/evidencias/url-produccion.txt", url + "\n");
  log(`\n=== 8. Verificación en producción: ${url} ===`);
  await new Promise((r) => setTimeout(r, 5000));
  try {
    const h = await fetch(`${url}/api/health`);
    log(`GET /api/health -> ${h.status} ${await h.text()}`);
    const l = await fetch(`${url}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@unsch.edu.pe", password: "SoporTI2026!" }),
    });
    log(`POST /api/auth/login (admin) -> ${l.status}`);
  } catch (e) {
    log(`Verificación no concluyente: ${e.message}`);
  }
  log(`\nDESPLIEGUE COMPLETADO. URL pública: ${url}`);
} else {
  log("\nDespliegue terminado, pero no se encontró la URL workers.dev en la salida (revisa el paso 6).");
}
