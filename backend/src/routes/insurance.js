import express from 'express';
import { authenticate } from '../middleware/auth.js';
import db from '../db/database.js';
import { compareProductsRaw } from '../tools/insuranceTools.js';

const router = express.Router();

// Get all insurance products
router.get('/products', authenticate, (req, res, next) => {
  try {
    const { type, minPrice, maxPrice } = req.query;

    let query = 'SELECT * FROM insurance_products WHERE 1=1';
    const params = [];

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    if (minPrice) {
      query += ' AND base_premium >= ?';
      params.push(parseFloat(minPrice));
    }

    if (maxPrice) {
      query += ' AND base_premium <= ?';
      params.push(parseFloat(maxPrice));
    }

    query += ' ORDER BY base_premium ASC';

    const products = db.prepare(query).all(...params);

    res.json({ success: true, data: products });
  } catch (error) {
    next(error);
  }
});

// Get single insurance product details
router.get('/products/:id', authenticate, (req, res, next) => {
  try {
    const { id } = req.params;
    const product = db.prepare('SELECT * FROM insurance_products WHERE id = ?').get(id);
    if (!product) {
      return res.status(404).json({ success: false, error: { message: 'Insurance product does not exist' } });
    }
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
});

// Get recommendation history
router.get('/recommendations', authenticate, (req, res, next) => {
  try {
    const userId = req.user.id;
    const { sessionId } = req.query;

    let query = `
      SELECT
        r.*,
        p.name as product_name,
        p.provider,
        p.type,
        p.base_premium,
        p.coverage_hospital,
        p.coverage_dental,
        p.coverage_optical,
        p.coverage_physio,
        p.coverage_extras,
        p.features,
        p.excess_amount
      FROM recommendations r
      JOIN insurance_products p ON r.product_id = p.id
      WHERE r.user_id = ?
    `;
    const params = [userId];

    // If session ID is specified, only return recommendations from that session
    if (sessionId) {
      query += ' AND r.session_id = ?';
      params.push(sessionId);
    }

    query += ' ORDER BY r.created_at DESC LIMIT 50';

    const recommendations = db.prepare(query).all(...params);

    // Format recommendation results
    const formattedRecommendations = recommendations.map(r => ({
      id: r.id,
      sessionId: r.session_id,
      createdAt: r.created_at,
      reason: r.reason,
      userAge: r.user_age,
      userBudget: r.user_budget,
      product: {
        id: r.product_id,
        name: r.product_name,
        provider: r.provider,
        type: r.type,
        monthlyPremium: r.base_premium,
        coverage: {
          hospital: r.coverage_hospital === 1,
          dental: r.coverage_dental === 1,
          optical: r.coverage_optical === 1,
          physio: r.coverage_physio === 1,
          extras: r.coverage_extras === 1
        },
        features: JSON.parse(r.features || '[]'),
        excess: r.excess_amount
      }
    }));

    res.json({ success: true, data: formattedRecommendations });
  } catch (error) {
    next(error);
  }
});

// Get recommendation statistics
router.get('/recommendations/stats', authenticate, (req, res, next) => {
  try {
    const userId = req.user.id;

    // Total recommendation count
    const totalCount = db.prepare('SELECT COUNT(*) as count FROM recommendations WHERE user_id = ?').get(userId);

    // Most recommended products
    const topProducts = db.prepare(`
      SELECT p.name, p.provider, COUNT(*) as recommendation_count
      FROM recommendations r
      JOIN insurance_products p ON r.product_id = p.id
      WHERE r.user_id = ?
      GROUP BY r.product_id
      ORDER BY recommendation_count DESC
      LIMIT 5
    `).all(userId);

    // Recent recommendation sessions
    const recentSessions = db.prepare(`
      SELECT session_id, MAX(created_at) as last_recommendation_at, COUNT(*) as product_count
      FROM recommendations
      WHERE user_id = ?
      GROUP BY session_id
      ORDER BY last_recommendation_at DESC
      LIMIT 10
    `).all(userId);

    res.json({ success: true, data: { totalRecommendations: totalCount.count, topProducts, recentSessions } });
  } catch (error) {
    next(error);
  }
});

// Compare multiple products (by ID)
router.post('/compare', authenticate, async (req, res, next) => {
  try {
    const data = await compareProductsRaw((req.body?.productIds || []).map(Number).filter(Boolean));
    if (data.error) return res.status(400).json({ success: false, message: data.error });
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

// Seed database when empty (or force reseed)
router.post('/seed', authenticate, async (req, res, next) => {
  try {
    const force = Boolean(req.query.force || req.body?.force);
    const countRow = db.prepare('SELECT COUNT(*) as count FROM insurance_products').get();
    const existingCount = countRow?.count || 0;

    if (existingCount > 0 && !force) {
      return res.json({ success: true, message: 'Seed skipped: products already exist', data: { count: existingCount } });
    }

    const { seedDatabase } = await import('../db/seed.js');
    await seedDatabase();
    const newCount = db.prepare('SELECT COUNT(*) as count FROM insurance_products').get()?.count || 0;
    res.json({ success: true, message: 'Seed completed', data: { count: newCount } });
  } catch (e) {
    next(e);
  }
});

export default router;

