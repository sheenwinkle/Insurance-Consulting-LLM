import express from 'express';
import { authenticate } from '../middleware/auth.js';
import db from '../db/database.js';

const router = express.Router();

// Get all medical cost data
router.get('/costs', authenticate, async (req, res, next) => {
  try {
    const { category, treatment_type } = req.query;

    let query = 'SELECT * FROM medical_costs WHERE 1=1';
    const params = [];

    // Filter by category
    if (category) {
      query += ' AND condition_category = ?';
      params.push(category);
    }

    // Filter by treatment type
    if (treatment_type) {
      query += ' AND treatment_type = ?';
      params.push(treatment_type);
    }

    query += ' ORDER BY condition_category, private_hospital_cost DESC';

    const costs = db.prepare(query).all(...params);

    res.json({
      success: true,
      data: costs
    });
  } catch (error) {
    next(error);
  }
});

// Get single medical cost details
router.get('/costs/:id', authenticate, async (req, res, next) => {
  try {
    const { id } = req.params;

    const cost = db.prepare('SELECT * FROM medical_costs WHERE id = ?').get(id);

    if (!cost) {
      return res.status(404).json({
        success: false,
        error: { message: 'Medical cost record not found' }
      });
    }

    res.json({
      success: true,
      data: cost
    });
  } catch (error) {
    next(error);
  }
});

// Get cost category list
router.get('/categories', authenticate, async (req, res, next) => {
  try {
    const categories = db.prepare(`
      SELECT DISTINCT condition_category as category,
             COUNT(*) as count,
             AVG(private_hospital_cost) as avg_cost
      FROM medical_costs
      GROUP BY condition_category
      ORDER BY category
    `).all();

    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    next(error);
  }
});

// Get cost statistics data
router.get('/stats', authenticate, async (req, res, next) => {
  try {
    const stats = db.prepare(`
      SELECT
        COUNT(*) as total_records,
        AVG(private_hospital_cost) as avg_private_cost,
        MAX(private_hospital_cost) as max_private_cost,
        MIN(private_hospital_cost) as min_private_cost,
        AVG(out_of_pocket_with_insurance) as avg_out_of_pocket_with_insurance,
        AVG(out_of_pocket_without_insurance) as avg_out_of_pocket_without_insurance
      FROM medical_costs
      WHERE private_hospital_cost > 0
    `).get();

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    next(error);
  }
});

// Compare insurance value (show cost comparison with vs without insurance)
router.get('/insurance-value', authenticate, async (req, res, next) => {
  try {
    const comparison = db.prepare(`
      SELECT
        condition_name,
        condition_category,
        private_hospital_cost,
        out_of_pocket_without_insurance,
        out_of_pocket_with_insurance,
        (out_of_pocket_without_insurance - out_of_pocket_with_insurance) as savings_with_insurance
      FROM medical_costs
      WHERE private_hospital_cost > 0
      ORDER BY savings_with_insurance DESC
      LIMIT 10
    `).all();

    res.json({
      success: true,
      data: comparison
    });
  } catch (error) {
    next(error);
  }
});

export default router;

