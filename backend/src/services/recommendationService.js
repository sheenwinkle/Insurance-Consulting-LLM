import db from '../db/database.js';
import { v4 as uuidv4 } from 'uuid';
import { recommendationCache } from './recommendationCache.js';

// Format decimals in text to two decimal places uniformly
function formatDecimalsInText(text) {
  if (!text || typeof text !== 'string') return text;
  // Only format decimal strings with more than 2 decimal places, e.g., 79.33333333 -> 79.33
  return text.replace(/(\d+\.(\d{2}))\d+/g, '$1');
}

/**
 * Recommendation scoring algorithm
 * Calculate matching score based on user profile and product features
 */
export class RecommendationScoring {
  static calculateScore(userProfile, product, userType) {
    let score = 0;
    const weights = this.getWeightsForUserType(userType);
    
    // 1. Price matching score (30%)
    const priceScore = this.calculatePriceScore(userProfile.monthly_budget, product.base_premium);
    score += priceScore * weights.price;
    
    // 2. Coverage needs matching score (25%)
    const coverageScore = this.calculateCoverageScore(userProfile, product);
    score += coverageScore * weights.coverage;
    
    // 3. User type matching score (20%)
    const userTypeScore = this.calculateUserTypeScore(userType, product);
    score += userTypeScore * weights.userType;
    
    // 4. Age matching score (15%)
    const ageScore = this.calculateAgeScore(userProfile.age, product);
    score += ageScore * weights.age;
    
    // 5. Special discount matching score (10%)
    const discountScore = this.calculateDiscountScore(userProfile, product);
    score += discountScore * weights.discount;
    
    return Math.min(100, Math.max(0, score)); // Limit between 0-100
  }
  
  static getWeightsForUserType(userType) {
    const weights = {
      international_student: { price: 0.4, coverage: 0.2, userType: 0.2, age: 0.1, discount: 0.1 },
      local_student: { price: 0.35, coverage: 0.25, userType: 0.2, age: 0.1, discount: 0.1 },
      skilled_migrant: { price: 0.3, coverage: 0.3, userType: 0.2, age: 0.1, discount: 0.1 },
      permanent_resident: { price: 0.25, coverage: 0.35, userType: 0.2, age: 0.1, discount: 0.1 },
      chronic_patient: { price: 0.2, coverage: 0.4, userType: 0.2, age: 0.1, discount: 0.1 },
      temporary_visa: { price: 0.4, coverage: 0.2, userType: 0.2, age: 0.1, discount: 0.1 },
      short_term_visitor: { price: 0.4, coverage: 0.15, userType: 0.25, age: 0.1, discount: 0.1 },
      medical_provider: { price: 0.2, coverage: 0.4, userType: 0.2, age: 0.1, discount: 0.1 },
      insurance_company: { price: 0.3, coverage: 0.3, userType: 0.2, age: 0.1, discount: 0.1 },
      corporate_hr: { price: 0.3, coverage: 0.3, userType: 0.2, age: 0.1, discount: 0.1 }
    };
    return weights[userType] || weights.permanent_resident;
  }
  
  static calculatePriceScore(userBudget, productPrice) {
    if (!userBudget) return 50; // If no budget information, give medium score
    
    const ratio = productPrice / userBudget;
    if (ratio <= 0.8) return 100; // Price below 80% of budget, full score
    if (ratio <= 1.0) return 80;  // Price within budget, high score
    if (ratio <= 1.2) return 60; // Price exceeds budget by up to 20%, medium score
    if (ratio <= 1.5) return 40; // Price exceeds budget by up to 50%, low score
    return 20; // Price exceeds budget by more than 50%, very low score
  }
  
  static calculateCoverageScore(userProfile, product) {
    let score = 0;
    let totalNeeds = 0;
    
    // Hospital coverage (basic need)
    if (userProfile.need_hospital && product.coverage_hospital) {
      score += 30;
    }
    totalNeeds += 30;
    
    // Dental coverage
    if (userProfile.need_dental && product.coverage_dental) {
      score += 20;
    }
    if (userProfile.need_dental) totalNeeds += 20;
    
    // Optical coverage
    if (userProfile.need_optical && product.coverage_optical) {
      score += 20;
    }
    if (userProfile.need_optical) totalNeeds += 20;
    
    // Physiotherapy coverage
    if (userProfile.need_physio && product.coverage_physio) {
      score += 20;
    }
    if (userProfile.need_physio) totalNeeds += 20;
    
    // Extras coverage
    if (userProfile.need_extras && product.coverage_extras) {
      score += 10;
    }
    if (userProfile.need_extras) totalNeeds += 10;
    
    return totalNeeds > 0 ? (score / totalNeeds) * 100 : 50;
  }
  
  static calculateUserTypeScore(userType, product) {
    // Match based on user type and product features
    const typeMatches = {
      international_student: product.student_discount > 0 ? 100 : 60,
      local_student: product.student_discount > 0 ? 100 : 70,
      skilled_migrant: product.coverage_hospital ? 90 : 50,
      permanent_resident: product.coverage_hospital && product.coverage_extras ? 100 : 70,
      chronic_patient: product.coverage_hospital && product.annual_limit > 0 ? 100 : 60,
      temporary_visa: product.type === 'OSHC' ? 100 : 60,
      short_term_visitor: product.type === 'OVHC' ? 100 : 60,
      medical_provider: product.coverage_hospital ? 90 : 50,
      insurance_company: 80, // Generic high score
      corporate_hr: product.family_discount > 0 ? 100 : 80
    };
    
    return typeMatches[userType] || 70;
  }
  
  static calculateAgeScore(userAge, product) {
    if (!userAge) return 70; // No age information, give medium score
    
    if (product.min_age && userAge < product.min_age) return 0;
    if (product.max_age && userAge > product.max_age) return 0;
    
    // Age within range, match based on age and product type
    if (userAge < 25 && product.student_discount > 0) return 100;
    if (userAge >= 25 && userAge < 40 && product.coverage_hospital) return 90;
    if (userAge >= 40 && product.coverage_hospital && product.annual_limit > 0) return 100;
    
    return 80; // Default high score
  }
  
  static calculateDiscountScore(userProfile, product) {
    let score = 50; // Base score
    
    if (userProfile.is_student && product.student_discount > 0) {
      score += product.student_discount * 50; // Student discount bonus
    }
    
    if (userProfile.is_family && product.family_discount > 0) {
      score += product.family_discount * 30; // Family discount bonus
    }
    
    return Math.min(100, score);
  }
}

/**
 * Recommendation session management service
 */
export class RecommendationSessionService {
  static async createSession(userId, sessionType = 'chat', userProfileSnapshot = null) {
    const sessionId = uuidv4();
    
    const result = db.prepare(`
      INSERT INTO recommendation_sessions (
        session_id, user_id, session_type, user_profile_snapshot
      ) VALUES (?, ?, ?, ?)
    `).run(sessionId, userId, sessionType, JSON.stringify(userProfileSnapshot));
    
    return {
      sessionId,
      sessionDbId: result.lastInsertRowid
    };
  }
  
  static async updateSession(sessionId, updates) {
    const setClause = Object.keys(updates)
      .map(key => `${key} = ?`)
      .join(', ');
    
    const values = Object.values(updates);
    values.push(sessionId);
    
    db.prepare(`
      UPDATE recommendation_sessions 
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
      WHERE session_id = ?
    `).run(...values);
  }
  
  static async getSession(sessionId) {
    const session = db.prepare('SELECT * FROM recommendation_sessions WHERE session_id = ?').get(sessionId);
    if (session) {
      return {
        ...session,
        session_score: session.session_score ? parseFloat(session.session_score.toFixed(2)) : session.session_score
      };
    }
    return session;
  }
  
  static async getSessionsByUser(userId, limit = 10) {
    const sessions = db.prepare(`
      SELECT * FROM recommendation_sessions 
      WHERE user_id = ? 
      ORDER BY created_at DESC 
      LIMIT ?
    `).all(userId, limit);
    
    // Format score
    return sessions.map(session => ({
      ...session,
      session_score: session.session_score ? parseFloat(session.session_score.toFixed(2)) : session.session_score
    }));
  }
  
  static async getSessionRecommendations(sessionId) {
    const recommendations = db.prepare(`
      SELECT r.*, p.name as product_name, p.provider, p.type, p.base_premium
      FROM recommendations r
      JOIN insurance_products p ON r.product_id = p.id
      WHERE r.session_id = ?
      ORDER BY r.priority ASC, r.score DESC
    `).all(sessionId);
    
    // Format score
    return recommendations.map(rec => ({
      ...rec,
      score: rec.score ? parseFloat(rec.score.toFixed(2)) : rec.score,
      reason: formatDecimalsInText(rec.reason)
    }));
  }
}

/**
 * Smart recommendation service
 */
export class SmartRecommendationService {
  static async generateRecommendations(userId, userProfile, sessionId = null) {
    // Check cache
    const cachedResult = recommendationCache.get(userId, userProfile);
    if (cachedResult) {
      console.log('🎯 Using cached recommendation result');
      return cachedResult;
    }

    // Create new session (if not provided)
    if (!sessionId) {
      const session = await RecommendationSessionService.createSession(
        userId, 
        'smart_recommendation', 
        userProfile
      );
      sessionId = session.sessionId;
    }
    
    // Get all products
    const products = db.prepare('SELECT * FROM insurance_products').all();
    
    // Calculate matching score for each product
    const scoredProducts = products.map(product => {
      const score = RecommendationScoring.calculateScore(
        userProfile, 
        product, 
        userProfile.user_type
      );
      
      return {
        ...product,
        score,
        isBestMatch: score >= 85 // Score >= 85 is best match
      };
    });
    
    // Sort by score, take top 5
    const topProducts = scoredProducts
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    
    // Save recommendation records
    const recommendations = [];
    for (let i = 0; i < topProducts.length; i++) {
      const product = topProducts[i];
      const priority = i + 1;
      
      // Generate personalized recommendation reason
      const reason = this.generateRecommendationReason(userProfile, product, priority);
      
      // Save to database
      const formattedScore = parseFloat(product.score.toFixed(2));
      const result = db.prepare(`
        INSERT INTO recommendations (
          user_id, session_id, product_id, reason, user_age, user_budget,
          priority, score, is_best_match
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        userId, sessionId, product.id, reason, 
        userProfile.age, userProfile.monthly_budget,
        priority, formattedScore, product.isBestMatch ? 1 : 0
      );
      
      recommendations.push({
        id: result.lastInsertRowid,
        priority,
        score: formattedScore,
        isBestMatch: product.isBestMatch,
        product: {
          id: product.id,
          name: product.name,
          provider: product.provider,
          type: product.type,
          monthlyPremium: product.base_premium,
          coverage: {
            hospital: product.coverage_hospital === 1,
            dental: product.coverage_dental === 1,
            optical: product.coverage_optical === 1,
            physio: product.coverage_physio === 1,
            extras: product.coverage_extras === 1
          },
          features: JSON.parse(product.features || '[]'),
          excess: product.excess_amount,
          description: product.description
        },
        reason
      });
    }
    
    // Update session information
    const bestRecommendation = recommendations.find(r => r.isBestMatch) || recommendations[0];
    await RecommendationSessionService.updateSession(sessionId, {
      total_recommendations: recommendations.length,
      best_recommendation_id: bestRecommendation.id,
      session_score: bestRecommendation.score
    });
    
    const result = {
      sessionId,
      recommendations,
      bestRecommendation,
      sessionScore: bestRecommendation.score
    };

    // Cache result
    recommendationCache.set(userId, userProfile, result);
    console.log('💾 Recommendation result cached');
    
    return result;
  }
  
  static generateRecommendationReason(userProfile, product, priority) {
    const userTypeLabels = {
      'international_student': 'International Student',
      'local_student': 'Local Student',
      'skilled_migrant': 'Skilled Migrant',
      'permanent_resident': 'Permanent Resident',
      'chronic_patient': 'Chronic Patient',
      'temporary_visa': 'Temporary Visa Holder',
      'short_term_visitor': 'Short-term Visitor',
      'medical_provider': 'Medical Provider',
      'insurance_company': 'Insurance Company',
      'corporate_hr': 'Corporate HR'
    };
    
    const userTypeLabel = userTypeLabels[userProfile.user_type] || '';
    const score = product.score;
    
    let reason = '';
    
    if (priority === 1) {
      if (score >= 90) {
        reason = `🏆 Perfect Match: Tailored specifically for ${userTypeLabel}, matching score ${score.toFixed(2)}%.`;
      } else if (score >= 80) {
        reason = `⭐ Strongly Recommended: Very suitable for ${userTypeLabel}, matching score ${score.toFixed(2)}%.`;
      } else {
        reason = `💡 Recommended Choice: Quality plan suitable for ${userTypeLabel}, matching score ${score.toFixed(2)}%.`;
      }
    } else if (priority === 2) {
      reason = `🔄 Alternative Option: Quality alternative choice for ${userTypeLabel}, matching score ${score.toFixed(2)}%.`;
    } else {
      reason = `📋 Reference Option: Flexible plan to consider for ${userTypeLabel}, matching score ${score.toFixed(2)}%.`;
    }
    
    // Add specific advantages
    if (userProfile.is_student && product.student_discount > 0) {
      reason += ` Enjoy ${(product.student_discount * 100).toFixed(0)}% student discount.`;
    }
    
    if (userProfile.need_dental && product.coverage_dental) {
      reason += ' Includes dental coverage.';
    }
    
    if (userProfile.need_optical && product.coverage_optical) {
      reason += ' Includes optical coverage.';
    }
    
    if (product.score >= 85) {
      reason += ' High matching score recommendation!';
    }
    
    return reason;
  }
  
  static async getBestRecommendations(userId, limit = 3) {
    const recommendations = db.prepare(`
      SELECT r.*, p.name as product_name, p.provider, p.type, p.base_premium,
             s.session_id, s.created_at as session_created_at
      FROM recommendations r
      JOIN insurance_products p ON r.product_id = p.id
      JOIN recommendation_sessions s ON r.session_id = s.session_id
      WHERE r.user_id = ? AND r.is_best_match = 1
      ORDER BY r.score DESC, r.created_at DESC
      LIMIT ?
    `).all(userId, limit);
    
    // Format score
    return recommendations.map(rec => ({
      ...rec,
      score: rec.score ? parseFloat(rec.score.toFixed(2)) : rec.score,
      reason: formatDecimalsInText(rec.reason)
    }));
  }
  
  static async getSessionAnalytics(userId) {
    const stats = db.prepare(`
      SELECT 
        COUNT(DISTINCT s.session_id) as total_sessions,
        COUNT(r.id) as total_recommendations,
        AVG(r.score) as average_score,
        MAX(r.score) as best_score,
        COUNT(CASE WHEN r.is_best_match = 1 THEN 1 END) as best_matches
      FROM recommendation_sessions s
      LEFT JOIN recommendations r ON s.session_id = r.session_id
      WHERE s.user_id = ?
    `).get(userId);
    
    const topProducts = db.prepare(`
      SELECT p.name, p.provider, COUNT(r.id) as recommendation_count,
             AVG(r.score) as average_score
      FROM recommendations r
      JOIN insurance_products p ON r.product_id = p.id
      WHERE r.user_id = ?
      GROUP BY p.id, p.name, p.provider
      ORDER BY recommendation_count DESC, average_score DESC
      LIMIT 5
    `).all(userId);
    
    const recentSessions = db.prepare(`
      SELECT session_id, created_at, total_recommendations, session_score
      FROM recommendation_sessions
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 5
    `).all(userId);
    
    return {
      ...stats,
      topProducts,
      recentSessions
    };
  }
}
