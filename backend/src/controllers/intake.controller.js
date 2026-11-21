const prisma = require('../config/prisma');
const AppError = require('../utils/appError');

const getIntakes = async (req, res, next) => {
  try {
    const where = {};
    if (req.query.facility_id) where.facility_id = req.query.facility_id;
    if (req.query.data_source) where.data_source = req.query.data_source;
    if (req.query.intake_date) where.intake_date = req.query.intake_date;

    const batches = await prisma.wasteIntakeBatch.findMany({
      where,
      include: {
        facility: { select: { id: true, name: true } },
        items: {
          include: { material: { select: { id: true, name: true, unit: true } } }
        }
      },
      orderBy: [{ intake_date: 'desc' }, { created_at: 'desc' }]
    });

    const formatted = batches.map((b) => ({
      ...b,
      total_weight_kg: (b.items || []).reduce((sum, item) => sum + Number(item.quantity_kg), 0)
    }));

    res.json({ success: true, data: formatted });
  } catch (err) {
    next(err);
  }
};

const getIntakeById = async (req, res, next) => {
  try {
    const batch = await prisma.wasteIntakeBatch.findUnique({
      where: { id: req.params.id },
      include: {
        facility: { select: { id: true, name: true, location: true } },
        items: {
          include: { material: { select: { id: true, name: true, unit: true } } }
        }
      }
    });

    if (!batch) {
      return next(new AppError(404, 'Intake batch not found', 'NOT_FOUND'));
    }

    res.json({
      success: true,
      data: {
        ...batch,
        total_weight_kg: (batch.items || []).reduce((sum, item) => sum + Number(item.quantity_kg), 0)
      }
    });
  } catch (err) {
    next(err);
  }
};

const createIntake = async (req, res, next) => {
  try {
    const { facility_id, batch_code, intake_date, data_source, notes, items } = req.body;

    const facility = await prisma.facility.findUnique({ where: { id: facility_id } });
    if (!facility) {
      return next(new AppError(404, 'Facility not found', 'NOT_FOUND'));
    }

    const mergedMap = new Map();
    for (const item of items) {
      mergedMap.set(
        item.material_id,
        (mergedMap.get(item.material_id) || 0) + Number(item.quantity_kg)
      );
    }

    const generatedCode = batch_code || `WF-${Date.now().toString().slice(-6)}`;

    const created = await prisma.wasteIntakeBatch.create({
      data: {
        facility_id,
        created_by: req.user?.id || null,
        batch_code: generatedCode,
        intake_date,
        data_source,
        notes: notes || null,
        items: {
          create: Array.from(mergedMap.entries()).map(([material_id, quantity_kg]) => ({
            material_id,
            quantity_kg
          }))
        }
      },
      include: {
        items: {
          include: { material: { select: { id: true, name: true, unit: true } } }
        }
      }
    });

    res.status(201).json({
      success: true,
      data: {
        ...created,
        total_weight_kg: (created.items || []).reduce((sum, item) => sum + Number(item.quantity_kg), 0)
      }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getIntakes, getIntakeById, createIntake };
