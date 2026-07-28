import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import authRoutes from './routes/auth.js';
import providerAuthRoutes from './routes/providerAuth.js';
import providerProductsRoutes from './routes/providerProducts.js';
import chatRoutes from './routes/chat.js';
import costChatRoutes from './routes/costChat.js';
import insuranceRoutes from './routes/insurance.js';
import summaryRoutes from './routes/summary.js';
import compareChatRoutes from './routes/compareChat.js';
import profileRoutes from './routes/profile.js';
import medicalCostsRoutes from './routes/medicalCosts.js';
import costCalculatorRoutes from './routes/costCalculator.js';
import medicalAuthRoutes from './routes/medicalAuth.js';
import medicalApiRoutes from './routes/medicalApi.js';
import providerAnalyticsRoutes from './routes/providerAnalytics.js';
import { errorHandler } from './middleware/errorHandler.js';
import { initDatabase } from './db/database.js';
import db from './db/database.js';
import { seedDatabase } from './db/seed.js';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDistPath = path.join(__dirname, '..', 'frontend', 'dist');

const app = express();
const shouldCreateDemoAccounts =
  config.nodeEnv !== 'production' || process.env.SEED_DEMO_ACCOUNTS === 'true';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (for CSV template downloads)
app.use('/public', express.static(path.join(__dirname, '..', 'public')));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Insurance Agent API is running' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/provider-auth', providerAuthRoutes);  // Insurance provider authentication
app.use('/api/provider', providerProductsRoutes);   // Insurance provider product management
app.use('/api/chat', chatRoutes);                   // Insurance recommendation chat
app.use('/api/cost-chat', costChatRoutes);          // Cost calculation chat (independent)
app.use('/api/insurance', insuranceRoutes);
app.use('/api/summary', summaryRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/compare-chat', compareChatRoutes);
app.use('/api/medical', medicalCostsRoutes);
app.use('/api/cost-calculator', costCalculatorRoutes);
app.use('/api/medical-auth', medicalAuthRoutes); // Medical staff authentication
app.use('/api/medical', medicalApiRoutes); // Medical staff features
app.use('/api/provider-analytics', providerAnalyticsRoutes); // Insurance provider analytics

if (config.nodeEnv === 'production') {
  if (fs.existsSync(frontendDistPath)) {
    app.use(express.static(frontendDistPath));

    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path === '/health') {
        return next();
      }

      return res.sendFile(path.join(frontendDistPath, 'index.html'));
    });
  } else {
    console.warn(`[WARN] Frontend build directory not found: ${frontendDistPath}`);
  }
}

// Error handling middleware
app.use(errorHandler);

// Check and create default test user
async function ensureDefaultUser() {
  // Check if 'demo' user exists
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get('demo');

  if (!user) {
    console.log('[WARN] No user data found, creating default test user...');
    const hashedPassword = await bcrypt.hash('123456', 10);
    db.prepare('INSERT INTO users (username, password, email) VALUES (?, ?, ?)')
      .run('demo', hashedPassword, 'demo@example.com');
    console.log('[OK] Created test user: demo / 123456');
  }
}

// Check and create default test insurance provider
async function ensureDefaultProvider() {
  // Check if 'demo provider' user exists
  const provider = db.prepare('SELECT * FROM insurance_providers WHERE username = ?').get('demo provider');

  if (!provider) {
    console.log('[WARN] No insurance provider data found, creating default test account...');
    const hashedPassword = await bcrypt.hash('123456', 10);
    db.prepare('INSERT INTO insurance_providers (username, password, email, company_name) VALUES (?, ?, ?, ?)')
      .run('demo provider', hashedPassword, 'provider@example.com', 'Demo Insurance Company');
    console.log('[OK] Created test insurance provider: demo provider / 123456');
  }
}

// Check and create default test medical staff
async function ensureDefaultMedicalStaff() {
  // Check if 'demo medical' user exists
  const medicalStaff = db.prepare('SELECT * FROM medical_staff WHERE username = ?').get('demo medical');

  if (!medicalStaff) {
    console.log('[WARN] No medical staff data found, creating default test account...');
    const hashedPassword = await bcrypt.hash('123456', 10);
    db.prepare('INSERT INTO medical_staff (username, password_hash, organization, email) VALUES (?, ?, ?, ?)')
      .run('demo medical', hashedPassword, 'Demo Hospital', 'medical@example.com');
    console.log('[OK] Created test medical staff: demo medical / 123456');
  }
}

// Check if database needs seeding
async function checkAndSeedDatabase() {
  // Check if we have insurance products
  const productsCount = db.prepare('SELECT COUNT(*) as count FROM insurance_products').get();

  if (productsCount.count === 0) {
    console.log('[INFO] No insurance products found, running seed...');
    await seedDatabase({ includeDemoAccounts: shouldCreateDemoAccounts });
    console.log('[OK] Database seeding completed');
  } else {
    console.log(`[OK] Database already has ${productsCount.count} insurance products, skipping seed`);
  }
}

// Async startup function
async function startServer() {
  try {
    // Initialize database
    await initDatabase();
    console.log('[OK] Database initialization completed');

    // Check and seed database if needed
    await checkAndSeedDatabase();

    if (shouldCreateDemoAccounts) {
      // Ensure local demo accounts exist for development and classroom demos.
      await ensureDefaultUser();
      await ensureDefaultProvider();
      await ensureDefaultMedicalStaff();
    } else {
      console.log('[INFO] Production mode: skipping default demo accounts');
    }

    // Start server
    app.listen(config.port, () => {
      console.log(`
=====================================================
  Australian Health Insurance AI Recommendation
             Backend Service Started
-----------------------------------------------------
  Port: ${config.port}
  Health Check: http://localhost:${config.port}/health
  AI Model: ${config.gemini.model}
=====================================================
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Start server
startServer();

export default app;
