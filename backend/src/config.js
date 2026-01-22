// Configuration file
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export const config = {
  // Server configuration
  port: process.env.PORT || 3000,

  // Gemini configuration
  gemini: {
    // ⚠️ Important: Please configure your Gemini API Key
    // Method 1: Create .env file in `backend` directory, add: GEMINI_API_KEY=your_key
    // Method 2: Directly replace "YOUR_GEMINI_API_KEY_HERE" below
    apiKey: process.env.GEMINI_API_KEY || 'AIzaSyDQUJm85UHcphkS1GGqWRZZ6RWB-OaavPk',
    model: 'gemini-2.5-flash', // Use Gemini model
    temperature: 0.5  // Lower temperature to improve response speed and consistency
  },

  // Database configuration
  database: {
    path: process.env.DATABASE_PATH || './data/insurance.db'
  },

  // JWT configuration
  jwt: {
    // ⚠️ Please change this secret in production
    secret: process.env.JWT_SECRET || 'demo-jwt-secret-change-in-production',
    expiresIn: '24h'
  },

  // Agent configuration
  agent: {
    verbose: false, // Whether to print Agent thinking process (disable in production to improve performance)
    maxIterations: 5 // Maximum tool call iterations (reduced from 10 to 5 to decrease response time)
  }
};

// Check API Key on startup
if (config.gemini.apiKey === 'AIzaSyDQUJm85UHcphkS1GGqWRZZ6RWB-OaavPk') {
  console.warn(`
╔═══════════════════════════════════════════════════════════╗
║  ⚠️  Warning: Gemini API Key not configured              ║
╠═══════════════════════════════════════════════════════════╣
║  Please configure according to the following steps:      ║
║                                                            ║
║  Method 1 (Recommended): Use environment variables        ║
║    1. Copy .env.example to .env in backend directory     ║
║    2. Add in .env: GEMINI_API_KEY=your_key                ║
║                                                            ║
║  Method 2: Directly modify config file                   ║
║    1. Open backend/src/config.js                          ║
║    2. Find line 16, replace "YOUR_GEMINI_API_KEY_HERE"   ║
║                                                            ║
║  Get API Key: https://aistudio.google.com/                ║
╚═══════════════════════════════════════════════════════════╝
  `);
}
