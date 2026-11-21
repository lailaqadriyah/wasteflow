const Joi = require('joi');

const createIntakeSchema = Joi.object({
  facility_id: Joi.string().uuid().required(),
  batch_code: Joi.string().trim().max(50).optional(),
  intake_date: Joi.string().isoDate().required(),
  data_source: Joi.string().valid('synthetic', 'field').required(),
  notes: Joi.string().allow('', null).optional(),
  items: Joi.array()
    .items(
      Joi.object({
        material_id: Joi.string().uuid().required(),
        quantity_kg: Joi.number().positive().required()
      })
    )
    .min(1)
    .required()
});

module.exports = { createIntakeSchema };
