const Joi = require('joi');

const materialProfileItemSchema = Joi.object({
  material_id: Joi.string().uuid().required(),
  is_compatible: Joi.boolean().required(),
  cost_per_kg: Joi.number().min(0).required(),
  recovery_yield: Joi.number().min(0).max(1).required(),
  residual_yield: Joi.number().min(0).max(1).required()
}).custom((value, helpers) => {
  if (value.recovery_yield + value.residual_yield > 1 + 1e-6) {
    return helpers.message('recovery_yield + residual_yield must be <= 1');
  }
  return value;
});

const createRouteSchema = Joi.object({
  facility_id: Joi.string().uuid().required(),
  name: Joi.string().trim().min(2).max(120).required(),
  description: Joi.string().allow('', null).optional(),
  capacity_kg: Joi.number().positive().required(),
  period_key: Joi.string().valid('day', 'week', 'month').default('day'),
  is_active: Joi.boolean().default(true),
  profiles: Joi.array().items(materialProfileItemSchema).optional()
});

const updateRouteSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).optional(),
  description: Joi.string().allow('', null).optional(),
  capacity_kg: Joi.number().positive().optional(),
  period_key: Joi.string().valid('day', 'week', 'month').optional(),
  is_active: Joi.boolean().optional(),
  profiles: Joi.array().items(materialProfileItemSchema).optional()
});

const createMaterialSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  unit: Joi.string().trim().max(20).default('kg'),
  description: Joi.string().allow('', null).optional()
});

const updateMaterialSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).optional(),
  unit: Joi.string().trim().max(20).optional(),
  description: Joi.string().allow('', null).optional()
});

module.exports = { createRouteSchema, updateRouteSchema, createMaterialSchema, updateMaterialSchema };
