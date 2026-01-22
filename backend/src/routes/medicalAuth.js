import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db/database.js';
import { config } from '../config.js';
import { AppError } from '../middleware/errorHandler.js';

const router = express.Router();

// Medical staff registration
router.post('/register', async (req, res, next) => {
  try {
    const { username, password, organization, email } = req.body;

    // Validate input
    if (!username || !password || !organization) {
      throw new AppError('Username, password, and organization name cannot be empty', 400);
    }

    // Check if user already exists
    const existingMedicalStaff = db.prepare('SELECT id FROM medical_staff WHERE username = ?').get(username);
    if (existingMedicalStaff) {
      throw new AppError('Username already exists', 409);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create medical staff account
    const result = db.prepare('INSERT INTO medical_staff (username, password_hash, organization, email) VALUES (?, ?, ?, ?)')
      .run(username, hashedPassword, organization, email || null);

    // Generate JWT token
    const token = jwt.sign(
      { id: result.lastInsertRowid, username, type: 'medical' },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    res.status(201).json({
      success: true,
      data: {
        token,
        medicalStaff: {
          id: result.lastInsertRowid,
          username,
          organization,
          email
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// Medical staff login
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      throw new AppError('Username and password cannot be empty', 400);
    }

    // Find medical staff
    const medicalStaff = db.prepare('SELECT * FROM medical_staff WHERE username = ?').get(username);
    if (!medicalStaff) {
      throw new AppError('Invalid username or password', 401);
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, medicalStaff.password_hash);
    if (!isPasswordValid) {
      throw new AppError('Invalid username or password', 401);
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: medicalStaff.id, username: medicalStaff.username, type: 'medical' },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );

    res.json({
      success: true,
      data: {
        token,
        medicalStaff: {
          id: medicalStaff.id,
          username: medicalStaff.username,
          organization: medicalStaff.organization,
          email: medicalStaff.email
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
