const prisma = require('../config/prisma');
const AppError = require('../utils/appError');

const getFacilities = async (req, res, next) => {
  try {
    const facilities = await prisma.facility.findMany({ orderBy: { name: 'asc' } });
    res.json({ success: true, data: facilities });
  } catch (err) {
    next(err);
  }
};

const getMaterials = async (req, res, next) => {
  try {
    const materials = await prisma.materialType.findMany({ orderBy: { name: 'asc' } });
    res.json({ success: true, data: materials });
  } catch (err) {
    next(err);
  }
};

const createMaterial = async (req, res, next) => {
  try {
    const material = await prisma.materialType.create({ data: req.body });
    res.status(201).json({ success: true, data: material });
  } catch (err) {
    next(err);
  }
};

const updateMaterial = async (req, res, next) => {
  try {
    const existing = await prisma.materialType.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'Material not found', 'NOT_FOUND'));
    }
    const material = await prisma.materialType.update({
      where: { id: req.params.id },
      data: req.body
    });
    res.json({ success: true, data: material });
  } catch (err) {
    next(err);
  }
};

const deleteMaterial = async (req, res, next) => {
  try {
    const existing = await prisma.materialType.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return next(new AppError(404, 'Material not found', 'NOT_FOUND'));
    }
    await prisma.materialType.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Material deleted' });
  } catch (err) {
    next(err);
  }
};

const getRoutes = async (req, res, next) => {
  try {
    const where = req.query.facility_id ? { facility_id: req.query.facility_id } : {};
    const routes = await prisma.treatmentRoute.findMany({
      where,
      include: {
        facility: { select: { id: true, name: true } },
        materialProfiles: {
          include: { material: { select: { id: true, name: true, unit: true } } }
        }
      },
      orderBy: { name: 'asc' }
    });
    res.json({ success: true, data: routes });
  } catch (err) {
    next(err);
  }
};

const createRoute = async (req, res, next) => {
  try {
    const { profiles, ...routeData } = req.body;
    const facility = await prisma.facility.findUnique({ where: { id: routeData.facility_id } });
    if (!facility) {
      return next(new AppError(404, 'Facility not found', 'NOT_FOUND'));
    }

    const created = await prisma.treatmentRoute.create({
      data: {
        ...routeData,
        materialProfiles:
          Array.isArray(profiles) && profiles.length > 0
            ? { create: profiles }
            : undefined
      },
      include: {
        materialProfiles: {
          include: { material: { select: { id: true, name: true, unit: true } } }
        }
      }
    });

    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
};

const updateRoute = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { profiles, ...routeData } = req.body;

    const existingRoute = await prisma.treatmentRoute.findUnique({ where: { id } });
    if (!existingRoute) {
      return next(new AppError(404, 'Treatment route not found', 'NOT_FOUND'));
    }

    await prisma.$transaction(async (tx) => {
      if (Object.keys(routeData).length > 0) {
        await tx.treatmentRoute.update({
          where: { id },
          data: routeData
        });
      }

      if (Array.isArray(profiles)) {
        for (const p of profiles) {
          await tx.routeMaterialProfile.upsert({
            where: {
              route_id_material_id: {
                route_id: id,
                material_id: p.material_id
              }
            },
            update: p,
            create: { ...p, route_id: id }
          });
        }
      }
    });

    const updated = await prisma.treatmentRoute.findUnique({
      where: { id },
      include: {
        materialProfiles: {
          include: { material: { select: { id: true, name: true, unit: true } } }
        }
      }
    });

    res.json({ success: true, data: updated });
  } catch (err) {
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
