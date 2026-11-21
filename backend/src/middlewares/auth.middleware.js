const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const AppError = require('../utils/appError');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError(401, 'Authentication token is required', 'UNAUTHORIZED'));
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret');

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, name: true, email: true, role: true, is_active: true }
    });

    if (!user || !user.is_active) {
      return next(new AppError(401, 'User account is inactive or not found', 'UNAUTHORIZED'));
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError(401, 'Token has expired', 'TOKEN_EXPIRED'));
    }
    return next(new AppError(401, 'Invalid authentication token', 'INVALID_TOKEN'));
  }
};

const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }
  return authenticate(req, res, next);
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
  }
  if (!roles.includes(req.user.role)) {
    return next(new AppError(403, 'Insufficient permissions for this action', 'FORBIDDEN'));
  }
  next();
};

module.exports = { authenticate, optionalAuth, authorize };
