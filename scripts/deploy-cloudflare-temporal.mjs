// Despliegue de SoporTI con `wrangler deploy --temporary` (sin iniciar sesión).
// Cloudflare crea una cuenta de vista previa y entrega una URL para reclamarla (60 minutos).
// La base D1 se crea automáticamente en el despliegue y el Worker carga el esquema y la semilla
// en su primera petición (src/worker/bootstrap.ts).
import { spawnSync } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);
mkdirSync("docs/evidencias", { recursive: true });
const LOG = "docs/evidencias/despliegue-temporal.log";
writeFileSync(LOG, `Despliegue temporal de SoporTI en Cloudflare - ${new Date().toISOString()}\n`);
const secret = randomBytes(32).toString("hex");
const redact = (s) => s.split(secret).join("[JWT_SECRET oculto]");
const log = (msg = "") => {
  const clean = redact(msg);
  console.log(clean);
  appendFileSync(LOG, clean + "\n");
};

function run(title, command, { allowFail = false } = {}) {
  log(`\n=== ${title} ===`);
  log(`> ${command}`);
  const res = spawnSync(command, {
    cwd: root,
    shell: true,
    encoding: "utf8",
    env: { ...process.env, CI: "true", WRANGLER_SEND_METRICS: "false" },
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 50 * 1024 * 1024,
  });
  const out = `${res.stdout ?? ""}${res.stderr ?? ""}`;
  log(out.trim());
  if (res.status !== 0 && !allowFail) {
    log(`\nERROR: el paso "${title}" terminó con código ${res.status}.`);
    process.exit(1);
  }
  return out;
}

log("SoporTI - Mesa de Ayuda TI (OTI UNSCH) :: despliegue temporal en Cloudflare");

run("1. Compilar (tsc + vite build)", "npm run build");

// 2. Ajustar la configuración generada: D1 se aprovisiona automáticamente y el JWT_SECRET
//    aleatorio viaja como variable del Worker (no queda en el código fuente).
const cfgPath = "dist/soporti_app/wrangler.json";
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
for (const db of cfg.d1_databases ?? []) delete db.database_id;
cfg.vars = { ...(cfg.vars ?? {}), JWT_SECRET: secret };
writeFileSync(cfgPath, JSON.stringify(cfg));
log("\n=== 2. Configuración de despliegue lista (D1 automática, JWT_SECRET aleatorio) ===");

const out = run("3. Desplegar con cuenta temporal", "npx wrangler deploy --temporary");
const urls = out.match(/https:\/\/[^\s"'<>)]+/g) ?? [];
const workerUrl = urls.find((u) => u.includes(".workers.dev"));
const claimUrl = urls.find((u) => /claim/i.test(u) && !u.includes(".workers.dev"));

if (claimUrl) {
  writeFileSync("docs/evidencias/claim-url.txt", claimUrl + "\n");
}
if (workerUrl) {
  const base = workerUrl.replace(/\/$/, "");
  writeFileSync("docs/evidencias/url-produccion.txt", base + "\n");
  log(`\n=== 4. Verificación en producción: ${base} ===`);
  await new Promise((r) => setTimeout(r, 6000));
  try {
    const h = await fetch(`${base}/api/health`);
    log(`GET /api/health -> ${h.status} ${await h.text()}`);
    const l = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin@unsch.edu.pe", password: "SoporTI2026!" }),
    });
    log(`POST /api/auth/login (admin) -> ${l.status}`);
  } catch (e) {
    log(`Verificación no concluyente: ${e.message}`);
  }
  log(`\nDESPLIEGUE COMPLETADO. URL pública: ${base}`);
  if (claimUrl) log("URL para reclamar la cuenta (válida 60 minutos): guardada en docs/evidencias/claim-url.txt");
} else {
  log("\nNo se encontró la URL workers.dev en la salida del paso 3.");
}
