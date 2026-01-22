import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { AppError } from './errorHandler.js';

// Insurance provider JWT authentication middleware
export function authenticateProvider(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Missing Authorization header or Bearer token', 401);
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, config.jwt.secret);

    // Must be provider type
    if (decoded.type !== 'provider') {
      throw new AppError('Forbidden: not an insurance provider token', 403);
    }

    req.provider = decoded;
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

