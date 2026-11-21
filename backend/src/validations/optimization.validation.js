const Joi = require('joi');

const runOptimizationSchema = Joi.object({
  batch_id: Joi.string().uuid().required(),
  weights: Joi.object({
    cost: Joi.number().min(0).max(1).required(),
    recovery: Joi.number().min(0).max(1).required(),
    residual: Joi.number().min(0).max(1).required()
  })
    .required()
    .custom((value, helpers) => {
      const sum = value.cost + value.recovery + value.residual;
      if (Math.abs(sum - 1) > 0.01) {
        return helpers.message('weights (cost + recovery + residual) must sum to 1');
      }
      return value;
    })
});

const runAiAnalysisSchema = Joi.object({
  analysis_type: Joi.string().valid('full').default('full')
});

module.exports = { runOptimizationSchema, runAiAnalysisSchema };
