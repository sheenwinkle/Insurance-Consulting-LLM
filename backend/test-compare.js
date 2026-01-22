// Test insurance product multi-dimensional comparison function (tool 3)
import { compareProductsRaw, compareProductsTool } from './src/tools/insuranceTools.js';
import db, { initDatabase } from './src/db/database.js';

// Initialize database
await initDatabase();

console.log('🧪 Insurance product multi-dimensional comparison test started...\n');
console.log('─'.repeat(80));

// Prepare test data: get 2-4 products from database
const candidates = db
  .prepare(
    `SELECT id, name, base_premium, min_age, max_age
     FROM insurance_products
     ORDER BY base_premium ASC
     LIMIT 4`
  )
  .all();

if (!candidates || candidates.length < 2) {
  console.error('❌ Insufficient data: Please run npm run seed first to insert sample insurance products');
  process.exit(1);
}

const productIds = candidates.map((c) => Number(c.id));
console.log(`Selected product IDs: ${productIds.join(', ')}`);
console.log('Product list:');
candidates.forEach((p, i) => {
  console.log(`  ${i + 1}. [${p.id}] ${p.name} - $${Number(p.base_premium).toFixed(2)} / month`);
});
console.log();

// Set a test age for age adaptation
const testAge = 22;
console.log(`Using test age: ${testAge}`);
console.log('─'.repeat(80));

try {
  // 1) Directly call core comparison logic (raw function)
  console.log('\n① Calling compareProductsRaw ...');
  const rawData = await compareProductsRaw(productIds, { userAge: testAge });
  if (rawData.error) {
    console.error('❌ compareProductsRaw error: ', rawData.error);
    process.exit(1);
  }

  console.log('✅ compareProductsRaw returned structured result:');
  console.log('summary:', rawData.summary);
  console.log(`products count: ${rawData.products.length}`);
  console.log('Example product:', rawData.products[0]);

  // Simple assertion
  if (!rawData.summary || !rawData.products || rawData.products.length < 2) {
    throw new Error('compareProductsRaw returned incomplete data structure');
  }

  // 2) Through LangChain tool wrapper (connect to compare_products tool)
  console.log('\n② Calling compareProductsTool.func ...');
  const toolJsonStr = await compareProductsTool.func({ productIds, userAge: testAge });
  const toolData = JSON.parse(toolJsonStr);
  if (toolData.error) {
    console.error('❌ compareProductsTool error: ', toolData.error);
    process.exit(1);
  }

  console.log('✅ compareProductsTool returned structured result:');
  console.log('summary:', toolData.summary);
  console.log(`products count: ${toolData.products.length}`);
  console.log('Example product:', toolData.products[0]);

  // 3) Output comparison summary
  console.log('\n─'.repeat(80));
  console.log('Comparison summary:');
  const s = toolData.summary;
  console.log(`  Cheapest: ${s.cheapest}`);
  console.log(`  Most comprehensive: ${s.mostComprehensive}`);
  console.log(`  Highest limit: ${s.highestLimit}`);
  console.log(`  Best for age: ${s.bestForAge ?? 'N/A'}`);
  console.log('  Rankings:');
  console.log('    Price ascending:', s.rankings?.priceAsc?.join(' -> ') || 'N/A');
  console.log('    Coverage descending:', s.rankings?.coverageDesc?.join(' -> ') || 'N/A');
  console.log('    Annual limit descending:', s.rankings?.annualLimitDesc?.join(' -> ') || 'N/A');

  console.log('\n🎉 Test passed: Comparison function works correctly');
} catch (err) {
  console.error('\n❌ Test failed:', err?.message || err);
  process.exit(1);
}

