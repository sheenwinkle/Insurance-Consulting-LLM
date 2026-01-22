import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, 'data', 'insurance.db');

async function checkDatabase() {
  try {
    const SQL = await initSqlJs();
    const buffer = fs.readFileSync(dbPath);
    const db = new SQL.Database(buffer);

    // 检查保险产品
    const productsStmt = db.prepare('SELECT COUNT(*) as count FROM insurance_products');
    productsStmt.step();
    const productsCount = productsStmt.getAsObject().count;
    productsStmt.free();
    console.log(`✅ 保险产品数量: ${productsCount}`);

    if (productsCount > 0) {
      // 显示一些产品
      const sampleStmt = db.prepare('SELECT * FROM insurance_products LIMIT 3');
      console.log('\n📦 示例产品:');
      while (sampleStmt.step()) {
        const product = sampleStmt.getAsObject();
        console.log(`  - ${product.name} (${product.provider}): $${product.base_premium}/月`);
      }
      sampleStmt.free();
    }

    // 检查用户画像
    const profilesStmt = db.prepare('SELECT COUNT(*) as count FROM user_profiles');
    profilesStmt.step();
    const profilesCount = profilesStmt.getAsObject().count;
    profilesStmt.free();
    console.log(`\n👤 用户画像数量: ${profilesCount}`);

    if (profilesCount > 0) {
      // 显示一些用户画像
      const sampleProfileStmt = db.prepare('SELECT * FROM user_profiles LIMIT 1');
      if (sampleProfileStmt.step()) {
        const profile = sampleProfileStmt.getAsObject();
        console.log('\n📋 示例用户画像:');
        console.log(`  - 用户ID: ${profile.user_id}`);
        console.log(`  - 用户类型: ${profile.user_type}`);
        console.log(`  - 年龄: ${profile.age}`);
        console.log(`  - 预算: $${profile.monthly_budget}`);
      }
      sampleProfileStmt.free();
    }

    // 检查医疗人员
    const medicalStaffStmt = db.prepare('SELECT COUNT(*) as count FROM medical_staff');
    medicalStaffStmt.step();
    const medicalStaffCount = medicalStaffStmt.getAsObject().count;
    medicalStaffStmt.free();
    console.log(`\n🧑‍⚕️ 医疗人员数量: ${medicalStaffCount}`);

    if (medicalStaffCount > 0) {
      // 显示一些医疗人员
      const sampleMedicalStaffStmt = db.prepare('SELECT * FROM medical_staff LIMIT 5');
      console.log('\n🩺 示例医疗人员:');
      while (sampleMedicalStaffStmt.step()) {
        const staff = sampleMedicalStaffStmt.getAsObject();
        console.log(`  - 用户名: ${staff.username}, 机构: ${staff.organization}`);
      }
      sampleMedicalStaffStmt.free();
    }

    db.close();
  } catch (error) {
    console.error('❌ 错误:', error);
  }
}

checkDatabase();
