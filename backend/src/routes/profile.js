import express from 'express';
import multer from 'multer';
import path from 'path';
import { authenticate } from '../middleware/auth.js';
import db from '../db/database.js';
import { SmartRecommendationService, RecommendationSessionService } from '../services/recommendationService.js';
import { uploadImage } from '../services/googleStorage.js';

const router = express.Router();

// --- Multer Configuration for Image Upload ---
const multerUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const mimetype = allowedTypes.test(file.mimetype);
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error(`Error: File upload only supports the following filetypes - ${allowedTypes}`));
  }
});
// --- End Multer Configuration ---

// --- Avatar Upload Route ---
router.post(
  '/avatar',
  authenticate,
  multerUpload.single('avatar'), // 'avatar' is the name of the form field
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: { message: 'No file uploaded.' } });
      }

      // Upload image to Google Cloud Storage
      const imageUrl = await uploadImage(req.file);

      // Save the URL to the user's profile
      // NOTE: This assumes you have an 'avatar_url' column in your 'user_profiles' table.
      // If not, you'll need to add it: ALTER TABLE user_profiles ADD COLUMN avatar_url TEXT;
      const result = db.prepare('UPDATE user_profiles SET avatar_url = ? WHERE user_id = ?').run(imageUrl, req.user.id);

      if (result.changes === 0) {
        // If no profile exists, create one
        db.prepare('INSERT INTO user_profiles (user_id, avatar_url) VALUES (?, ?)').run(req.user.id, imageUrl);
      }

      res.json({
        success: true,
        message: 'Avatar updated successfully.',
        data: { avatarUrl: imageUrl }
      });
    } catch (error) {
      console.error('❌ [avatar-upload] Error:', error);
      next(error);
    }
  }
);
// --- End Avatar Upload Route ---

// Get user profile
router.get('/', authenticate, (req, res, next) => {
  try {
    const userId = req.user.id;

    const profile = db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(userId);

    if (!profile) {
      // If no profile exists, return default values
      return res.json({
        success: true,
        data: {
          user_id: userId,
          user_type: null,
          age: null,
          occupation: null,
          monthly_budget: null,
          is_student: false,
          is_family: false,
          need_hospital: true,
          need_dental: false,
          need_optical: false,
          need_physio: false,
          need_extras: false,
          health_conditions: null,
          notes: null
        }
      });
    }

    res.json({
      success: true,
      data: profile
    });
  } catch (error) {
    next(error);
  }
});

// Create or update user profile
router.post('/', authenticate, (req, res, next) => {
  try {
    const userId = req.user.id;
    const {
      user_type,
      age,
      occupation,
      monthly_budget,
      is_student,
      is_family,
      need_hospital,
      need_dental,
      need_optical,
      need_physio,
      need_extras,
      health_conditions,
      notes
    } = req.body;

    // Check if profile already exists
    const existing = db.prepare('SELECT id FROM user_profiles WHERE user_id = ?').get(userId);

    if (existing) {
      // Update
      db.prepare(`
        UPDATE user_profiles
        SET user_type = ?,
            age = ?,
            occupation = ?,
            monthly_budget = ?,
            is_student = ?,
            is_family = ?,
            need_hospital = ?,
            need_dental = ?,
            need_optical = ?,
            need_physio = ?,
            need_extras = ?,
            health_conditions = ?,
            notes = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ?
      `).run(
        user_type,
        age,
        occupation,
        monthly_budget,
        is_student ? 1 : 0,
        is_family ? 1 : 0,
        need_hospital ? 1 : 0,
        need_dental ? 1 : 0,
        need_optical ? 1 : 0,
        need_physio ? 1 : 0,
        need_extras ? 1 : 0,
        health_conditions,
        notes,
        userId
      );

      res.json({
        success: true,
        message: 'User profile updated successfully'
      });
    } else {
      // Create
      db.prepare(`
        INSERT INTO user_profiles (
          user_id, user_type, age, occupation, monthly_budget, is_student, is_family,
          need_hospital, need_dental, need_optical, need_physio, need_extras,
          health_conditions, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        userId,
        user_type,
        age,
        occupation,
        monthly_budget,
        is_student ? 1 : 0,
        is_family ? 1 : 0,
        need_hospital ? 1 : 0,
        need_dental ? 1 : 0,
        need_optical ? 1 : 0,
        need_physio ? 1 : 0,
        need_extras ? 1 : 0,
        health_conditions,
        notes
      );

      res.json({
        success: true,
        message: 'User profile created successfully'
      });
    }
  } catch (error) {
    next(error);
  }
});

// Quick recommendation based on user profile (using smart recommendation service)
router.post('/quick-recommend', authenticate, async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Get user profile
    const profile = db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(userId);

    if (!profile) {
      return res.status(400).json({
        success: false,
        error: { message: 'Please complete your personal information first' }
      });
    }

    // Use smart recommendation service to generate recommendations
    const result = await SmartRecommendationService.generateRecommendations(userId, profile);

    // Format return data
    const formattedRecommendations = result.recommendations.map(rec => {
      // Calculate actual premium
      let actualPremium = rec.product.monthlyPremium || 0;
      let discountText = null;

      // Get product discount information
      const productData = db.prepare('SELECT student_discount, family_discount FROM insurance_products WHERE id = ?').get(rec.product.id);

      if (productData) {
        if (profile.is_student && productData.student_discount > 0) {
          actualPremium *= (1 - productData.student_discount);
          discountText = `Student Discount ${(productData.student_discount * 100).toFixed(0)}%`;
        }
        if (profile.is_family && productData.family_discount > 0) {
          actualPremium *= (1 - productData.family_discount);
          if (discountText) {
            discountText += ` + Family Discount ${(productData.family_discount * 100).toFixed(0)}%`;
          } else {
            discountText = `Family Discount ${(productData.family_discount * 100).toFixed(0)}%`;
          }
        }
      }

      return {
        priority: rec.priority,
        score: rec.score,
        isBestMatch: rec.isBestMatch,
        product: {
          ...rec.product,
          actualPremium: Number(actualPremium).toFixed(2),
          discount: discountText
        },
        reason: rec.reason
      };
    });

    res.json({
      success: true,
      data: {
        sessionId: result.sessionId,
        recommendations: formattedRecommendations,
        bestRecommendation: result.bestRecommendation,
        sessionScore: result.sessionScore,
        userProfile: {
          userType: profile.user_type,
          age: profile.age,
          isStudent: profile.is_student === 1,
          budget: profile.monthly_budget,
          needs: [
            profile.need_dental && 'dental',
            profile.need_optical && 'optical',
            profile.need_physio && 'physio',
            profile.need_extras && 'extras'
          ].filter(Boolean)
        }
      }
    });
  } catch (error) {
    console.error('❌ [quick-recommend] Error:', error);
    console.error('Error stack:', error.stack);
    next(error);
  }
});

// Get recommendation session history
router.get('/sessions', authenticate, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const sessions = await RecommendationSessionService.getSessionsByUser(userId, 20);
    
    res.json({
      success: true,
      data: sessions.map(session => ({
        sessionId: session.session_id,
        sessionType: session.session_type,
        totalRecommendations: session.total_recommendations,
        sessionScore: session.session_score,
        createdAt: session.created_at,
        updatedAt: session.updated_at
      }))
    });
  } catch (error) {
    next(error);
  }
});

// Get recommendation details for a specific session
router.get('/sessions/:sessionId', authenticate, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { sessionId } = req.params;
    
    // Verify session belongs to current user
    const session = await RecommendationSessionService.getSession(sessionId);
    if (!session || session.user_id !== userId) {
      return res.status(404).json({
        success: false,
        error: { message: 'Session does not exist' }
      });
    }
    
    const recommendations = await RecommendationSessionService.getSessionRecommendations(sessionId);
    
    res.json({
      success: true,
      data: {
        session: {
          sessionId: session.session_id,
          sessionType: session.session_type,
          totalRecommendations: session.total_recommendations,
          sessionScore: session.session_score,
          createdAt: session.created_at,
          updatedAt: session.updated_at
        },
        recommendations: recommendations.map(rec => ({
          id: rec.id,
          priority: rec.priority,
          score: rec.score,
          isBestMatch: rec.is_best_match === 1,
          reason: rec.reason,
          product: {
            id: rec.product_id,
            name: rec.product_name,
            provider: rec.provider,
            type: rec.type,
            monthlyPremium: rec.base_premium
          },
          createdAt: rec.created_at
        }))
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get best recommendations
router.get('/best-recommendations', authenticate, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 3;
    
    const bestRecommendations = await SmartRecommendationService.getBestRecommendations(userId, limit);
    
    res.json({
      success: true,
      data: bestRecommendations.map(rec => ({
        id: rec.id,
        score: rec.score,
        reason: rec.reason,
        product: {
          id: rec.product_id,
          name: rec.product_name,
          provider: rec.provider,
          type: rec.type,
          monthlyPremium: rec.base_premium
        },
        sessionId: rec.session_id,
        createdAt: rec.created_at,
        sessionCreatedAt: rec.session_created_at
      }))
    });
  } catch (error) {
    next(error);
  }
});

// Get recommendation analytics data
router.get('/analytics', authenticate, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const analytics = await SmartRecommendationService.getSessionAnalytics(userId);
    
    res.json({
      success: true,
      data: {
        totalSessions: analytics.total_sessions || 0,
        totalRecommendations: analytics.total_recommendations || 0,
        averageScore: Math.round(analytics.average_score || 0),
        bestScore: analytics.best_score || 0,
        bestMatches: analytics.best_matches || 0,
        topProducts: analytics.topProducts || [],
        recentSessions: analytics.recentSessions || []
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;

