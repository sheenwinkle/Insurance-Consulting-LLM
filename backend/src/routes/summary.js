import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config.js';
import db from '../db/database.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Initialize Gemini model (dedicated for insurance summary - local database)
const summaryLLM = new ChatGoogleGenerativeAI({
  modelName: config.gemini.model,
  temperature: 0.3,
  apiKey: config.gemini.apiKey
});

// Initialize Gemini AI SDK (for Grounding web search)
const genAI = new GoogleGenerativeAI(config.gemini.apiKey);

// Search insurance products from database
function searchProductsInDatabase(query) {
  try {
    // Extract keywords (brand name, product type, etc.)
    const keywords = query.toLowerCase().split(/\s+/);

    // Common insurance provider names
    const providers = ['bupa', 'medibank', 'hcf', 'nib', 'ahm', 'allianz'];
    const matchedProvider = providers.find(p => keywords.includes(p));

    // If brand is matched, prioritize searching products from that brand
    if (matchedProvider) {
      const products = db.prepare(`
        SELECT * FROM insurance_products
        WHERE LOWER(provider) = ?
        LIMIT 5
      `).all(matchedProvider);

      if (products.length > 0) {
        return products;
      }
    }

    // Otherwise use fuzzy search
    const products = db.prepare(`
      SELECT * FROM insurance_products
      WHERE name LIKE ? OR provider LIKE ? OR type LIKE ?
      LIMIT 5
    `).all(`%${query}%`, `%${query}%`, `%${query}%`);

    return products;
  } catch (error) {
    console.error('Database search error:', error);
    return [];
  }
}

// Use Gemini Grounding for online search
async function searchOnlineWithGemini(query) {
  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash-exp',
      tools: [{
        googleSearch: {}
      }]
    });

    const prompt = `Please search and summarize key information about the "${query}" insurance product in Australia.

Please provide information in the following format:

[Basic Information]
• Provider:
• Product Type:
• Target Audience:

[Core Coverage]
List main coverage items (hospital, dental, optical, etc.)

[Pricing]
• Approximate price range (if available)

[Main Advantages]
List 2-3 core advantages

[Exclusions/Limitations]
List main limitations and exclusions

[Target Audience]
Describe the most suitable groups

Please summarize based on the latest official information.`;

    const result = await model.generateContent(prompt);
    const response = result.response;

    return {
      content: response.text(),
      fromOnlineSearch: true
    };
  } catch (error) {
    console.error('❌ [online-search] Online search error:', error);
    throw error;
  }
}

// Format product information as readable text
function formatProductInfo(products) {
  if (products.length === 0) {
    return 'No related insurance product information found in database.';
  }

  return products.map(product => {
    const features = product.features ? JSON.parse(product.features) : [];

    return `
[Product Name] ${product.name}
[Provider] ${product.provider}
[Type] ${product.type}
[Monthly Premium] $${product.base_premium}
[Annual Premium] $${product.base_premium * 12}
[Coverage]
  - Hospital: ${product.coverage_hospital ? '✅' : '❌'}
  - Dental: ${product.coverage_dental ? '✅' : '❌'}
  - Optical: ${product.coverage_optical ? '✅' : '❌'}
  - Physiotherapy: ${product.coverage_physio ? '✅' : '❌'}
  - Extras: ${product.coverage_extras ? '✅' : '❌'}
[Student Discount] ${product.student_discount ? (product.student_discount * 100) + '%' : 'None'}
[Family Discount] ${product.family_discount ? (product.family_discount * 100) + '%' : 'None'}
[Age Limit] ${product.min_age || 'None'} years - ${product.max_age || 'No limit'} years
[Excess] $${product.excess_amount}
[Product Features]
${features.length > 0 ? features.map(f => `  • ${f}`).join('\n') : '  No special features'}
${product.description ? '[Description] ' + product.description : ''}
    `.trim();
  }).join('\n\n---\n\n');
}

// Insurance summary chat interface
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { message, sessionId } = req.body;
    const userId = req.user.id;

    if (!message) {
      return res.status(400).json({
        success: false,
        error: { message: 'Please provide message content' }
      });
    }

    // Generate or use existing session ID
    const currentSessionId = sessionId || uuidv4();

    // Save user message to database
    db.prepare('INSERT INTO conversations (user_id, session_id, role, content) VALUES (?, ?, ?, ?)')
      .run(userId, currentSessionId, 'user', message);

    // Get conversation history
    const history = db.prepare(`
      SELECT role, content
      FROM conversations
      WHERE user_id = ? AND session_id = ?
      ORDER BY created_at ASC
      LIMIT 10
    `).all(userId, currentSessionId);

    // Search related products from database
    const products = searchProductsInDatabase(message);

    let aiResponse;

    // If no data in database, use online search
    if (products.length === 0) {
      console.log('🌐 No data in database, starting online search...');

      try {
        const onlineResult = await searchOnlineWithGemini(message);
        aiResponse = `📋 Online Search Results (based on latest information)\n\n${onlineResult.content}\n\n---\n💡 Tip: The above information comes from online search. Please visit the official website for the latest details.`;
      } catch (error) {
        console.error('Online search failed:', error);
        aiResponse = `📋 ${message} - Information Query\n\nSorry, no related product information was found in the database, and online search is temporarily unavailable.\n\nWe suggest:\n1. Visit the insurance company's official website\n2. Contact customer service for the latest information\n3. Try using a more specific product name`;
      }
    } else {
      // Database has data, use local information to generate summary
      console.log(`✅ Found ${products.length} products in database`);

      const productInfo = formatProductInfo(products);

      // Build full prompt with history and system instructions
      let fullPrompt = `You are a professional Australian health insurance product analyst. Your task is to summarize key information about insurance products for users.

[Working Principles]
1. Provide clear, structured product summaries
2. Highlight key information: pricing, coverage, target audience, limitations
3. Use friendly, easy-to-understand language, avoid overly technical terms
4. If the product the user asks about is not in the database, please explain and suggest users visit the official website
5. If there are multiple similar products, help users compare key differences

[Output Format Suggestions]
📋 [Product Name] - Key Information Summary

[Basic Information]
• Provider:
• Product Type:
• Target Audience:

[Core Coverage]
✅/❌ List all coverage items

[Pricing]
• Single: $XX/month ($XXX/year)
• Discount information (if available)

[Main Advantages]
💡 List 2-3 core advantages

[Exclusions/Limitations]
❌ List main limitations
⚠️ Excess, waiting periods, etc.

[Target Audience]
✓ List suitable groups

[Summary Recommendation]
Brief recommendation

---

`;

      // Add conversation history (except the last message)
      const recentHistory = history.slice(0, -1);
      if (recentHistory.length > 0) {
        fullPrompt += '[Conversation History]\n';
        recentHistory.forEach(msg => {
          const role = msg.role === 'user' ? 'User' : 'AI Assistant';
          fullPrompt += `${role}: ${msg.content}\n\n`;
        });
        fullPrompt += '---\n\n';
      }

      // Add current user question and product information
      fullPrompt += `[User Question]
${message}

[Related Product Information in Database]
${productInfo}

Please provide a professional, clear product summary based on the above information.`;

      // Call Gemini to generate summary
      const response = await summaryLLM.invoke(fullPrompt);
      aiResponse = response.content;
    }

    // Save AI response to database
    db.prepare('INSERT INTO conversations (user_id, session_id, role, content) VALUES (?, ?, ?, ?)')
      .run(userId, currentSessionId, 'assistant', aiResponse);

    res.json({
      success: true,
      data: {
        message: aiResponse,
        sessionId: currentSessionId,
        productsFound: products.length
      }
    });

  } catch (error) {
    console.error('❌ [summary] Error:', error);
    next(error);
  }
});

// Get summary session history
router.get('/history/:sessionId', authenticate, async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    const messages = db.prepare(`
      SELECT role, content, created_at
      FROM conversations
      WHERE user_id = ? AND session_id = ?
      ORDER BY created_at ASC
    `).all(userId, sessionId);

    res.json({ success: true, data: messages });
  } catch (error) {
    next(error);
  }
});

export default router;
