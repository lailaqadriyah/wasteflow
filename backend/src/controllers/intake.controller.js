const {
  sequelize,
  Facility,
  MaterialType,
  WasteIntakeBatch,
  WasteIntakeItem
} = require('../models');
const AppError = require('../utils/appError');

const getIntakes = async (req, res, next) => {
  try {
    const where = {};
    if (req.query.facility_id) where.facility_id = req.query.facility_id;
    if (req.query.data_source) where.data_source = req.query.data_source;
    if (req.query.intake_date) where.intake_date = req.query.intake_date;

    const batches = await WasteIntakeBatch.findAll({
      where,
      include: [
        { model: Facility, as: 'facility', attributes: ['id', 'name'] },
        {
          model: WasteIntakeItem,
          as: 'items',
          include: [{ model: MaterialType, as: 'material', attributes: ['id', 'name', 'unit'] }]
        }
      ],
      order: [['intake_date', 'DESC'], ['created_at', 'DESC']]
    });

    const formatted = batches.map((b) => {
      const json = b.toJSON();
      json.total_weight_kg = json.items.reduce((sum, item) => sum + Number(item.quantity_kg), 0);
      return json;
    });

    res.json({ success: true, data: formatted });
  } catch (err) {
    next(err);
  }
};

const getIntakeById = async (req, res, next) => {
  try {
    const batch = await WasteIntakeBatch.findByPk(req.params.id, {
      include: [
        { model: Facility, as: 'facility', attributes: ['id', 'name', 'location'] },
        {
          model: WasteIntakeItem,
          as: 'items',
          include: [{ model: MaterialType, as: 'material', attributes: ['id', 'name', 'unit'] }]
        }
      ]
    });

    if (!batch) {
      return next(new AppError(404, 'Intake batch not found', 'NOT_FOUND'));
    }

    const json = batch.toJSON();
    json.total_weight_kg = json.items.reduce((sum, item) => sum + Number(item.quantity_kg), 0);
    res.json({ success: true, data: json });
  } catch (err) {
    next(err);
  }
};

const createIntake = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const { facility_id, batch_code, intake_date, data_source, notes, items } = req.body;

    const facility = await Facility.findByPk(facility_id, { transaction: t });
    if (!facility) {
      await t.rollback();
      return next(new AppError(404, 'Facility not found', 'NOT_FOUND'));
    }

    // Merge duplicate material_id entries cleanly
    const mergedMap = new Map();
    for (const item of items) {
      mergedMap.set(
        item.material_id,
        (mergedMap.get(item.material_id) || 0) + Number(item.quantity_kg)
      );
    }

    const generatedCode =
      batch_code || `WF-${Date.now().toString().slice(-6)}`;

    const batch = await WasteIntakeBatch.create(
      {
        facility_id,
        created_by: req.user?.id || null,
        batch_code: generatedCode,
        intake_date,
        data_source,
        notes: notes || null
      },
      { transaction: t }
    );

    const itemRows = Array.from(mergedMap.entries()).map(([material_id, quantity_kg]) => ({
      batch_id: batch.id,
      material_id,
      quantity_kg
    }));

    await WasteIntakeItem.bulkCreate(itemRows, { transaction: t });
    await t.commit();

    const created = await WasteIntakeBatch.findByPk(batch.id, {
      include: [
        {
          model: WasteIntakeItem,
          as: 'items',
          include: [{ model: MaterialType, as: 'material', attributes: ['id', 'name', 'unit'] }]
        }
      ]
    });

    const json = created.toJSON();
    json.total_weight_kg = json.items.reduce((sum, item) => sum + Number(item.quantity_kg), 0);
    res.status(201).json({ success: true, data: json });
  } catch (err) {
    await t.rollback();
    next(err);
  }
};

module.exports = { getIntakes, getIntakeById, createIntake };
