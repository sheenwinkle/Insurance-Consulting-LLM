import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db/database.js';
import { config } from '../config.js';
import { AppError } from '../middleware/errorHandler.js';

const router = express.Router();

// Insurance provider registration
router.post('/register', async (req, res, next) => {
  try {
    const { username, password, email, companyName } = req.body;

    // Validate input
    if (!username || !password) {
      throw new AppError('Username and password cannot be empty', 400);
    }

    // Check if user already exists
    const existingProvider = db.prepare('SELECT id FROM insurance_providers WHERE username = ?').get(username);
    if (existingProvider) {
      throw new AppError('Username already exists', 409);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create insurance provider account
    const result = db.prepare('INSERT INTO insurance_providers (username, password, email, company_name) VALUES (?, ?, ?, ?)')
      .run(username, hashedPassword, email || null, companyName || null);

    // Generate JWT token
    const token = jwt.sign(
      { id: result.lastInsertRowid, username, type: 'provider' },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    res.status(201).json({
      success: true,
      data: {
        token,
        provider: {
          id: result.lastInsertRowid,
          username,
          email,
          companyName
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// Insurance provider login
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      throw new AppError('Username and password cannot be empty', 400);
    }

    // Find insurance provider
    const provider = db.prepare('SELECT * FROM insurance_providers WHERE username = ?').get(username);
    if (!provider) {
      throw new AppError('Invalid username or password', 401);
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, provider.password);
    if (!isPasswordValid) {
      throw new AppError('Invalid username or password', 401);
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: provider.id, username: provider.username, type: 'provider' },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    res.json({
      success: true,
      data: {
        token,
        provider: {
          id: provider.id,
          username: provider.username,
          email: provider.email,
          companyName: provider.company_name
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
