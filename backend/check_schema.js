import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, 'data', 'insurance.db');

async function checkSchema() {
  try {
    const SQL = await initSqlJs();
    const buffer = fs.readFileSync(dbPath);
    const db = new SQL.Database(buffer);

    // 检查 recommendations 表结构
    const recommendationsStmt = db.prepare("PRAGMA table_info(recommendations)");
    console.log('📋 recommendations 表结构:');
    while (recommendationsStmt.step()) {
      const col = recommendationsStmt.getAsObject();
      console.log(`  - ${col.name} (${col.type})`);
    }
    recommendationsStmt.free();

    // 检查 recommendation_sessions 表结构
    const sessionsStmt = db.prepare("PRAGMA table_info(recommendation_sessions)");
    console.log('\n📋 recommendation_sessions 表结构:');
    while (sessionsStmt.step()) {
      const col = sessionsStmt.getAsObject();
      console.log(`  - ${col.name} (${col.type})`);
    }
    sessionsStmt.free();

    db.close();
  } catch (error) {
    console.error('❌ 错误:', error);
  }
}

checkSchema();
