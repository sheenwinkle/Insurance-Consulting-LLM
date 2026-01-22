import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { AppError } from './errorHandler.js';

export const authenticateMedical = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Missing Authorization header or Bearer token', 401));
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    if (decoded.type !== 'medical') {
      return next(new AppError('Forbidden: not a medical staff token', 403));
    }
    req.user = decoded; // Attach medical staff info to request
    next();
  } catch (error) {
    return next(new AppError('Invalid or expired token', 401));
  }
};

