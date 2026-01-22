import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function fixProviderIds() {
  const SQL = await initSqlJs();
  const dbPath = path.join(__dirname, 'data', 'insurance.db');

  if (!fs.existsSync(dbPath)) {
    console.log('Database file not found');
    return;
  }

  const buffer = fs.readFileSync(dbPath);
  const db = new SQL.Database(buffer);

  console.log('修复 provider_id...');

  // 获取所有提供者
  const providers = db.exec('SELECT id, username, company_name FROM insurance_providers');
  console.log('Found providers:', providers);

  if (providers.length > 0 && providers[0].values) {
    providers[0].values.forEach(([id, username, companyName]) => {
      console.log(`\nProvider: ${username} (ID: ${id}, Company: ${companyName})`);

      // 尝试通过公司名称匹配产品
      if (companyName) {
        const stmt = db.prepare('UPDATE insurance_products SET provider_id = ? WHERE LOWER(provider) = LOWER(?) AND provider_id IS NULL');
        stmt.bind([id, companyName]);
        stmt.step();
        stmt.free();
        console.log(`  Updated products with provider = '${companyName}'`);
      }
    });
  }

  // 显示更新后的结果
  console.log('\n=== 更新后的产品列表 ===');
  const products = db.exec('SELECT id, name, provider, provider_id FROM insurance_products WHERE provider_id IS NOT NULL');
  if (products.length > 0) {
    console.log(products[0].values);
  }

  // 保存数据库
  const data = db.export();
  const newBuffer = Buffer.from(data);
  fs.writeFileSync(dbPath, newBuffer);
  console.log('\n✅ 数据库已更新并保存');

  db.close();
}

fixProviderIds().catch(console.error);
