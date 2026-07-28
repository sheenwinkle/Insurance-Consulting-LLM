import db, { initDatabase } from './database.js';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Clear and repopulate database
export async function seedDatabase(options = {}) {
  const { includeDemoAccounts = true } = options;
  console.log('Starting database seeding...');

  const dbPath = path.join(__dirname, '../../data/insurance.db');

  // Force delete old database file to ensure fresh start
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
    console.log('✅ Forced rebuild: Deleted old database file');
  }

  // Initialize database first (will create new if doesn't exist)
  await initDatabase();

  // Clear all related tables
  db.exec('DELETE FROM recommendations');
  db.exec('DELETE FROM recommendation_sessions');
  db.exec('DELETE FROM conversations');
  db.exec('DELETE FROM insurance_products');
  db.exec('DELETE FROM user_profiles');
  db.exec('DELETE FROM users');
  db.exec('DELETE FROM insurance_providers'); // Clear insurance providers table
  db.exec('DELETE FROM medical_staff');       // Clear medical staff table

  let demoProviderId = null;

  if (includeDemoAccounts) {
  // 1. Create test user
  const hashedPassword = await bcrypt.hash('123456', 10);
  const insertUser = db.prepare('INSERT INTO users (username, password, email) VALUES (?, ?, ?)');
  insertUser.run('demo', hashedPassword, 'demo@example.com');
  console.log('✅ Created test user: demo / 123456');

  // 2. Create test insurance provider
  const insertProvider = db.prepare('INSERT INTO insurance_providers (username, password, email, company_name) VALUES (?, ?, ?, ?)');
  insertProvider.run('demo provider', hashedPassword, 'provider@example.com', 'Demo Insurance Company');
  demoProviderId = db.prepare('SELECT id FROM insurance_providers WHERE username = ?').get('demo provider').id;
  console.log('✅ Created test insurance provider: demo provider / 123456 (ID: ' + demoProviderId + ')');
  } else {
    console.log('[INFO] Skipping demo accounts and fixed-password sample users');
  }

  // 3. Populate insurance products data
  const insuranceProducts = [
    {
      name: 'Demo Basic Hospital',
      provider: 'Demo Insurance Company',
      provider_id: demoProviderId,
      type: 'Hospital',
      base_premium: 89.50,
      min_age: 18,
      max_age: 100,
      coverage_hospital: 1,
      coverage_extras: 0,
      coverage_dental: 0,
      coverage_optical: 0,
      coverage_physio: 0,
      excess_amount: 750,
      annual_limit: null,
      student_discount: 0.10,
      family_discount: 0.05,
      description: 'Basic hospital cover, suitable for young people with limited budget',
      features: JSON.stringify(['Public hospital coverage', 'Emergency services', 'Mental health support'])
    },
    {
      name: 'Demo Silver Plus',
      provider: 'Demo Insurance Company',
      provider_id: demoProviderId,
      type: 'Hospital+Extras',
      base_premium: 145.20,
      min_age: 18,
      max_age: 100,
      coverage_hospital: 1,
      coverage_extras: 1,
      coverage_dental: 1,
      coverage_optical: 1,
      coverage_physio: 1,
      excess_amount: 500,
      annual_limit: 1000,
      student_discount: 0.08,
      family_discount: 0.12,
      description: 'Comprehensive coverage including hospital and extras services',
      features: JSON.stringify(['Private hospital choice', 'Dental check-ups', 'Optical rebate', 'Physiotherapy'])
    },
    {
      name: 'HCF Student Health Cover',
      provider: 'HCF',
      type: 'Student',
      base_premium: 58.00,
      min_age: 18,
      max_age: 35,
      coverage_hospital: 1,
      coverage_extras: 1,
      coverage_dental: 1,
      coverage_optical: 1,
      coverage_physio: 0,
      excess_amount: 500,
      annual_limit: 500,
      student_discount: 0.15,
      family_discount: 0,
      description: 'Budget-friendly insurance designed for international students',
      features: JSON.stringify(['Visa requirement compliant', 'Basic dental', 'Optical rebate', '24/7 medical consultation'])
    },
    {
      name: 'NIB Gold Hospital',
      provider: 'NIB',
      type: 'Hospital',
      base_premium: 165.80,
      min_age: 18,
      max_age: 100,
      coverage_hospital: 1,
      coverage_extras: 0,
      coverage_dental: 0,
      coverage_optical: 0,
      coverage_physio: 0,
      excess_amount: 250,
      annual_limit: null,
      student_discount: 0,
      family_discount: 0.15,
      description: 'Premium hospital cover covering most private hospital services',
      features: JSON.stringify(['Full private hospital coverage', 'No waiting period for surgery', 'Pregnancy and maternity support'])
    },
    {
      name: 'AHM Budget Extras',
      provider: 'AHM',
      type: 'Extras',
      base_premium: 35.50,
      min_age: 18,
      max_age: 100,
      coverage_hospital: 0,
      coverage_extras: 1,
      coverage_dental: 1,
      coverage_optical: 1,
      coverage_physio: 1,
      excess_amount: 0,
      annual_limit: 600,
      student_discount: 0.05,
      family_discount: 0.10,
      description: 'Extras only, suitable for people who already have Medicare',
      features: JSON.stringify(['Dental cleaning', 'Glasses rebate', 'Massage therapy', 'Acupuncture'])
    },
    {
      name: 'Teachers Health Gold Complete',
      provider: 'Teachers Health',
      type: 'Comprehensive',
      base_premium: 210.30,
      min_age: 18,
      max_age: 100,
      coverage_hospital: 1,
      coverage_extras: 1,
      coverage_dental: 1,
      coverage_optical: 1,
      coverage_physio: 1,
      excess_amount: 0,
      annual_limit: 2000,
      student_discount: 0,
      family_discount: 0.20,
      description: 'Most comprehensive coverage plan, suitable for families',
      features: JSON.stringify(['All private hospitals', 'Dental orthodontics', 'Premium optical', 'Unlimited physio', 'Psychology consultation'])
    },
    {
      name: 'Allianz Essential Single',
      provider: 'Allianz',
      type: 'Hospital',
      base_premium: 72.40,
      min_age: 18,
      max_age: 65,
      coverage_hospital: 1,
      coverage_extras: 0,
      coverage_dental: 0,
      coverage_optical: 0,
      coverage_physio: 0,
      excess_amount: 1000,
      annual_limit: null,
      student_discount: 0.12,
      family_discount: 0,
      description: 'Most economical hospital cover option',
      features: JSON.stringify(['Public hospital', 'Emergency coverage', 'Ambulance service'])
    },
    {
      name: 'GMHBA Young Adult Plan',
      provider: 'GMHBA',
      type: 'Hospital+Extras',
      base_premium: 98.60,
      min_age: 18,
      max_age: 30,
      coverage_hospital: 1,
      coverage_extras: 1,
      coverage_dental: 1,
      coverage_optical: 1,
      coverage_physio: 1,
      excess_amount: 500,
      annual_limit: 800,
      student_discount: 0.15,
      family_discount: 0,
      description: 'Designed specifically for young adults aged 18-30',
      features: JSON.stringify(['Gym rebate', 'Teeth whitening', 'Sports physio', 'Mental health app'])
    }
  ];

  const insertProduct = db.prepare(`
    INSERT INTO insurance_products (
      name, provider, provider_id, type, base_premium, min_age, max_age,
      coverage_hospital, coverage_extras, coverage_dental, coverage_optical, coverage_physio,
      excess_amount, annual_limit, student_discount, family_discount, description, features
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insuranceProducts.forEach(product => {
    insertProduct.run(
      product.name,
      product.provider,
      product.provider_id || null,
      product.type,
      product.base_premium,
      product.min_age,
      product.max_age,
      product.coverage_hospital,
      product.coverage_extras,
      product.coverage_dental,
      product.coverage_optical,
      product.coverage_physio,
      product.excess_amount,
      product.annual_limit,
      product.student_discount,
      product.family_discount,
      product.description,
      product.features
    );
  });

  console.log(`✅ Populated ${insuranceProducts.length} insurance products`);

  if (includeDemoAccounts) {
  // 4. Create test user profile
  const demoUserId = db.prepare('SELECT id FROM users WHERE username = ?').get('demo').id;
  db.prepare(`
    INSERT INTO user_profiles (
      user_id, user_type, age, occupation, monthly_budget, is_student, is_family,
      need_hospital, need_dental, need_optical, need_physio, need_extras,
      health_conditions, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    demoUserId,
    'international_student',
    22,
    'Student',
    150,
    1,
    0,
    1,
    1,
    1,
    0,
    0,
    'None',
    'Looking for comprehensive student insurance'
  );
  console.log('✅ Created test user profile');

  // 5. Create test recommendation data and session data
  const demoProducts = db.prepare('SELECT id FROM insurance_products WHERE provider_id = ?').all(demoProviderId);

  if (demoProducts.length > 0) {
    const product1Id = demoProducts[0].id;
    const product2Id = demoProducts[1] ? demoProducts[1].id : demoProducts[0].id; // Fallback if only one product

    // Recommendation session 1
    const sessionId1 = 'test-session-1';
    db.prepare('INSERT INTO recommendation_sessions (session_id, user_id, session_type, total_recommendations, session_score) VALUES (?, ?, ?, ?, ?)')
      .run(sessionId1, demoUserId, 'quick_recommend', 1, 0.85);
    db.prepare('INSERT INTO recommendations (session_id, user_id, product_id, reason, user_age, user_budget, priority, score, is_best_match) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(sessionId1, demoUserId, product1Id, 'Recommended based on your student status and budget', 22, 150, 1, 0.85, 1);
    db.prepare('INSERT INTO conversations (user_id, session_id, role, content) VALUES (?, ?, ?, ?)')
      .run(demoUserId, sessionId1, 'user', 'I am an international student, looking for a cheap insurance');
    db.prepare('INSERT INTO conversations (user_id, session_id, role, content) VALUES (?, ?, ?, ?)')
      .run(demoUserId, sessionId1, 'assistant', 'Based on your needs, I recommend Demo Basic Hospital');

    // Recommendation session 2
    const sessionId2 = 'test-session-2';
    db.prepare('INSERT INTO recommendation_sessions (session_id, user_id, session_type, total_recommendations, session_score) VALUES (?, ?, ?, ?, ?)')
      .run(sessionId2, demoUserId, 'quick_recommend', 1, 0.92);
    db.prepare('INSERT INTO recommendations (session_id, user_id, product_id, reason, user_age, user_budget, priority, score, is_best_match) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(sessionId2, demoUserId, product2Id, 'This product includes the dental and optical coverage you need', 22, 150, 1, 0.92, 1);
    db.prepare('INSERT INTO conversations (user_id, session_id, role, content) VALUES (?, ?, ?, ?)')
      .run(demoUserId, sessionId2, 'user', 'I need an insurance that includes dental and optical');
    db.prepare('INSERT INTO conversations (user_id, session_id, role, content) VALUES (?, ?, ?, ?)')
      .run(demoUserId, sessionId2, 'assistant', 'Based on your needs, I recommend Demo Silver Plus');

    console.log('✅ Created test recommendations and session data');

    // 6. Create more diverse mock data for demo provider
    console.log('⏳ Creating more demo data for demo provider...');
    const moreDataCount = 15;
    const userTypes = ['international_student', 'family', 'young_professional', 'visitor'];
    const productIds = demoProducts.map(p => p.id);

    for (let i = 0; i < moreDataCount; i++) {
      const mockUsername = `demo_user_${i}`;
      const mockEmail = `demo_user_${i}@example.com`;

      // Check if user already exists
      let mockUser = db.prepare('SELECT id FROM users WHERE username = ?').get(mockUsername);

      if (!mockUser) {
        // User doesn't exist, insert new user
        db.prepare('INSERT INTO users (username, password, email) VALUES (?, ?, ?)').run(mockUsername, hashedPassword, mockEmail);
        mockUser = db.prepare('SELECT id FROM users WHERE username = ?').get(mockUsername);
      }

      const mockUserId = db.prepare('SELECT id FROM users WHERE username = ?').get(mockUsername).id;
      console.log(`Processing user ${mockUsername} (ID: ${mockUserId})`);

      // Generate user data
      const age = 20 + Math.floor(Math.random() * 25); // Age 20-44
      const budget = 100 + Math.floor(Math.random() * 20) * 10; // Budget 100-300
      const userType = userTypes[i % userTypes.length];
      const needDental = Math.random() > 0.4; // 60% chance
      const needOptical = Math.random() > 0.6; // 40% chance
      const needPhysio = Math.random() > 0.5; // 50% chance

      // Check if user_profile already exists
      const existingProfile = db.prepare('SELECT user_id FROM user_profiles WHERE user_id = ?').get(mockUserId);

      if (!existingProfile) {
        // Create new user_profile
        db.prepare(`
                INSERT INTO user_profiles (
                  user_id, user_type, age, occupation, monthly_budget, is_student, is_family,
                  need_hospital, need_dental, need_optical, need_physio, need_extras
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              `).run(
          mockUserId,          userType,
          age,
          userType === 'international_student' ? 'Student' : 'Professional',
          budget,
          userType === 'international_student' ? 1 : 0,
          userType === 'family' ? 1 : 0,
          1,
          needDental ? 1 : 0,
          needOptical ? 1 : 0,
          needPhysio ? 1 : 0,
          (needDental || needOptical || needPhysio) ? 1 : 0
        );
        console.log(`  ✅ Created profile for user ${mockUsername}`);
      } else {
        console.log(`  ⏭️  User ${mockUsername} already has profile, skipping creation`);
      }

      // Create recommendation and session data
      const recommendedProductId = productIds[i % productIds.length];
      const newSessionId = `more-test-data-session-${i}`;

      // Check if session already exists
      const existingSession = db.prepare('SELECT session_id FROM recommendation_sessions WHERE session_id = ?').get(newSessionId);

      if (!existingSession) {
        db.prepare('INSERT INTO recommendation_sessions (session_id, user_id, session_type, total_recommendations, session_score) VALUES (?, ?, ?, ?, ?)')
          .run(newSessionId, mockUserId, 'quick_recommend', 1, Math.random() * 0.2 + 0.75); // Score 0.75-0.95

        db.prepare('INSERT INTO recommendations (session_id, user_id, product_id, reason, user_age, user_budget, priority, score, is_best_match) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .run(newSessionId, mockUserId, recommendedProductId, 'Recommendation generated based on your comprehensive needs.', age, budget, 1, Math.random() * 0.2 + 0.75, Math.random() > 0.5 ? 1 : 0);
        db.prepare('INSERT INTO conversations (user_id, session_id, role, content) VALUES (?, ?, ?, ?)')
          .run(mockUserId, newSessionId, 'user', `I am a ${userType}, budget around $${budget}, need an insurance.`);
        console.log('  ✅ Created recommendation and session data');
      } else {
        console.log(`  ⏭️  Session ${newSessionId} already exists, skipping`);
      }
    }
    console.log(`✅ Created ${moreDataCount} additional demo data entries for demo provider`);
  }
  }

  // Populate medical costs data (Common Australian medical conditions)
  const medicalCosts = [
    {
      condition_name: 'Appendectomy',
      condition_category: 'Surgery',
      treatment_type: 'Emergency Surgery',
      public_hospital_cost: 0, // Public hospital is free
      private_hospital_cost: 8500,
      average_length_of_stay: 2,
      medicare_rebate: 1200,
      out_of_pocket_without_insurance: 7300,
      out_of_pocket_with_insurance: 500,
      description: 'Surgical treatment for acute appendicitis, including hospitalization and surgery costs',
      notes: 'Public hospital is free through Medicare but may require waiting. Private hospital can treat immediately but costs more.'
    },
    {
      condition_name: 'Normal Childbirth',
      condition_category: 'Maternity',
      treatment_type: 'Natural Birth',
      public_hospital_cost: 0,
      private_hospital_cost: 12000,
      average_length_of_stay: 3,
      medicare_rebate: 2500,
      out_of_pocket_without_insurance: 9500,
      out_of_pocket_with_insurance: 1000,
      description: 'Natural delivery including prenatal care, delivery and postnatal care',
      notes: 'Private hospital allows choice of doctor and single room, public hospital may not allow doctor choice.'
    },
    {
      condition_name: 'Caesarean Section',
      condition_category: 'Maternity',
      treatment_type: 'Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 18000,
      average_length_of_stay: 4,
      medicare_rebate: 3000,
      out_of_pocket_without_insurance: 15000,
      out_of_pocket_with_insurance: 1500,
      description: 'Caesarean section surgery including surgery fees, anesthesia and hospitalization',
      notes: 'Private hospital provides better recovery conditions and single room.'
    },
    {
      condition_name: 'Hip Replacement',
      condition_category: 'Orthopedics',
      treatment_type: 'Major Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 25000,
      average_length_of_stay: 5,
      medicare_rebate: 4000,
      out_of_pocket_without_insurance: 21000,
      out_of_pocket_with_insurance: 2000,
      description: 'Total hip replacement surgery including prosthesis, surgery and rehabilitation',
      notes: 'Public hospital waiting time may be 6-12 months, private hospital can arrange quickly.'
    },
    {
      condition_name: 'Knee Arthroscopy',
      condition_category: 'Orthopedics',
      treatment_type: 'Day Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 6500,
      average_length_of_stay: 1,
      medicare_rebate: 800,
      out_of_pocket_without_insurance: 5700,
      out_of_pocket_with_insurance: 500,
      description: 'Minimally invasive knee surgery, usually day surgery',
      notes: 'Commonly used to diagnose and treat knee problems such as meniscus tears.'
    },
    {
      condition_name: 'Cataract Surgery',
      condition_category: 'Ophthalmology',
      treatment_type: 'Day Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 4500,
      average_length_of_stay: 0,
      medicare_rebate: 600,
      out_of_pocket_without_insurance: 3900,
      out_of_pocket_with_insurance: 300,
      description: 'Cataract removal and artificial lens implantation surgery',
      notes: 'Day surgery, usually one eye. Medicare covers basic costs.'
    },
    {
      condition_name: 'Tonsillectomy',
      condition_category: 'ENT',
      treatment_type: 'Day Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 5500,
      average_length_of_stay: 1,
      medicare_rebate: 700,
      out_of_pocket_without_insurance: 4800,
      out_of_pocket_with_insurance: 400,
      description: 'Tonsillectomy surgery, common in children and adolescents',
      notes: 'May require one night observation post-surgery, private hospital allows doctor choice.'
    },
    {
      condition_name: 'Hernia Repair',
      condition_category: 'Surgery',
      treatment_type: 'Day Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 7200,
      average_length_of_stay: 1,
      medicare_rebate: 900,
      out_of_pocket_without_insurance: 6300,
      out_of_pocket_with_insurance: 600,
      description: 'Inguinal or umbilical hernia repair surgery',
      notes: 'Usually day surgery or overnight observation, recovery period 2-4 weeks.'
    },
    {
      condition_name: 'Gallbladder Removal',
      condition_category: 'Surgery',
      treatment_type: 'Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 9800,
      average_length_of_stay: 2,
      medicare_rebate: 1300,
      out_of_pocket_without_insurance: 8500,
      out_of_pocket_with_insurance: 700,
      description: 'Laparoscopic cholecystectomy surgery',
      notes: 'Minimally invasive surgery, faster recovery. Common in gallstone patients.'
    },
    {
      condition_name: 'Dental Extraction',
      condition_category: 'Dental',
      treatment_type: 'Dental Procedure',
      public_hospital_cost: 180,
      private_hospital_cost: 350,
      average_length_of_stay: 0,
      medicare_rebate: 0,
      out_of_pocket_without_insurance: 350,
      out_of_pocket_with_insurance: 50,
      description: 'Wisdom tooth or regular tooth extraction',
      notes: 'Medicare does not cover dental, requires Extras insurance. Public dental clinics have lower prices.'
    },
    {
      condition_name: 'Root Canal Treatment',
      condition_category: 'Dental',
      treatment_type: 'Dental Procedure',
      public_hospital_cost: 800,
      private_hospital_cost: 1500,
      average_length_of_stay: 0,
      medicare_rebate: 0,
      out_of_pocket_without_insurance: 1500,
      out_of_pocket_with_insurance: 300,
      description: 'Root canal treatment to save infected tooth',
      notes: 'May require 2-3 visits to complete. Extras insurance can cover part of the cost.'
    },
    {
      condition_name: 'Physiotherapy Session',
      condition_category: 'Physiotherapy',
      treatment_type: 'Therapy',
      public_hospital_cost: 0,
      private_hospital_cost: 95,
      average_length_of_stay: 0,
      medicare_rebate: 30,
      out_of_pocket_without_insurance: 65,
      out_of_pocket_with_insurance: 15,
      description: 'Single physiotherapy consultation (30-45 minutes)',
      notes: 'Medicare provides partial rebate, Extras insurance can cover more. Usually requires multiple sessions.'
    },
    {
      condition_name: 'Eye Test & Glasses',
      condition_category: 'Optical',
      treatment_type: 'Optical Service',
      public_hospital_cost: 0,
      private_hospital_cost: 450,
      average_length_of_stay: 0,
      medicare_rebate: 60,
      out_of_pocket_without_insurance: 390,
      out_of_pocket_with_insurance: 100,
      description: 'Eye examination and prescription glasses (single vision lenses)',
      notes: 'Extras insurance typically has annual limit of $200-400. Medicare provides basic examination rebate.'
    },
    {
      condition_name: 'MRI Scan',
      condition_category: 'Diagnostic',
      treatment_type: 'Imaging',
      public_hospital_cost: 0,
      private_hospital_cost: 600,
      average_length_of_stay: 0,
      medicare_rebate: 350,
      out_of_pocket_without_insurance: 250,
      out_of_pocket_with_insurance: 50,
      description: 'MRI scan, requires doctor referral',
      notes: 'Medicare covers part of cost, requires specialist referral. Private clinics have faster appointments.'
    },
    {
      condition_name: 'Emergency Department Visit',
      condition_category: 'Emergency',
      treatment_type: 'Emergency Care',
      public_hospital_cost: 0,
      private_hospital_cost: 850,
      average_length_of_stay: 0,
      medicare_rebate: 150,
      out_of_pocket_without_insurance: 700,
      out_of_pocket_with_insurance: 100,
      description: 'Emergency department visit and basic treatment',
      notes: 'Public hospital emergency is free but has long waiting times. Private hospital is fast but expensive.'
    },
    // Cardiology
    {
      condition_name: 'Coronary Angioplasty',
      condition_category: 'Cardiology',
      treatment_type: 'Major Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 32000,
      average_length_of_stay: 3,
      medicare_rebate: 5000,
      out_of_pocket_without_insurance: 27000,
      out_of_pocket_with_insurance: 2500,
      description: 'Heart vessel dilation surgery, usually includes stent implantation',
      notes: 'Public hospital is free and fast in emergencies. Private hospital allows doctor choice and better recovery conditions.'
    },
    {
      condition_name: 'Pacemaker Implantation',
      condition_category: 'Cardiology',
      treatment_type: 'Major Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 28000,
      average_length_of_stay: 3,
      medicare_rebate: 4500,
      out_of_pocket_without_insurance: 23500,
      out_of_pocket_with_insurance: 2200,
      description: 'Pacemaker implantation surgery for treating arrhythmia',
      notes: 'Includes device cost of approximately $15,000. Public hospital may wait weeks to months.'
    },
    {
      condition_name: 'Cardiac Stress Test',
      condition_category: 'Cardiology',
      treatment_type: 'Diagnostic',
      public_hospital_cost: 0,
      private_hospital_cost: 450,
      average_length_of_stay: 0,
      medicare_rebate: 180,
      out_of_pocket_without_insurance: 270,
      out_of_pocket_with_insurance: 80,
      description: 'Exercise or drug-induced cardiac function test',
      notes: 'Requires specialist referral. Private clinics have faster appointments.'
    },
    // Oncology
    {
      condition_name: 'Chemotherapy Session',
      condition_category: 'Oncology',
      treatment_type: 'Cancer Treatment',
      public_hospital_cost: 0,
      private_hospital_cost: 3500,
      average_length_of_stay: 0,
      medicare_rebate: 2000,
      out_of_pocket_without_insurance: 1500,
      out_of_pocket_with_insurance: 500,
      description: 'Single chemotherapy session, usually requires multiple treatments',
      notes: 'Medicare covers most chemotherapy drugs. Full course may require 6-12 sessions.'
    },
    {
      condition_name: 'Radiation Therapy Course',
      condition_category: 'Oncology',
      treatment_type: 'Cancer Treatment',
      public_hospital_cost: 0,
      private_hospital_cost: 15000,
      average_length_of_stay: 0,
      medicare_rebate: 8000,
      out_of_pocket_without_insurance: 7000,
      out_of_pocket_with_insurance: 1500,
      description: 'Complete radiation therapy course (usually 20-30 sessions)',
      notes: 'Medicare has special cancer treatment program. Public hospital is completely free.'
    },
    {
      condition_name: 'Breast Cancer Surgery',
      condition_category: 'Oncology',
      treatment_type: 'Major Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 22000,
      average_length_of_stay: 4,
      medicare_rebate: 3500,
      out_of_pocket_without_insurance: 18500,
      out_of_pocket_with_insurance: 2000,
      description: 'Breast tumor removal or mastectomy surgery',
      notes: 'May include breast reconstruction. Public hospital provides complete treatment but has longer waiting times.'
    },
    // Gastroenterology
    {
      condition_name: 'Colonoscopy',
      condition_category: 'Gastroenterology',
      treatment_type: 'Diagnostic Procedure',
      public_hospital_cost: 0,
      private_hospital_cost: 2800,
      average_length_of_stay: 0,
      medicare_rebate: 400,
      out_of_pocket_without_insurance: 2400,
      out_of_pocket_with_insurance: 400,
      description: 'Colonoscopy for screening and diagnosing intestinal diseases',
      notes: 'Medicare provides free screening every 5 years for people over 50. Private clinics complete same day.'
    },
    {
      condition_name: 'Endoscopy',
      condition_category: 'Gastroenterology',
      treatment_type: 'Diagnostic Procedure',
      public_hospital_cost: 0,
      private_hospital_cost: 2200,
      average_length_of_stay: 0,
      medicare_rebate: 350,
      out_of_pocket_without_insurance: 1850,
      out_of_pocket_with_insurance: 350,
      description: 'Upper gastrointestinal endoscopy',
      notes: 'Day procedure, requires anesthesia. Usually can go home 2-3 hours later.'
    },
    {
      condition_name: 'Hemorrhoid Surgery',
      condition_category: 'Surgery',
      treatment_type: 'Day Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 4800,
      average_length_of_stay: 1,
      medicare_rebate: 650,
      out_of_pocket_without_insurance: 4150,
      out_of_pocket_with_insurance: 500,
      description: 'Hemorrhoid removal or ligation surgery',
      notes: 'May require 1-2 weeks recovery. Day surgery or overnight observation.'
    },
    // Gynecology
    {
      condition_name: 'Hysterectomy',
      condition_category: 'Gynecology',
      treatment_type: 'Major Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 16500,
      average_length_of_stay: 3,
      medicare_rebate: 2500,
      out_of_pocket_without_insurance: 14000,
      out_of_pocket_with_insurance: 1800,
      description: 'Hysterectomy surgery, may include oophorectomy',
      notes: 'Laparoscopic surgery has faster recovery. Requires 4-6 weeks recovery period.'
    },
    {
      condition_name: 'IVF Cycle',
      condition_category: 'Fertility',
      treatment_type: 'Fertility Treatment',
      public_hospital_cost: 0,
      private_hospital_cost: 12000,
      average_length_of_stay: 0,
      medicare_rebate: 4000,
      out_of_pocket_without_insurance: 8000,
      out_of_pocket_with_insurance: 3000,
      description: 'Complete IVF cycle including medications and procedures',
      notes: 'Medicare provides partial rebate. May require multiple cycles. Each cycle is 2-3 months.'
    },
    {
      condition_name: 'Prenatal Care Package',
      condition_category: 'Maternity',
      treatment_type: 'Maternity Care',
      public_hospital_cost: 0,
      private_hospital_cost: 4500,
      average_length_of_stay: 0,
      medicare_rebate: 1500,
      out_of_pocket_without_insurance: 3000,
      out_of_pocket_with_insurance: 800,
      description: 'Complete prenatal care including ultrasound and blood tests',
      notes: 'Private obstetrician provides full pregnancy management. Public hospital is free but doctors rotate.'
    },
    // Neurology
    {
      condition_name: 'Brain MRI with Contrast',
      condition_category: 'Neurology',
      treatment_type: 'Imaging',
      public_hospital_cost: 0,
      private_hospital_cost: 850,
      average_length_of_stay: 0,
      medicare_rebate: 450,
      out_of_pocket_without_insurance: 400,
      out_of_pocket_with_insurance: 100,
      description: 'Brain MRI scan with contrast agent',
      notes: 'Requires specialist referral. Private imaging centers can complete same day or next day.'
    },
    {
      condition_name: 'Spinal Surgery',
      condition_category: 'Neurosurgery',
      treatment_type: 'Major Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 35000,
      average_length_of_stay: 5,
      medicare_rebate: 5500,
      out_of_pocket_without_insurance: 29500,
      out_of_pocket_with_insurance: 3000,
      description: 'Disc removal or spinal fusion surgery',
      notes: 'Public hospital waiting time 6-12 months. Recovery period 3-6 months.'
    },
    // Dermatology
    {
      condition_name: 'Skin Cancer Removal',
      condition_category: 'Dermatology',
      treatment_type: 'Day Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 1800,
      average_length_of_stay: 0,
      medicare_rebate: 400,
      out_of_pocket_without_insurance: 1400,
      out_of_pocket_with_insurance: 300,
      description: 'Skin cancer lesion removal and tissue biopsy',
      notes: 'Strong UV radiation in Australia makes skin cancer common. Medicare covers most costs.'
    },
    {
      condition_name: 'Mole Removal',
      condition_category: 'Dermatology',
      treatment_type: 'Minor Procedure',
      public_hospital_cost: 0,
      private_hospital_cost: 450,
      average_length_of_stay: 0,
      medicare_rebate: 120,
      out_of_pocket_without_insurance: 330,
      out_of_pocket_with_insurance: 80,
      description: 'Suspicious mole removal and biopsy',
      notes: 'Minor procedure in clinic, local anesthesia. Takes 10-15 minutes.'
    },
    // Mental Health
    {
      condition_name: 'Psychiatrist Consultation',
      condition_category: 'Mental Health',
      treatment_type: 'Consultation',
      public_hospital_cost: 0,
      private_hospital_cost: 350,
      average_length_of_stay: 0,
      medicare_rebate: 150,
      out_of_pocket_without_insurance: 200,
      out_of_pocket_with_insurance: 80,
      description: 'Psychiatrist initial or follow-up consultation (50 minutes)',
      notes: 'Medicare Mental Health Plan provides 10 rebates per year. Private insurance can cover part.'
    },
    {
      condition_name: 'Psychology Session',
      condition_category: 'Mental Health',
      treatment_type: 'Therapy',
      public_hospital_cost: 0,
      private_hospital_cost: 180,
      average_length_of_stay: 0,
      medicare_rebate: 93,
      out_of_pocket_without_insurance: 87,
      out_of_pocket_with_insurance: 40,
      description: 'Clinical psychologist consultation (50 minutes)',
      notes: 'Medicare Mental Health Plan maximum 10 sessions per year. Requires GP referral.'
    },
    {
      condition_name: 'Inpatient Mental Health Treatment',
      condition_category: 'Mental Health',
      treatment_type: 'Hospitalization',
      public_hospital_cost: 0,
      private_hospital_cost: 1200,
      average_length_of_stay: 7,
      medicare_rebate: 500,
      out_of_pocket_without_insurance: 700,
      out_of_pocket_with_insurance: 200,
      description: 'Daily inpatient mental health treatment cost',
      notes: 'Includes doctor consultation, medications and therapy. Public hospital is free but may require waiting.'
    },
    // Pediatrics
    {
      condition_name: 'Pediatric Vaccination Package',
      condition_category: 'Pediatrics',
      treatment_type: 'Preventive Care',
      public_hospital_cost: 0,
      private_hospital_cost: 180,
      average_length_of_stay: 0,
      medicare_rebate: 180,
      out_of_pocket_without_insurance: 0,
      out_of_pocket_with_insurance: 0,
      description: 'Routine childhood vaccinations',
      notes: 'Medicare fully covers all routine childhood vaccines. GP clinics provide free vaccination.'
    },
    {
      condition_name: 'Tonsils and Adenoids Removal',
      condition_category: 'Pediatrics',
      treatment_type: 'Day Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 6800,
      average_length_of_stay: 1,
      medicare_rebate: 900,
      out_of_pocket_without_insurance: 5900,
      out_of_pocket_with_insurance: 600,
      description: 'Tonsillectomy and adenoidectomy surgery for children',
      notes: 'Common in children aged 3-7. May require one night observation post-surgery.'
    },
    {
      condition_name: 'Pediatric Emergency Visit',
      condition_category: 'Pediatrics',
      treatment_type: 'Emergency Care',
      public_hospital_cost: 0,
      private_hospital_cost: 950,
      average_length_of_stay: 0,
      medicare_rebate: 180,
      out_of_pocket_without_insurance: 770,
      out_of_pocket_with_insurance: 150,
      description: 'Pediatric emergency visit and treatment',
      notes: 'Public children hospitals have dedicated pediatric emergency. Private hospitals have shorter waiting times.'
    },
    // Urology
    {
      condition_name: 'Kidney Stone Removal',
      condition_category: 'Urology',
      treatment_type: 'Day Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 9500,
      average_length_of_stay: 1,
      medicare_rebate: 1200,
      out_of_pocket_without_insurance: 8300,
      out_of_pocket_with_insurance: 800,
      description: 'Lithotripsy or endoscopic stone removal surgery',
      notes: 'Technique choice depends on stone size and location. Usually day surgery or overnight.'
    },
    {
      condition_name: 'Prostate Surgery',
      condition_category: 'Urology',
      treatment_type: 'Major Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 18500,
      average_length_of_stay: 3,
      medicare_rebate: 2800,
      out_of_pocket_without_insurance: 15700,
      out_of_pocket_with_insurance: 1800,
      description: 'Prostate hyperplasia or cancer removal surgery',
      notes: 'May affect urinary function. Requires weeks of recovery. Common in men over 50.'
    },
    // More Dental and Ophthalmology
    {
      condition_name: 'Dental Crown',
      condition_category: 'Dental',
      treatment_type: 'Dental Procedure',
      public_hospital_cost: 0,
      private_hospital_cost: 1800,
      average_length_of_stay: 0,
      medicare_rebate: 0,
      out_of_pocket_without_insurance: 1800,
      out_of_pocket_with_insurance: 400,
      description: 'Single tooth crown (ceramic or metal)',
      notes: 'Medicare does not cover. Extras insurance typically has annual limit of $1000-1500.'
    },
    {
      condition_name: 'Dental Implant',
      condition_category: 'Dental',
      treatment_type: 'Dental Procedure',
      public_hospital_cost: 0,
      private_hospital_cost: 4500,
      average_length_of_stay: 0,
      medicare_rebate: 0,
      out_of_pocket_without_insurance: 4500,
      out_of_pocket_with_insurance: 1500,
      description: 'Single tooth implant (includes implant and crown)',
      notes: 'Requires 3-6 months to complete. Medicare does not cover. Some insurance has partial rebate.'
    },
    {
      condition_name: 'Orthodontics',
      condition_category: 'Dental',
      treatment_type: 'Dental Procedure',
      public_hospital_cost: 0,
      private_hospital_cost: 8000,
      average_length_of_stay: 0,
      medicare_rebate: 0,
      out_of_pocket_without_insurance: 8000,
      out_of_pocket_with_insurance: 2000,
      description: 'Complete orthodontic treatment course (18-24 months)',
      notes: 'Medicare does not cover. Extras insurance has higher limits for people under 18.'
    },
    {
      condition_name: 'LASIK Eye Surgery',
      condition_category: 'Ophthalmology',
      treatment_type: 'Elective Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 5500,
      average_length_of_stay: 0,
      medicare_rebate: 0,
      out_of_pocket_without_insurance: 5500,
      out_of_pocket_with_insurance: 5500,
      description: 'Bilateral LASIK or PRK vision correction surgery',
      notes: 'Medicare and most insurance do not cover elective surgery. Some insurance has small subsidy.'
    },
    {
      condition_name: 'Glaucoma Surgery',
      condition_category: 'Ophthalmology',
      treatment_type: 'Day Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 5200,
      average_length_of_stay: 0,
      medicare_rebate: 700,
      out_of_pocket_without_insurance: 4500,
      out_of_pocket_with_insurance: 600,
      description: 'Glaucoma pressure reduction surgery',
      notes: 'Used to lower eye pressure. Usually day surgery. Medicare provides rebate.'
    },
    // Other common procedures
    {
      condition_name: 'Varicose Vein Treatment',
      condition_category: 'Vascular Surgery',
      treatment_type: 'Day Surgery',
      public_hospital_cost: 0,
      private_hospital_cost: 7500,
      average_length_of_stay: 0,
      medicare_rebate: 900,
      out_of_pocket_without_insurance: 6600,
      out_of_pocket_with_insurance: 700,
      description: 'Laser or radiofrequency varicose vein ablation treatment',
      notes: 'Day surgery. Fast recovery. Medicare provides rebate for severe cases.'
    },
    {
      condition_name: 'Sleep Apnea Study',
      condition_category: 'Sleep Medicine',
      treatment_type: 'Diagnostic',
      public_hospital_cost: 0,
      private_hospital_cost: 850,
      average_length_of_stay: 1,
      medicare_rebate: 400,
      out_of_pocket_without_insurance: 450,
      out_of_pocket_with_insurance: 150,
      description: 'Overnight sleep monitoring study',
      notes: 'Requires GP or specialist referral. Medicare provides rebate.'
    },
    {
      condition_name: 'GP Consultation',
      condition_category: 'Primary Care',
      treatment_type: 'Consultation',
      public_hospital_cost: 0,
      private_hospital_cost: 85,
      average_length_of_stay: 0,
      medicare_rebate: 40,
      out_of_pocket_without_insurance: 45,
      out_of_pocket_with_insurance: 20,
      description: 'General practitioner standard consultation (15 minutes)',
      notes: 'Some GPs offer bulk billing (Medicare full rebate, no out-of-pocket).'
    },
    {
      condition_name: 'Specialist Consultation',
      condition_category: 'Specialist Care',
      treatment_type: 'Consultation',
      public_hospital_cost: 0,
      private_hospital_cost: 280,
      average_length_of_stay: 0,
      medicare_rebate: 145,
      out_of_pocket_without_insurance: 135,
      out_of_pocket_with_insurance: 60,
      description: 'Specialist initial or follow-up consultation',
      notes: 'Requires GP referral. Medicare provides partial rebate. Waiting time varies from 1-8 weeks.'
    }
  ];

  medicalCosts.forEach(cost => {
    db.prepare(`
      INSERT INTO medical_costs (
        condition_name, condition_category, treatment_type,
        public_hospital_cost, private_hospital_cost, average_length_of_stay,
        medicare_rebate, out_of_pocket_without_insurance, out_of_pocket_with_insurance,
        description, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      cost.condition_name,
      cost.condition_category,
      cost.treatment_type,
      cost.public_hospital_cost,
      cost.private_hospital_cost,
      cost.average_length_of_stay,
      cost.medicare_rebate,
      cost.out_of_pocket_without_insurance,
      cost.out_of_pocket_with_insurance,
      cost.description,
      cost.notes
    );
  });

  console.log(`✅ Populated ${medicalCosts.length} medical cost records`);

  // Save database
  db.save();

  console.log('✅ Database seeding completed!');
}

// Only auto-run when executed directly via `node src/db/seed.js`
try {
  const isDirect = pathToFileURL(process.argv[1]).href === import.meta.url;
  if (isDirect) {
    seedDatabase().catch(console.error);
  }
} catch {
  // ignore
}
