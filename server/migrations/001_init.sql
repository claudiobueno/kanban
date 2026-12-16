CREATE TABLE projects (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  colour     TEXT NOT NULL,
  created_at TEXT NOT NULL,
  archived   INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1))
);

-- No UNIQUE on position: contiguous renumbering is enforced by the service.
CREATE TABLE columns (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  name     TEXT NOT NULL,
  position INTEGER NOT NULL
);

-- No foreign key on column_id: deletion is guarded by the service (tasks block it).
CREATE TABLE tasks (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id   INTEGER NOT NULL REFERENCES projects(id),
  column_id    INTEGER NOT NULL REFERENCES columns(id),
  title        TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  created_at   TEXT NOT NULL,
  started_at   TEXT,
  completed_at TEXT,
  updated_at   TEXT NOT NULL
);

-- Column ids are snapshots with no foreign key, so history survives column deletion.
CREATE TABLE task_history (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id          INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  from_column_id   INTEGER,
  from_column_name TEXT,
  to_column_id     INTEGER NOT NULL,
  to_column_name   TEXT NOT NULL,
  changed_at       TEXT NOT NULL
);

CREATE INDEX idx_tasks_project ON tasks(project_id);
CREATE INDEX idx_tasks_column  ON tasks(column_id, created_at DESC, id DESC);
CREATE INDEX idx_history_task  ON task_history(task_id, changed_at);

INSERT INTO columns (name, position) VALUES
  ('To do', 0),
  ('In progress', 1),
  ('Done', 2);