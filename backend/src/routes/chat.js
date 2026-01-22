import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { createAgent } from '../agent/insuranceAgent.js';
import db from '../db/database.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Chat interface
router.post('/', authenticate, async (req, res, next) => {
  try {
    const { message, sessionId } = req.body;
    const userId = req.user.id;

    // Generate or use existing session ID
    const currentSessionId = sessionId || uuidv4();

    // Save user message to database
    db.prepare('INSERT INTO conversations (user_id, session_id, role, content) VALUES (?, ?, ?, ?)')
      .run(userId, currentSessionId, 'user', message);

    // Construct input with conversation history to enhance multi-turn memory and reference resolution
    const history = db.prepare(`
      SELECT role, content, created_at
      FROM conversations
      WHERE user_id = ? AND session_id = ?
      ORDER BY created_at ASC
      LIMIT 12
    `).all(userId, currentSessionId);

    let inputWithHistory = message;
    if (history.length > 1) {
      const recentHistory = history.slice(Math.max(0, history.length - 7), -1);
      const historyText = recentHistory
        .map(h => `${h.role === 'user' ? 'User' : 'AI Assistant'}: ${h.content}`)
        .join('\n\n');
      inputWithHistory = `[Previous Conversation History]\n${historyText}\n\n[Current Question]\n${message}`;
    }

    // Create Agent and process message (pass userId and sessionId)
    const agent = await createAgent(userId, currentSessionId);
    const response = await agent.invoke({ input: inputWithHistory });

    // Save AI response to database
    db.prepare('INSERT INTO conversations (user_id, session_id, role, content) VALUES (?, ?, ?, ?)')
      .run(userId, currentSessionId, 'assistant', response.output);

    res.json({ success: true, data: { message: response.output, sessionId: currentSessionId } });
  } catch (error) {
    console.error('Chat error:', error);
    next(error);
  }
});

// Get conversation history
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

// Get all session list
router.get('/sessions', authenticate, async (req, res, next) => {
  try {
    const userId = req.user.id;

    const sessions = db.prepare(`
      SELECT
        session_id,
        MAX(created_at) as last_message_at,
        COUNT(*) as message_count
      FROM conversations
      WHERE user_id = ?
      GROUP BY session_id
      ORDER BY last_message_at DESC
    `).all(userId);

    res.json({ success: true, data: sessions });
  } catch (error) {
    next(error);
  }
});

export default router;

