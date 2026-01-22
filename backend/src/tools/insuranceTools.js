import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';
import db from '../db/database.js';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { config } from '../config.js';
import { SmartRecommendationService } from '../services/recommendationService.js';
import { calculateMedicalCostTool } from './costCalculatorTools.js';

// Tool 1: Search insurance products
// Filter products from database by age, budget and coverage preferences, return concise list for comparison or calculation.
export const searchInsuranceTool = new DynamicStructuredTool({
  name: 'search_insurance',
  description: 'Search insurance products by age, budget and coverage preferences (hospital/dental/optical/physiotherapy/Extras).',
  schema: z.object({
    userType: z.string().optional().describe('User type: international_student/local_student/skilled_migrant/permanent_resident/…'),
    age: z.number().optional().describe('User age'),
    maxBudget: z.number().optional().describe('Maximum budget (monthly AUD)'),
    isStudent: z.boolean().optional().describe('Whether user is a student'),
    needDental: z.boolean().optional().describe('Whether dental coverage is needed'),
    needOptical: z.boolean().optional().describe('Whether optical coverage is needed'),
    needPhysio: z.boolean().optional().describe('Whether physiotherapy coverage is needed'),
    needExtras: z.boolean().optional().describe('Whether Extras coverage is needed')
  }),
  func: async ({ userType, age, maxBudget, isStudent, needDental, needOptical, needPhysio, needExtras }) => {
    try {
      let query = 'SELECT * FROM insurance_products WHERE 1=1';
      const params = [];

      if (age) {
        query += ' AND (min_age IS NULL OR min_age <= ?) AND (max_age IS NULL OR max_age >= ?)';
        params.push(age, age);
      }
      if (maxBudget) {
        query += ' AND base_premium <= ?';
        params.push(maxBudget);
      }
      if (isStudent) {
        query += ' AND student_discount > 0';
      }
      if (needDental) query += ' AND coverage_dental = 1';
      if (needOptical) query += ' AND coverage_optical = 1';
      if (needPhysio) query += ' AND coverage_physio = 1';
      if (needExtras) query += ' AND coverage_extras = 1';

      query += ' ORDER BY base_premium ASC LIMIT 4';

      const products = db.prepare(query).all(...params);

      const formatted = products.map(p => {
        const actualPremium = isStudent ? (p.base_premium * (1 - p.student_discount)) : p.base_premium;
        return {
          id: p.id,
          name: p.name,
          provider: p.provider,
          type: p.type,
          monthlyPremium: `$${actualPremium.toFixed(2)}`,
          originalPremium: isStudent ? `$${p.base_premium}` : null,
          discount: isStudent && p.student_discount > 0 ? `${(p.student_discount * 100).toFixed(0)}%` : null,
          coverage: {
            hospital: p.coverage_hospital === 1,
            dental: p.coverage_dental === 1,
            optical: p.coverage_optical === 1,
            physio: p.coverage_physio === 1,
            extras: p.coverage_extras === 1
          },
          excess: `$${p.excess_amount}`,
          description: p.description,
          features: (() => { try { return JSON.parse(p.features || '[]'); } catch { return []; } })()
        };
      });

      return JSON.stringify({ found: formatted.length, products: formatted, searchCriteria: { userType, age, maxBudget, isStudent, needDental, needOptical, needPhysio, needExtras } }, null, 2);
    } catch (error) {
      return JSON.stringify({ error: error.message });
    }
  }
});

// Tool 2: Calculate personalized premium
// Calculate final monthly premium and discount information for a single product based on age/student/family factors.
export const calculatePremiumTool = new DynamicStructuredTool({
  name: 'calculate_premium',
  description: 'Calculate personalized premium for a specific insurance product (considering age/student/family discounts).',
  schema: z.object({
    productId: z.number().describe('Insurance product ID'),
    age: z.number().describe('User age'),
    isStudent: z.boolean().optional().describe('Whether user is a student'),
    isFamily: z.boolean().optional().describe('Whether it is a family plan (2+ people)')
  }),
  func: async ({ productId, age, isStudent, isFamily }) => {
    try {
      const product = db.prepare('SELECT * FROM insurance_products WHERE id = ?').get(productId);
      if (!product) return JSON.stringify({ error: 'Product does not exist' });

      if (product.min_age && age < product.min_age) return JSON.stringify({ error: `This product requires minimum age of ${product.min_age} years` });
      if (product.max_age && age > product.max_age) return JSON.stringify({ error: `This product requires maximum age of ${product.max_age} years` });

      let finalPremium = product.base_premium;
      const discounts = [];
      if (isStudent && product.student_discount > 0) {
        const d = finalPremium * product.student_discount;
        finalPremium -= d;
        discounts.push({ type: 'Student Discount', percentage: `${(product.student_discount * 100).toFixed(0)}%`, amount: `$${d.toFixed(2)}` });
      }
      if (isFamily && product.family_discount > 0) {
        const d = finalPremium * product.family_discount;
        finalPremium -= d;
        discounts.push({ type: 'Family Discount', percentage: `${(product.family_discount * 100).toFixed(0)}%`, amount: `$${d.toFixed(2)}` });
      }

      return JSON.stringify({
        productName: product.name,
        basePremium: `$${product.base_premium.toFixed(2)}/month`,
        finalPremium: `$${finalPremium.toFixed(2)}/month`,
        annualCost: `$${(finalPremium * 12).toFixed(2)}/year`,
        discountsApplied: discounts,
        excess: `$${product.excess_amount}`,
        savings: discounts.length > 0 ? `$${(product.base_premium - finalPremium).toFixed(2)}/month` : 'No discount'
      }, null, 2);
    } catch (error) {
      return JSON.stringify({ error: error.message });
    }
  }
});

// Tool 3: Compare insurance products (multi-dimensional comparison)
// compareProductsRaw: Core comparison logic (using IDs)
export async function compareProductsRaw(productIds, opts = {}) {
  if (!Array.isArray(productIds)) return { error: 'productIds must be an array' };
  if (productIds.length < 2) return { error: 'At least 2 products are required for comparison' };
  if (productIds.length > 4) return { error: 'You can compare up to 4 products at once' };

  const placeholders = productIds.map(() => '?').join(',');
  const products = db.prepare(`
    SELECT id, name, provider, type, base_premium,
           min_age, max_age,
           coverage_hospital, coverage_dental, coverage_optical, coverage_physio, coverage_extras,
           annual_limit, student_discount, family_discount, excess_amount, features
    FROM insurance_products
    WHERE id IN (${placeholders})
  `).all(...productIds);

  if (products.length !== productIds.length) return { error: 'Some product IDs do not exist' };

  const userAge = Number.isFinite(opts.userAge) ? Number(opts.userAge) : undefined;

  const normalized = products.map(p => {
    const price = Number(p.base_premium) || 0;
    const ageMin = p.min_age != null ? Number(p.min_age) : null;
    const ageMax = p.max_age != null ? Number(p.max_age) : null;
    const ageRange = (ageMin == null && ageMax == null)
      ? 'All ages'
      : (ageMin != null && ageMax != null) ? `${ageMin}-${ageMax}`
        : (ageMin != null) ? `${ageMin}+` : `<=${ageMax}`;

    const coverage = {
      hospital: !!p.coverage_hospital,
      dental: !!p.coverage_dental,
      optical: !!p.coverage_optical,
      physio: !!p.coverage_physio,
      extras: !!p.coverage_extras
    };
    const coverageCount = Object.values(coverage).filter(Boolean).length;

    const ageFit = (() => {
      if (userAge == null) return { fits: null, reason: 'User age not provided' };
      if (ageMin != null && userAge < ageMin) return { fits: false, reason: `Below minimum age ${ageMin}` };
      if (ageMax != null && userAge > ageMax) return { fits: false, reason: `Exceeds maximum age ${ageMax}` };
      return { fits: true, reason: 'Within applicable age range' };
    })();

    return {
      id: p.id,
      name: p.name,
      provider: p.provider,
      type: p.type,
      monthlyPremium: `$${price.toFixed(2)}`,
      ageRange,
      coverage,
      coverageCount,
      annualLimit: p.annual_limit != null ? `$${Number(p.annual_limit).toFixed(2)}` : 'Unlimited',
      discounts: {
        student: p.student_discount > 0 ? `${(p.student_discount * 100).toFixed(0)}%` : 'None',
        family: p.family_discount > 0 ? `${(p.family_discount * 100).toFixed(0)}%` : 'None'
      },
      excess: `$${(Number(p.excess_amount) || 0).toFixed(2)}`,
      ageFit,
      features: (() => { try { return JSON.parse(p.features || '[]'); } catch { return []; } })()
    };
  });

  const byPriceAsc = [...normalized].sort((a, b) => parseFloat(a.monthlyPremium.slice(1)) - parseFloat(b.monthlyPremium.slice(1)));
  const byCoverageDesc = [...normalized].sort((a, b) => b.coverageCount - a.coverageCount);
  const byAnnualLimitDesc = [...normalized].sort((a, b) => {
    const av = a.annualLimit === 'Unlimited' ? Number.POSITIVE_INFINITY : parseFloat(a.annualLimit.slice(1));
    const bv = b.annualLimit === 'Unlimited' ? Number.POSITIVE_INFINITY : parseFloat(b.annualLimit.slice(1));
    return bv - av;
  });

  const ageSuitable = userAge == null ? [] : normalized.filter(p => p.ageFit && p.ageFit.fits === true);

  const summary = {
    cheapest: byPriceAsc[0]?.name,
    mostComprehensive: byCoverageDesc[0]?.name,
    highestLimit: byAnnualLimitDesc[0]?.name,
    bestForAge: userAge == null ? null : (ageSuitable[0]?.name || null),
    rankings: {
      priceAsc: byPriceAsc.map(p => p.name),
      coverageDesc: byCoverageDesc.map(p => p.name),
      annualLimitDesc: byAnnualLimitDesc.map(p => p.name)
    }
  };

  return { products: normalized, summary };
}

// Tool 3 (External tool): Compare by ID
export const compareProductsTool = new DynamicStructuredTool({
  name: 'compare_products',
  description: 'Compare multiple insurance products: price, coverage amount, age suitability, coverage items, discounts, excess, and provide summary and rankings.',
  schema: z.object({
    productIds: z.array(z.number()).describe('2-4 product IDs for comparison'),
    userAge: z.number().optional().describe('Optional: user age for age suitability judgment')
  }),
  func: async ({ productIds, userAge }) => {
    try {
      const data = await compareProductsRaw(productIds, { userAge });
      return JSON.stringify(data);
    } catch (err) {
      return JSON.stringify({ error: `Compare failed: ${err?.message || 'unknown error'}` });
    }
  }
});

// Tool 3 (Supplement): Compare by name (users don't need to know IDs)
export const compareProductsByNameTool = new DynamicStructuredTool({
  name: 'compare_products_by_name',
  description: 'Compare by product names (2-4 names), internally mapped to IDs then reuses comparison logic.',
  schema: z.object({
    productNames: z.array(z.string()).min(2).max(4).describe('2-4 product names for comparison'),
    userAge: z.number().optional().describe('Optional: user age for age suitability judgment')
  }),
  func: async ({ productNames, userAge }) => {
    try {
      const names = [...new Set((productNames || []).map(n => String(n || '').trim()).filter(Boolean))];
      if (names.length < 2) return JSON.stringify({ error: 'At least 2 valid names required' });
      const placeholders = names.map(() => '?').join(',');
      const rows = db.prepare(`SELECT id, name FROM insurance_products WHERE name IN (${placeholders})`).all(...names);
      if (!rows || rows.length < 2) return JSON.stringify({ error: 'Not enough products found by given names' });
      const idByName = new Map(rows.map(r => [r.name, r.id]));
      const productIds = names.map(n => idByName.get(n)).filter(Boolean);
      if (productIds.length < 2) return JSON.stringify({ error: 'Could not resolve at least 2 product IDs from names' });
      const data = await compareProductsRaw(productIds, { userAge });
      return JSON.stringify(data);
    } catch (err) {
      return JSON.stringify({ error: `Compare by name failed: ${err?.message || 'unknown error'}` });
    }
  }
});

// Tool 4: Generate insurance recommendations and save (using smart recommendation service)
export const recommendInsuranceTool = new DynamicStructuredTool({
  name: 'recommend_insurance',
  description: 'Generate final insurance recommendation plan and save to database (using smart recommendation service to calculate matching score and best recommendation).',
  schema: z.object({
    userId: z.number().describe('User ID'),
    sessionId: z.string().describe('Session ID'),
    recommendedProducts: z.array(z.object({
      productId: z.number().describe('Recommended product ID'),
      reason: z.string().describe('Recommendation reason'),
      priority: z.number().describe('Priority (1=best recommendation, 2=secondary, 3=alternative)')
    })).describe('List of recommended products (1-3)'),
    userProfile: z.object({
      age: z.number().optional(),
      isStudent: z.boolean().optional(),
      budget: z.number().optional(),
      needs: z.array(z.string()).optional().describe('User needs list'),
      user_type: z.string().optional().describe('User type')
    }).describe('User profile information')
  }),
  func: async ({ userId, sessionId, recommendedProducts, userProfile }) => {
    try {
      if (!recommendedProducts || recommendedProducts.length === 0) return JSON.stringify({ error: 'At least 1 product must be recommended' });
      if (recommendedProducts.length > 3) return JSON.stringify({ error: 'Maximum 3 products can be recommended' });
      const result = await SmartRecommendationService.generateRecommendations(userId, userProfile, sessionId);
      return JSON.stringify({
        success: true,
        recommendationCount: result.recommendations.length,
        recommendations: result.recommendations,
        bestRecommendation: result.bestRecommendation,
        sessionScore: result.sessionScore,
        userProfile,
        message: 'Smart recommendation plan has been generated and saved'
      }, null, 2);
    } catch (error) {
      return JSON.stringify({ error: error.message });
    }
  }
});

// Tool 5: Search insurance information online (requires GEMINI API KEY configuration)
export const searchInsuranceOnlineTool = new DynamicStructuredTool({
  name: 'search_insurance_online',
  description: 'When database has no related products, search latest insurance information online and output structured summary in English.',
  schema: z.object({
    insuranceName: z.string().describe('Insurance product name to search, e.g., "Allianz OSHC"'),
    additionalInfo: z.string().optional().describe('Additional keywords: e.g., price/coverage/features')
  }),
  func: async ({ insuranceName }) => {
    try {
      const llm = new ChatGoogleGenerativeAI({ modelName: config.gemini.model, temperature: 0.3, apiKey: config.gemini.apiKey });
      const prompt = `Please search for the latest insurance information about "${insuranceName}" (Australia) and return in JSON structure in English: company/type/price/coverage/features/suitable_for/excess/official_website/data_source`;
      const response = await llm.invoke(prompt);
      return response.content;
    } catch (error) {
      return JSON.stringify({ found: false, error: `Online search failed: ${error.message}`, insuranceName }, null, 2);
    }
  }
});

// Tool 6 (Re-export): Medical cost calculation tool
// For compatibility with existing Agent, re-export from this file, logic implemented in costCalculatorTools.js
export { calculateMedicalCostTool };
