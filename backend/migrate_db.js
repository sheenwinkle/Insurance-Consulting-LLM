import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, 'data', 'insurance.db');

async function migrateDatabase() {
  try {
    console.log('🔧 开始数据库迁移...');

    const SQL = await initSqlJs();
    const buffer = fs.readFileSync(dbPath);
    const db = new SQL.Database(buffer);

    // 检查是否已有 priority 列
    const checkStmt = db.prepare("PRAGMA table_info(recommendations)");
    const columns = [];
    while (checkStmt.step()) {
      columns.push(checkStmt.getAsObject().name);
    }
    checkStmt.free();

    console.log('当前列:', columns);

    // 添加缺失的列
    if (!columns.includes('priority')) {
      console.log('➕ 添加 priority 列...');
      db.run('ALTER TABLE recommendations ADD COLUMN priority INTEGER DEFAULT 1');
    }

    if (!columns.includes('score')) {
      console.log('➕ 添加 score 列...');
      db.run('ALTER TABLE recommendations ADD COLUMN score REAL DEFAULT 0.0');
    }

    if (!columns.includes('is_best_match')) {
      console.log('➕ 添加 is_best_match 列...');
      db.run('ALTER TABLE recommendations ADD COLUMN is_best_match BOOLEAN DEFAULT 0');
    }

    // 创建 medical_staff 表
    console.log('➕ 检查并创建 medical_staff 表...');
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

    // 保存数据库
    const data = db.export();
    const newBuffer = Buffer.from(data);
    fs.writeFileSync(dbPath, newBuffer);

    console.log('✅ 数据库迁移完成！');

    // 验证迁移结果
    const verifyStmt = db.prepare("PRAGMA table_info(recommendations)");
    console.log('\n📋 迁移后的 recommendations 表结构:');
    while (verifyStmt.step()) {
      const col = verifyStmt.getAsObject();
      console.log(`  - ${col.name} (${col.type})`);
    }
    verifyStmt.free();

    db.close();
  } catch (error) {
    console.error('❌ 迁移错误:', error);
    console.error(error.stack);
  }
}

migrateDatabase();
