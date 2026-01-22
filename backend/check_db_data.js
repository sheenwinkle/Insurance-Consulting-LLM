import { initDatabase } from './src/db/database.js';
import db from './src/db/database.js';

async function checkDatabaseData() {
  console.log('Initializing database...');
  await initDatabase();

  console.log('\n========== Database Data Check ==========\n');

  // Check users
  const users = db.prepare('SELECT COUNT(*) as count FROM users').get();
  console.log(`Users: ${users.count}`);

  // Check insurance_providers
  const providers = db.prepare('SELECT COUNT(*) as count FROM insurance_providers').get();
  console.log(`Insurance Providers: ${providers.count}`);

  // Check insurance_products
  const products = db.prepare('SELECT COUNT(*) as count FROM insurance_products').get();
  console.log(`Insurance Products: ${products.count}`);

  // Check user_profiles
  const profiles = db.prepare('SELECT COUNT(*) as count FROM user_profiles').get();
  console.log(`User Profiles: ${profiles.count}`);

  // Check recommendations
  const recommendations = db.prepare('SELECT COUNT(*) as count FROM recommendations').get();
  console.log(`Recommendations: ${recommendations.count}`);

  // Check recommendation_sessions
  const sessions = db.prepare('SELECT COUNT(*) as count FROM recommendation_sessions').get();
  console.log(`Recommendation Sessions: ${sessions.count}`);

  // Check conversations
  const conversations = db.prepare('SELECT COUNT(*) as count FROM conversations').get();
  console.log(`Conversations: ${conversations.count}`);

  // Check medical_costs
  const medicalCosts = db.prepare('SELECT COUNT(*) as count FROM medical_costs').get();
  console.log(`Medical Costs: ${medicalCosts.count}`);

  console.log('\n========================================\n');

  // Show sample users
  if (users.count > 0) {
    console.log('Sample Users:');
    const sampleUsers = db.prepare('SELECT username, email FROM users LIMIT 5').all();
    sampleUsers.forEach(user => {
      console.log(`  - ${user.username} (${user.email})`);
    });
  }

  // Show sample products
  if (products.count > 0) {
    console.log('\nSample Products:');
    const sampleProducts = db.prepare('SELECT name, provider, base_premium FROM insurance_products LIMIT 5').all();
    sampleProducts.forEach(product => {
      console.log(`  - ${product.name} by ${product.provider} ($${product.base_premium})`);
    });
  }

  console.log('\n========================================\n');
}

checkDatabaseData().catch(console.error);
