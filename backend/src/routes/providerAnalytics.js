import express from 'express';
import { authenticateProvider } from '../middleware/providerAuth.js';
import db from '../db/database.js';
import { AppError } from '../middleware/errorHandler.js';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { config } from '../config.js';

const router = express.Router();

// Initialize Gemini model
const llm = new ChatGoogleGenerativeAI({
  modelName: config.gemini.model,
  temperature: 0.4,
  apiKey: config.gemini.apiKey
});

// Data aggregation API
router.get('/summary', authenticateProvider, (req, res, next) => {
  try {
    const providerId = req.provider.id;

    // 1. Product performance
    const productPerformance = db.prepare(`
      SELECT
        p.name,
        COUNT(r.id) as recommendation_count
      FROM insurance_products p
      LEFT JOIN recommendations r ON p.id = r.product_id
      WHERE p.provider_id = ?
      GROUP BY p.id
      ORDER BY recommendation_count DESC
    `).all(providerId);

    const totalRecommendations = productPerformance.reduce((acc, p) => acc + p.recommendation_count, 0);
    const topProduct = productPerformance.length > 0 ? productPerformance[0] : { name: 'N/A', recommendation_count: 0 };

    // 2. User profiles (only analyze users who were recommended this provider's products)
    const userProfiles = db.prepare(`
      SELECT
        up.age,
        up.monthly_budget,
        up.user_type,
        up.is_student,
        up.need_dental,
        up.need_optical,
        up.need_physio
      FROM user_profiles up
      JOIN recommendations r ON up.user_id = r.user_id
      JOIN insurance_products p ON r.product_id = p.id
      WHERE p.provider_id = ?
    `).all(providerId);

    // 3. Raw conversation samples
    const conversationSamples = db.prepare(`
      SELECT c.content
      FROM conversations c
      JOIN recommendations r ON c.session_id = r.session_id
      JOIN insurance_products p ON r.product_id = p.id
      WHERE p.provider_id = ? AND c.role = 'user'
      ORDER BY c.created_at DESC
      LIMIT 10
    `).all(providerId);

    res.json({
      success: true,
      data: {
        totalRecommendations,
        topProduct,
        productPerformance,
        userProfiles,
        conversationSamples: conversationSamples.map(s => s.content)
      }
    });

  } catch (error) {
    next(error);
  }
});

// LLM insight generation API
router.post('/generate-report', authenticateProvider, async (req, res, next) => {
  try {
    const { summaryData } = req.body;

    if (!summaryData) {
      throw new AppError('Missing analysis data', 400);
    }

    const prompt = `
      You are the chief business analyst of an insurance company. Please generate a business insight report based on the following performance data of our company's products on a recommendation platform.

      [Data Summary]
      - Total recommendations: ${summaryData.totalRecommendations}
      - Top product: '${summaryData.topProduct.name}', recommended ${summaryData.topProduct.recommendation_count} times.
      - Target audience analysis: ${JSON.stringify(summaryData.userProfiles, null, 2)}
      - User need samples: ${JSON.stringify(summaryData.conversationSamples)}

      [Report Requirements]
      1.  **Market Positioning Summary**: Summarize in one sentence the current positioning of our products on the platform.
      2.  **Target User Insights**: Deeply analyze who our core users are, their characteristics and pain points.
      3.  **Product Strategy Recommendations**: Why is our flagship product successful? Should we optimize existing products or launch new products based on target audience characteristics?
      4.  **Marketing Recommendations**: Which channels or keywords should we use to attract these users?

      Please present in a professional, structured report format.
    `;

    const response = await llm.invoke(prompt);

    res.json({ success: true, data: { report: response.content } });

  } catch (error) {
    next(error);
  }
});

export default router;
