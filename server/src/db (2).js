import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS projects (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT NOT NULL,
  problem     TEXT NOT NULL DEFAULT '',
  solution    TEXT NOT NULL DEFAULT '',
  why         TEXT NOT NULL DEFAULT '',
  language    TEXT NOT NULL DEFAULT '',
  license     TEXT NOT NULL DEFAULT '',
  version     TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'In progress',
  icon        TEXT NOT NULL DEFAULT 'folder',
  stars       INTEGER NOT NULL DEFAULT 0,
  repo_url    TEXT NOT NULL DEFAULT '',
  live_url    TEXT NOT NULL DEFAULT '',
  story_url   TEXT NOT NULL DEFAULT '',
  position    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ratings (
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  visitor_id TEXT NOT NULL,
  value      INTEGER NOT NULL CHECK (value BETWEEN 1 AND 5),
  created_at TEXT NOT NULL,
  PRIMARY KEY (project_id, visitor_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  text       TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS comment_likes (
  comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  visitor_id TEXT NOT NULL,
  PRIMARY KEY (comment_id, visitor_id)
);

CREATE TABLE IF NOT EXISTS hackathons (
  id           TEXT PRIMARY KEY,
  year         INTEGER NOT NULL,
  name         TEXT NOT NULL,
  result       TEXT NOT NULL DEFAULT 'Participant',
  project_name TEXT NOT NULL DEFAULT '',
  overview     TEXT NOT NULL DEFAULT '',
  track        TEXT NOT NULL DEFAULT '',
  team         TEXT NOT NULL DEFAULT '',
  link         TEXT NOT NULL DEFAULT '',
  image_url    TEXT NOT NULL DEFAULT '',
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_hackathons_year ON hackathons(year DESC);

CREATE INDEX IF NOT EXISTS idx_comments_created ON comments(created_at DESC);
`;

export function openDb(file) {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);
  return db;
}
