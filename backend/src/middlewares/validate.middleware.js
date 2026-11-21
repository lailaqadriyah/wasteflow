const AppError = require('../utils/appError');

const validate = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source], {
    abortEarly: false,
    stripUnknown: true
  });

  if (error) {
    const details = error.details.map((d) => d.message).join('; ');
    return next(new AppError(400, details, 'VALIDATION_ERROR'));
  }

  req[source] = value;
  next();
};

module.exports = validate;
