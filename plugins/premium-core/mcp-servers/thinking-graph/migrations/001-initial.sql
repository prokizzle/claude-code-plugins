-- Thinking Graph Schema v1
-- Sessions, Nodes (with FTS5), Edges, Skill Registry

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- ─── Sessions ────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS sessions (
  id            TEXT PRIMARY KEY,
  project_id    TEXT,
  project_path  TEXT,
  description   TEXT,
  started_at    TEXT NOT NULL DEFAULT (datetime('now')),
  last_active   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_project ON sessions(project_id);

-- ─── Nodes ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS nodes (
  id              TEXT PRIMARY KEY,
  type            TEXT NOT NULL CHECK (type IN (
                    'thought','decision','insight','code_fact','assumption',
                    'detection','tech_debt','principle','pattern',
                    'skill_result','research'
                  )),
  content         TEXT NOT NULL,
  session_id      TEXT REFERENCES sessions(id),
  project_id      TEXT,
  metadata        TEXT DEFAULT '{}',
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now')),

  -- Backward compat with sequential-thinking
  thought_number  INTEGER,
  total_thoughts  INTEGER,
  branch_id       TEXT,
  is_revision     INTEGER DEFAULT 0,
  revises_thought INTEGER
);

CREATE INDEX IF NOT EXISTS idx_nodes_type    ON nodes(type);
CREATE INDEX IF NOT EXISTS idx_nodes_session ON nodes(session_id);
CREATE INDEX IF NOT EXISTS idx_nodes_project ON nodes(project_id);
CREATE INDEX IF NOT EXISTS idx_nodes_branch  ON nodes(branch_id);
CREATE INDEX IF NOT EXISTS idx_nodes_created ON nodes(created_at);

-- Full-text search
CREATE VIRTUAL TABLE IF NOT EXISTS nodes_fts USING fts5(
  content,
  content='nodes',
  content_rowid='rowid'
);

-- Keep FTS in sync
CREATE TRIGGER IF NOT EXISTS nodes_ai AFTER INSERT ON nodes BEGIN
  INSERT INTO nodes_fts(rowid, content) VALUES (new.rowid, new.content);
END;

CREATE TRIGGER IF NOT EXISTS nodes_au AFTER UPDATE ON nodes BEGIN
  INSERT INTO nodes_fts(nodes_fts, rowid, content) VALUES ('delete', old.rowid, old.content);
  INSERT INTO nodes_fts(rowid, content) VALUES (new.rowid, new.content);
END;

CREATE TRIGGER IF NOT EXISTS nodes_ad AFTER DELETE ON nodes BEGIN
  INSERT INTO nodes_fts(nodes_fts, rowid, content) VALUES ('delete', old.rowid, old.content);
END;

-- ─── Edges ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS edges (
  id            TEXT PRIMARY KEY,
  source_id     TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  target_id     TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
  type          TEXT NOT NULL CHECK (type IN (
                  'depends_on','contradicts','supports','refines',
                  'supersedes','similar_to','located_in','violates',
                  'addresses','detected_by','invoked_by'
                )),
  weight        REAL DEFAULT 1.0 CHECK (weight >= 0 AND weight <= 1),
  reasoning     TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),

  UNIQUE(source_id, target_id, type)
);

CREATE INDEX IF NOT EXISTS idx_edges_source ON edges(source_id);
CREATE INDEX IF NOT EXISTS idx_edges_target ON edges(target_id);
CREATE INDEX IF NOT EXISTS idx_edges_type   ON edges(type);

-- ─── Skill Registry ──────────────────────────────────────

CREATE TABLE IF NOT EXISTS skill_registry (
  id            TEXT PRIMARY KEY,
  plugin_name   TEXT NOT NULL,
  skill_name    TEXT NOT NULL,
  verb          TEXT,
  invocation    TEXT NOT NULL,
  areas         TEXT DEFAULT '[]',
  detects       TEXT DEFAULT '[]',
  produces      TEXT DEFAULT '[]',
  invokes       TEXT DEFAULT '[]',
  platform      TEXT,

  UNIQUE(plugin_name, skill_name)
);
