import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { createCostCalculatorAgent } from '../agent/costCalculatorAgent.js';
import db from '../db/database.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

/**
 * Dedicated cost calculation chat interface
 * Features:
 * - Focus on medical cost calculation
 * - Faster response speed (fewer tools)
 * - Conversational interaction
 * - Independent session management
 */
router.post('/', authenticate, async (req, res) => {
  try {
    const { message, sessionId } = req.body;
    const userId = req.user.id;

    if (!message || message.trim() === '') {
      return res.status(400).json({
        success: false,
        error: { message: 'Message content cannot be empty' }
      });
    }

    // Generate or use existing session ID (cost calculation uses independent session)
    const currentSessionId = sessionId || `cost_${uuidv4()}`;

    // Save user message to database
    db.prepare('INSERT INTO conversations (user_id, session_id, role, content) VALUES (?, ?, ?, ?)')
      .run(userId, currentSessionId, 'user', message);

    // Create cost calculator Agent and process message
    const agent = await createCostCalculatorAgent(userId, currentSessionId);
    
    // Invoke Agent
    const response = await agent.invoke({
      input: message
    });

    // Save AI response to database
    db.prepare('INSERT INTO conversations (user_id, session_id, role, content) VALUES (?, ?, ?, ?)')
      .run(userId, currentSessionId, 'assistant', response.output);

    res.json({
      success: true,
      data: {
        message: response.output,
        sessionId: currentSessionId,
        type: 'cost_calculation',
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Cost chat error:', error);
    
    // Friendly error message
    res.status(500).json({
      success: false,
      error: {
        message: 'Sorry, an error occurred while processing your message. Please try again later.',
        detail: process.env.NODE_ENV === 'development' ? error.message : undefined
      }
    });
  }
});

/**
 * Get cost calculation conversation history
 */
router.get('/history/:sessionId', authenticate, async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    // Only get cost calculation sessions (session_id starts with cost_)
    if (!sessionId.startsWith('cost_')) {
      return res.status(400).json({
        success: false,
        error: { message: 'Invalid cost calculation session ID' }
      });
    }

    const messages = db.prepare(`
      SELECT role, content, created_at
      FROM conversations
      WHERE user_id = ? AND session_id = ?
      ORDER BY created_at ASC
    `).all(userId, sessionId);

    res.json({
      success: true,
      data: messages
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get cost calculation session list
 */
router.get('/sessions', authenticate, async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Only get cost calculation sessions
    const sessions = db.prepare(`
      SELECT
        session_id,
        MAX(created_at) as last_message_at,
        COUNT(*) as message_count
      FROM conversations
      WHERE user_id = ? AND session_id LIKE 'cost_%'
      GROUP BY session_id
      ORDER BY last_message_at DESC
      LIMIT 20
    `).all(userId);

    res.json({
      success: true,
      data: sessions
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Delete cost calculation session
 */
router.delete('/session/:sessionId', authenticate, async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const userId = req.user.id;

    if (!sessionId.startsWith('cost_')) {
      return res.status(400).json({
        success: false,
        error: { message: 'Invalid cost calculation session ID' }
      });
    }

    const result = db.prepare(`
      DELETE FROM conversations
      WHERE user_id = ? AND session_id = ?
    `).run(userId, sessionId);

    res.json({
      success: true,
      data: {
        deleted: result.changes,
        message: 'Session deleted successfully'
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Get quick question suggestions for cost calculation
 */
router.get('/quick-questions', authenticate, async (req, res, next) => {
  try {
    res.json({
      success: true,
      data: {
        categories: [
          {
            name: 'Common Surgeries',
            questions: [
              'How much does appendix surgery cost?',
              'What is the cost of cataract surgery?',
              'How much for knee surgery?'
            ]
          },
          {
            name: 'Maternity',
            questions: [
              'How much does normal childbirth cost?',
              'What is the cost of a caesarean section?',
              'How much for one IVF cycle?'
            ]
          },
          {
            name: 'Dental Treatment',
            questions: [
              'How much does tooth extraction cost?',
              'What is the cost of dental implant?',
              'How much for orthodontics?'
            ]
          },
          {
            name: 'Major Procedures',
            questions: [
              'Cost of heart stent surgery?',
              'How much does chemotherapy cost?',
              'How much for spinal surgery?'
            ]
          },
          {
            name: 'Insurance Comparison',
            questions: [
              'How much can I save with insurance?',
              'What is the difference between public and private hospitals?',
              'Compare costs with and without insurance'
            ]
          }
        ]
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;

