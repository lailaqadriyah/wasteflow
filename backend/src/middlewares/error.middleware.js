const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let code = err.code || 'INTERNAL_ERROR';

  // Prisma Client Known Request Errors
  if (err.code === 'P2002') {
    statusCode = 409;
    code = 'CONFLICT';
    message = 'Duplicate resource conflict';
  } else if (err.code === 'P2003') {
    statusCode = 400;
    code = 'INVALID_REFERENCE';
    message = 'Referenced resource does not exist or is still in use';
  } else if (err.code === 'P2025') {
    statusCode = 404;
    code = 'NOT_FOUND';
    message = 'Requested record not found';
  }

  if (statusCode >= 500 && process.env.NODE_ENV === 'production') {
    message = 'Internal Server Error';
  }

  res.status(statusCode).json({
    success: false,
    code,
    message
  });
};

module.exports = { errorHandler };
