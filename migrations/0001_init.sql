-- SoporTI – Mesa de Ayuda TI (OTI - UNSCH)
-- Migración 0001: Esquema inicial en Cloudflare D1 (SQLite)

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'usuario' CHECK (role IN ('usuario', 'tecnico', 'admin')),
  department TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS locations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  building TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS tickets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  location_id INTEGER REFERENCES locations(id) ON UPDATE CASCADE ON DELETE SET NULL,
  location_detail TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('critica', 'alta', 'media', 'baja')),
  status TEXT NOT NULL DEFAULT 'abierto' CHECK (status IN ('abierto', 'en_progreso', 'en_espera', 'resuelto', 'cerrado')),
  requester_id INTEGER NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  assignee_id INTEGER REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  sla_hours INTEGER NOT NULL CHECK (sla_hours IN (4, 8, 24, 72)),
  sla_due_at TEXT NOT NULL,
  sla_paused_at TEXT,
  sla_paused_seconds INTEGER NOT NULL DEFAULT 0,
  resolved_at TEXT,
  closed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS ticket_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON UPDATE CASCADE ON DELETE CASCADE,
  author_id INTEGER NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  body TEXT NOT NULL,
  is_internal INTEGER NOT NULL DEFAULT 0 CHECK (is_internal IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS ticket_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id INTEGER NOT NULL REFERENCES tickets(id) ON UPDATE CASCADE ON DELETE CASCADE,
  actor_id INTEGER NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (
    event_type IN (
      'creado',
      'asignado',
      'reasignado',
      'cambio_estado',
      'cambio_prioridad',
      'comentario',
      'nota_interna',
      'reabierto'
    )
  ),
  old_value TEXT,
  new_value TEXT,
  metadata_json TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS kb_articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  summary TEXT NOT NULL,
  content TEXT NOT NULL,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  author_id INTEGER NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  is_published INTEGER NOT NULL DEFAULT 0 CHECK (is_published IN (0, 1)),
  helpful_yes INTEGER NOT NULL DEFAULT 0,
  helpful_no INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Índices para consultas frecuentes, paginación y dashboard
CREATE INDEX IF NOT EXISTS idx_users_role_active
  ON users(role, is_active);

CREATE INDEX IF NOT EXISTS idx_tickets_requester_status
  ON tickets(requester_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_tickets_assignee_status
  ON tickets(assignee_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_tickets_status_priority
  ON tickets(status, priority, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_tickets_category
  ON tickets(category_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_tickets_created_at
  ON tickets(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ticket_comments_ticket
  ON ticket_comments(ticket_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_ticket_events_ticket
  ON ticket_events(ticket_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_kb_articles_published_cat
  ON kb_articles(is_published, category_id, updated_at DESC);

-- Trigger atómico para generar código único correlativo TK-XXXX (RN-03)
CREATE TRIGGER IF NOT EXISTS trg_tickets_generate_code
AFTER INSERT ON tickets
FOR EACH ROW
WHEN NEW.code IS NULL OR NEW.code = ''
BEGIN
  UPDATE tickets
  SET code = 'TK-' || printf('%04d', NEW.id)
  WHERE id = NEW.id;
END;
