import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, 'data', 'insurance.db');

async function testRecommendation() {
  try {
    const SQL = await initSqlJs();
    const buffer = fs.readFileSync(dbPath);
    const db = new SQL.Database(buffer);

    // Get a user profile
    const profileStmt = db.prepare('SELECT * FROM user_profiles WHERE user_id = 1');
    profileStmt.step();
    const profile = profileStmt.getAsObject();
    profileStmt.free();

    if (!profile) {
      console.error('❌ User profile not found');
      return;
    }

    console.log('✅ User profile:', profile);

    // Get all products
    const productsStmt = db.prepare('SELECT * FROM insurance_products');
    const products = [];
    while (productsStmt.step()) {
      products.push(productsStmt.getAsObject());
    }
    productsStmt.free();

    console.log(`\n✅ Found ${products.length} products`);

    // Test recommendation algorithm
    if (products.length > 0) {
      const product = products[0];
      console.log('\n🧪 Test product:', {
        id: product.id,
        name: product.name,
        base_premium: product.base_premium,
        student_discount: product.student_discount,
        coverage_hospital: product.coverage_hospital
      });

      // Test query student discount
      const discountStmt = db.prepare('SELECT student_discount, family_discount FROM insurance_products WHERE id = ?');
      discountStmt.bind([product.id]);
      if (discountStmt.step()) {
        const discountData = discountStmt.getAsObject();
        console.log('✅ Discount data:', discountData);
      }
      discountStmt.free();
    }

    db.close();
  } catch (error) {
    console.error('❌ Error:', error);
    console.error('Error stack:', error.stack);
  }
}

testRecommendation();
