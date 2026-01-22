// Test: Compare products by name (users don't need to know IDs)
import { compareProductsByNameStandalone } from './src/tools/compareStandalone.js';
import db, { initDatabase } from './src/db/database.js';

await initDatabase();

console.log('🧪 Name-based comparison test started...');

// Select 2-4 product names from database
const rows = db.prepare(`
  SELECT name FROM insurance_products ORDER BY base_premium ASC LIMIT 3
`).all();

if (!rows || rows.length < 2) {
  console.error('❌ Insufficient data: Please run npm run seed first');
  process.exit(1);
}

const names = rows.map(r => r.name);
console.log('Selected product names:', names);

try {
  const data = await compareProductsByNameStandalone(names, { userAge: 22 });
  if (data.error) {
    console.error('❌ Comparison failed:', data.error);
    process.exit(1);
  }
  console.log('✅ Comparison successful, summary:');
  console.log(data.summary);
  console.log('Example product:');
  console.log(data.products[0]);
  console.log('\n🎉 Test passed');
} catch (e) {
  console.error('❌ Test exception:', e?.message || e);
  process.exit(1);
}
