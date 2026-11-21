const {
  sequelize,
  Facility,
  MaterialType,
  TreatmentRoute,
  RouteMaterialProfile
} = require('../models');
const AppError = require('../utils/appError');

const getFacilities = async (req, res, next) => {
  try {
    const facilities = await Facility.findAll({ order: [['name', 'ASC']] });
    res.json({ success: true, data: facilities });
  } catch (err) {
    next(err);
  }
};

const getMaterials = async (req, res, next) => {
  try {
    const materials = await MaterialType.findAll({ order: [['name', 'ASC']] });
    res.json({ success: true, data: materials });
  } catch (err) {
    next(err);
  }
};

const createMaterial = async (req, res, next) => {
  try {
    const material = await MaterialType.create(req.body);
    res.status(201).json({ success: true, data: material });
  } catch (err) {
    next(err);
  }
};

const updateMaterial = async (req, res, next) => {
  try {
    const material = await MaterialType.findByPk(req.params.id);
    if (!material) {
      return next(new AppError(404, 'Material not found', 'NOT_FOUND'));
    }
    await material.update(req.body);
    res.json({ success: true, data: material });
  } catch (err) {
    next(err);
  }
};

const deleteMaterial = async (req, res, next) => {
  try {
    const material = await MaterialType.findByPk(req.params.id);
    if (!material) {
      return next(new AppError(404, 'Material not found', 'NOT_FOUND'));
    }
    await material.destroy();
    res.json({ success: true, message: 'Material deleted' });
  } catch (err) {
    next(err);
  }
};

const getRoutes = async (req, res, next) => {
  try {
    const where = {};
    if (req.query.facility_id) where.facility_id = req.query.facility_id;

    const routes = await TreatmentRoute.findAll({
      where,
      include: [
        { model: Facility, as: 'facility', attributes: ['id', 'name'] },
        {
          model: RouteMaterialProfile,
          as: 'materialProfiles',
          include: [{ model: MaterialType, as: 'material', attributes: ['id', 'name', 'unit'] }]
        }
      ],
      order: [['name', 'ASC']]
    });

    res.json({ success: true, data: routes });
  } catch (err) {
    next(err);
  }
};

const createRoute = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const { profiles, ...routeData } = req.body;
    const facility = await Facility.findByPk(routeData.facility_id, { transaction: t });
    if (!facility) {
      await t.rollback();
      return next(new AppError(404, 'Facility not found', 'NOT_FOUND'));
    }

    const route = await TreatmentRoute.create(routeData, { transaction: t });

    if (Array.isArray(profiles) && profiles.length > 0) {
      await RouteMaterialProfile.bulkCreate(
        profiles.map((p) => ({ ...p, route_id: route.id })),
        { transaction: t }
      );
    }

    await t.commit();
    const created = await TreatmentRoute.findByPk(route.id, {
      include: [{ model: RouteMaterialProfile, as: 'materialProfiles' }]
    });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    await t.rollback();
    next(err);
  }
};

const updateRoute = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const { id } = req.params;
    const { profiles, ...routeData } = req.body;

    const route = await TreatmentRoute.findByPk(id, { transaction: t });
    if (!route) {
      await t.rollback();
      return next(new AppError(404, 'Treatment route not found', 'NOT_FOUND'));
    }

    await route.update(routeData, { transaction: t });

    if (Array.isArray(profiles)) {
      for (const p of profiles) {
        const existing = await RouteMaterialProfile.findOne({
          where: { route_id: route.id, material_id: p.material_id },
          transaction: t
        });
        if (existing) {
          await existing.update(p, { transaction: t });
        } else {
          await RouteMaterialProfile.create({ ...p, route_id: route.id }, { transaction: t });
        }
      }
    }

    await t.commit();
    const updated = await TreatmentRoute.findByPk(route.id, {
      include: [
        {
          model: RouteMaterialProfile,
          as: 'materialProfiles',
          include: [{ model: MaterialType, as: 'material', attributes: ['id', 'name', 'unit'] }]
        }
      ]
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    await t.rollback();
    next(err);
  }
};

module.exports = {
  getFacilities,
  getMaterials,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  getRoutes,
  createRoute,
  updateRoute
};
