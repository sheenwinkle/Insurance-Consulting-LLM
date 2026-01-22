import initSqlJs from 'sql.js';
import { config } from '../config.js';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database file path
const dbPath = path.resolve(__dirname, '..', '..', config.database.path);

let db = null;
let SQL = null;

// Initialize sql.js
async function initSqlJsModule() {
  if (!SQL) {
    SQL = await initSqlJs();
  }
  return SQL;
}

// Create or load database
async function initDatabase() {
  const SQL = await initSqlJsModule();

  // Ensure data directory exists
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  // If database file exists, load from file
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
    console.log('✅ Database loaded from file');
  } else {
    // Create new database
    db = new SQL.Database();
    console.log('✅ New database created');
  }

  // Enable foreign key constraints
  db.run('PRAGMA foreign_keys = ON');

  // Initialize database tables
  createTables();

  return db;
}

// Create database tables
function createTables() {
  // Users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      email TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Insurance products table
  db.run(`
    CREATE TABLE IF NOT EXISTS insurance_products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      provider TEXT NOT NULL,
      provider_id INTEGER,
      type TEXT NOT NULL,
      base_premium REAL NOT NULL,
      min_age INTEGER,
      max_age INTEGER,
      coverage_hospital BOOLEAN DEFAULT 0,
      coverage_extras BOOLEAN DEFAULT 0,
      coverage_dental BOOLEAN DEFAULT 0,
      coverage_optical BOOLEAN DEFAULT 0,
      coverage_physio BOOLEAN DEFAULT 0,
      excess_amount REAL DEFAULT 0,
      annual_limit REAL,
      student_discount REAL DEFAULT 0,
      family_discount REAL DEFAULT 0,
      description TEXT,
      features TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (provider_id) REFERENCES insurance_providers(id)
    );
  `);

  // Conversation history table
  db.run(`
    CREATE TABLE IF NOT EXISTS conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // Insurance recommendation records table
  db.run(`
    CREATE TABLE IF NOT EXISTS recommendations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      session_id TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      reason TEXT,
      user_age INTEGER,
      user_budget REAL,
      priority INTEGER DEFAULT 1,
      score REAL DEFAULT 0.0,
      is_best_match BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (product_id) REFERENCES insurance_products(id)
    );
  `);

  // Recommendation sessions table
  db.run(`
    CREATE TABLE IF NOT EXISTS recommendation_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT UNIQUE NOT NULL,
      user_id INTEGER NOT NULL,
      session_type TEXT DEFAULT 'chat',
      user_profile_snapshot TEXT,
      total_recommendations INTEGER DEFAULT 0,
      best_recommendation_id INTEGER,
      session_score REAL DEFAULT 0.0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (best_recommendation_id) REFERENCES recommendations(id)
    );
  `);

  // User profile table (personal information)
  db.run(`
    CREATE TABLE IF NOT EXISTS user_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      user_type TEXT,
      age INTEGER,
      occupation TEXT,
      monthly_budget REAL,
      is_student BOOLEAN DEFAULT 0,
      is_family BOOLEAN DEFAULT 0,
      need_hospital BOOLEAN DEFAULT 1,
      need_dental BOOLEAN DEFAULT 0,
      need_optical BOOLEAN DEFAULT 0,
      need_physio BOOLEAN DEFAULT 0,
      need_extras BOOLEAN DEFAULT 0,
      health_conditions TEXT,
      notes TEXT,
      avatar_url TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // Insurance providers table
  db.run(`
    CREATE TABLE IF NOT EXISTS insurance_providers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      email TEXT,
      company_name TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Medical staff table
  db.run(`
    CREATE TABLE IF NOT EXISTS medical_staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      organization TEXT NOT NULL,
      email TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // If avatar_url column doesn't exist, add it (for migrating existing database)
  try {
    db.run('ALTER TABLE user_profiles ADD COLUMN avatar_url TEXT');
  } catch (e) {
    // Column already exists, ignore error
  }

  // If provider_id column doesn't exist, add it (for migrating existing database)
  try {
    db.run('ALTER TABLE insurance_products ADD COLUMN provider_id INTEGER');
  } catch (e) {
    // Column already exists, ignore error
  }

  // If score column doesn't exist in recommendations table, add it (for migrating existing database)
  try {
    db.run('ALTER TABLE recommendations ADD COLUMN score REAL DEFAULT 0.0');
  } catch (e) {
    // Column already exists, ignore error
  }

  // If is_best_match column doesn't exist in recommendations table, add it (for migrating existing database)
  try {
    db.run('ALTER TABLE recommendations ADD COLUMN is_best_match BOOLEAN DEFAULT 0');
  } catch (e) {
    // Column already exists, ignore error
  }

  // If priority column doesn't exist in recommendations table, add it (for migrating existing database)
  try {
    db.run('ALTER TABLE recommendations ADD COLUMN priority INTEGER DEFAULT 1');
  } catch (e) {
    // Column already exists, ignore error
  }

  // Medical costs table (Common Australian medical condition treatment costs)
  db.run(`
    CREATE TABLE IF NOT EXISTS medical_costs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      condition_name TEXT NOT NULL,
      condition_category TEXT NOT NULL,
      treatment_type TEXT NOT NULL,
      public_hospital_cost REAL,
      private_hospital_cost REAL,
      average_length_of_stay INTEGER,
      medicare_rebate REAL,
      out_of_pocket_without_insurance REAL,
      out_of_pocket_with_insurance REAL,
      description TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  console.log('✅ Database tables initialized');
}

// Save database to file
function saveDatabase() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  }
}

// Wrap query methods to make them easier to use
const dbWrapper = {
  // Get database instance
  getDb: () => db,

  // Execute SQL (no return value)
  exec: (sql) => {
    db.run(sql);
    saveDatabase();
  },

  // Prepare statement
  prepare: (sql) => {
    return {
      run: (...params) => {
        db.run(sql, params);
        saveDatabase();

        // Get last inserted row ID (simulate better-sqlite3 behavior)
        const lastIdStmt = db.prepare('SELECT last_insert_rowid() as id');
        lastIdStmt.step();
        const lastId = lastIdStmt.getAsObject().id;
        lastIdStmt.free();

        return {
          lastInsertRowid: lastId,
          changes: 1 // sql.js doesn't provide this value directly, simplified handling
        };
      },
      get: (...params) => {
        const stmt = db.prepare(sql);
        stmt.bind(params);
        const result = stmt.step() ? stmt.getAsObject() : null;
        stmt.free();
        return result;
      },
      all: (...params) => {
        const stmt = db.prepare(sql);
        stmt.bind(params);
        const results = [];
        while (stmt.step()) {
          results.push(stmt.getAsObject());
        }
        stmt.free();
        return results;
      }
    };
  },

  // Execute query directly (return results)
  query: (sql, params = []) => {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const results = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
  },

  // Execute single query (return single row)
  queryOne: (sql, params = []) => {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const result = stmt.step() ? stmt.getAsObject() : null;
    stmt.free();
    return result;
  },

  // Manual save
  save: saveDatabase
};

// Export initialization function and wrapper
export { initDatabase, dbWrapper as default, saveDatabase };
