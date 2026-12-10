import schemaSql from "../../migrations/0001_init.sql?raw";
import seedSql from "../../migrations/0002_seed.sql?raw";

/**
 * Divide un script SQL en sentencias individuales respetando cadenas entre comillas,
 * comentarios "--" y cuerpos BEGIN ... END de los triggers.
 */
export function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let buffer = "";
  let inQuote = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (!inQuote && ch === "-" && sql[i + 1] === "-") {
      while (i < sql.length && sql[i] !== "\n") i++;
      buffer += "\n";
      continue;
    }
    if (ch === "'") inQuote = !inQuote;
    if (ch === ";" && !inQuote) {
      const statement = buffer.trim();
      if (/^CREATE\s+TRIGGER/i.test(statement) && !/\bEND$/i.test(statement)) {
        buffer += ch;
        continue;
      }
      if (statement) statements.push(statement);
      buffer = "";
      continue;
    }
    buffer += ch;
  }
  if (buffer.trim()) statements.push(buffer.trim());
  return statements;
}

let ready: Promise<void> | null = null;

/**
 * Garantiza que la base D1 tenga el esquema y los datos semilla.
 * Si las tablas ya existen (migraciones aplicadas con Wrangler) no hace nada;
 * si la base está vacía (por ejemplo, una base creada automáticamente en el despliegue),
 * ejecuta 0001_init.sql y 0002_seed.sql en una sola transacción por lotes.
 */
export function ensureDatabase(db: D1Database): Promise<void> {
  if (!ready) {
    ready = (async () => {
      const existing = await db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'users'")
        .first();
      if (existing) return;
      const statements = [...splitSqlStatements(schemaSql), ...splitSqlStatements(seedSql)];
      await db.batch(statements.map((statement) => db.prepare(statement)));
    })().catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}
