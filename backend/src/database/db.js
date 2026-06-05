import path from "node:path";
import { fileURLToPath } from "node:url";
import sqlite3 from "sqlite3";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultPath = path.resolve(__dirname, "../../life-rpg.db");
const dbPath = process.env.DATABASE_PATH || defaultPath;

sqlite3.verbose();
export const db = new sqlite3.Database(dbPath);

export function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(error) {
      if (error) reject(error);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

export function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (error, row) => {
      if (error) reject(error);
      else resolve(row);
    });
  });
}

export function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (error, rows) => {
      if (error) reject(error);
      else resolve(rows);
    });
  });
}

export async function initializeDatabase() {
  await run("PRAGMA foreign_keys = ON");

  await run(`
    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL,
      goals TEXT NOT NULL,
      current_situation TEXT NOT NULL,
      skills_to_improve TEXT NOT NULL,
      available_hours REAL NOT NULL DEFAULT 1,
      challenge_level INTEGER NOT NULL DEFAULT 1,
      last_daily_generation TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS character (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      class_name TEXT NOT NULL,
      subclass TEXT NOT NULL,
      faction TEXT NOT NULL,
      active_faction TEXT,
      total_xp INTEGER NOT NULL DEFAULT 0,
      level INTEGER NOT NULL DEFAULT 1
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS skills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      xp INTEGER NOT NULL DEFAULT 0,
      level INTEGER NOT NULL DEFAULT 1
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS story_arcs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      goal_key TEXT,
      faction TEXT,
      description TEXT NOT NULL,
      progress INTEGER NOT NULL DEFAULT 0,
      boss_id INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS boss_battles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      max_hp INTEGER NOT NULL DEFAULT 100,
      current_hp INTEGER NOT NULL DEFAULT 100,
      xp_reward INTEGER NOT NULL DEFAULT 300,
      defeated INTEGER NOT NULL DEFAULT 0
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS quests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      type TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      xp_reward INTEGER NOT NULL,
      skill TEXT NOT NULL,
      faction TEXT,
      generated_for_date TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      story_arc_id INTEGER,
      boss_id INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      completed_at TEXT,
      FOREIGN KEY(story_arc_id) REFERENCES story_arcs(id),
      FOREIGN KEY(boss_id) REFERENCES boss_battles(id)
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS life_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entry TEXT NOT NULL,
      summary TEXT NOT NULL,
      reward TEXT,
      consequence TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS factions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      focus TEXT NOT NULL,
      class_name TEXT NOT NULL,
      subclass TEXT NOT NULL
    )
  `);

  await ensureColumn("profile", "last_daily_generation", "TEXT");
  await ensureColumn("profile", "challenge_level", "INTEGER NOT NULL DEFAULT 1");
  await ensureColumn("character", "active_faction", "TEXT");
  await ensureColumn("story_arcs", "goal_key", "TEXT");
  await ensureColumn("story_arcs", "faction", "TEXT");
  await ensureColumn("quests", "faction", "TEXT");
  await ensureColumn("quests", "generated_for_date", "TEXT");
}

export function calculateLevel(totalXp) {
  return Math.floor(Math.sqrt(totalXp / 100)) + 1;
}

export function xpForDifficulty(difficulty, level = 1) {
  const base = { easy: 25, medium: 50, hard: 100, epic: 250 }[difficulty] || 25;
  const multiplier = 1 + Math.min(Math.max(level - 1, 0), 25) * 0.04;
  return Math.round(base * multiplier);
}

async function ensureColumn(tableName, columnName, definition) {
  const columns = await all(`PRAGMA table_info(${tableName})`);
  if (!columns.some((column) => column.name === columnName)) {
    await run(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
  }
}
