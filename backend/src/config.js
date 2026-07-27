import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',

  gemini: {
    apiKey: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    temperature: Number(process.env.GEMINI_TEMPERATURE || 0.5)
  },

  database: {
    path: process.env.DATABASE_PATH || './data/insurance.db'
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'demo-jwt-secret-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h'
  },

  agent: {
    verbose: process.env.AGENT_VERBOSE === 'true',
    maxIterations: Number(process.env.AGENT_MAX_ITERATIONS || 5)
  }
};

if (!config.gemini.apiKey) {
  throw new Error('GEMINI_API_KEY is required. Set it in backend/.env locally or in your cloud provider environment variables.');
}

if (config.nodeEnv === 'production' && config.jwt.secret === 'demo-jwt-secret-change-in-production') {
  throw new Error('JWT_SECRET must be set to a strong value in production.');
}
