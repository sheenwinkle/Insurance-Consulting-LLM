import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { AppError } from './errorHandler.js';

// JWT authentication middleware
export function authenticate(req, res, next) {
  try {
    // Read token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Missing Authorization header or Bearer token', 401);
    }

    const token = authHeader.substring(7); // remove 'Bearer ' prefix

    // Verify token
    const decoded = jwt.verify(token, config.jwt.secret);

    // Attach user info to request
    req.user = decoded;

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      next(new AppError('Invalid authentication token', 401));
    } else if (error.name === 'TokenExpiredError') {
      next(new AppError('Authentication token has expired', 401));
    } else {
      next(error);
    }
  }
}

