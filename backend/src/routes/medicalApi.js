import express from 'express';
import { authenticateMedical } from '../middleware/authenticateMedical.js';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config.js';
import { AppError } from '../middleware/errorHandler.js';

const router = express.Router();

// Initialize Gemini AI SDK (for Grounding web search)
const genAI = new GoogleGenerativeAI(config.gemini.apiKey);

// Encapsulate online search functionality
async function searchAndSummarizeInsurance(insuranceName, medicalServices = null) {
  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash-exp',
      tools: [{
        googleSearch: {}
      }]
    });

    let prompt;
    if (medicalServices) {
      // Pre-consultation cost check prompt
      prompt = `You are an Australian medical cost estimation expert. Based on the following information, please provide medical staff with a clear cost estimate:

[Insurance Plan]
Please search online for the insurance plan named "${insuranceName}" and summarize its key coverage, excess, waiting periods, and other information.

[Planned Medical Services]
${medicalServices}

Please combine insurance information and medical services to estimate the following three items:
1.  **Total Service Estimate**: The approximate total cost of these services in the market.
2.  **Insurance Coverage Estimate**: How much the insurance company might pay according to the insurance terms.
3.  **Patient Out-of-Pocket Estimate**: The approximate amount the patient ultimately needs to pay themselves (focus!).

Please include any important notes in the estimate, such as "This is an estimate based on publicly available information. Actual costs are subject to the insurance company's final bill. It is recommended that patients confirm with their insurance company before receiving services."
`;
    } else {
      // Patient insurance verification prompt
      prompt = `You are an AI assistant serving Australian medical professionals.

Please immediately search online for the insurance plan named "${insuranceName}" and provide doctors or nurses with a concise, professional summary of key points.

Please focus on the following information:
1.  **Hospital Cover**: What tier is this insurance (Gold, Silver, Bronze)? What are the key restrictions, exclusions, or waiting periods for common surgeries (such as knee replacement) or inpatient treatment?
2.  **Extras Cover**: What are the annual limits for common auxiliary treatments such as Physio, Chiro, Dental?
3.  **Core Financial Information**: What is the typical excess for hospitalization? Is there a co-payment?
4.  **Applicability**: Does this insurance have special regulations for specific visa types (such as student, work visa)?

Please present key points directly, use professional terminology, and prioritize information from official websites.
`;
    }

    const result = await model.generateContent(prompt);
    const response = result.response;

    return {
      content: response.text(),
      fromOnlineSearch: true
    };
  } catch (error) {
    console.error('❌ [medical-online-search] Online search error:', error);
    throw new AppError('Failed to search insurance information online, please try again later.', 500);
  }
}

// Patient insurance verification API
router.post('/verify-insurance', authenticateMedical, async (req, res, next) => {
  try {
    const { insuranceName } = req.body;

    if (!insuranceName) {
      throw new AppError('Please provide insurance plan name', 400);
    }

    const result = await searchAndSummarizeInsurance(insuranceName);

    res.json({ success: true, data: { summary: result.content } });
  } catch (error) {
    next(error);
  }
});

// Pre-consultation cost check API
router.post('/check-cost', authenticateMedical, async (req, res, next) => {
  try {
    const { insuranceName, medicalServices } = req.body;

    if (!insuranceName || !medicalServices) {
      throw new AppError('Please provide insurance plan name and medical services description', 400);
    }

    const result = await searchAndSummarizeInsurance(insuranceName, medicalServices);

    res.json({ success: true, data: { costEstimate: result.content } });
  } catch (error) {
    next(error);
  }
});

export default router;
