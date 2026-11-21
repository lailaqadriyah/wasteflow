const prisma = require('../config/prisma');
const { runOptimization: callMlOptimizer } = require('../services/mlClient.service');
const AppError = require('../utils/appError');

const runOptimization = async (req, res, next) => {
  try {
    const { batch_id, weights } = req.body;

    const batch = await prisma.wasteIntakeBatch.findUnique({
      where: { id: batch_id },
      include: {
        facility: true,
        items: { include: { material: true } }
      }
    });

    if (!batch) {
      return next(new AppError(404, 'Intake batch not found', 'NOT_FOUND'));
    }
    if (!batch.items || batch.items.length === 0) {
      return next(new AppError(422, 'Intake batch has no material items', 'EMPTY_BATCH'));
    }

    const routes = await prisma.treatmentRoute.findMany({
      where: { facility_id: batch.facility_id, is_active: true },
      include: { materialProfiles: true }
    });

    if (routes.length === 0) {
      return next(new AppError(422, 'No active treatment routes configured for this facility', 'NO_ACTIVE_ROUTES'));
    }

    const profiles = [];
    for (const r of routes) {
      for (const p of r.materialProfiles || []) {
        profiles.push({
          route_id: r.id,
          material_id: p.material_id,
          is_compatible: Boolean(p.is_compatible),
          cost_per_kg: Number(p.cost_per_kg),
          recovery_yield: Number(p.recovery_yield),
          residual_yield: Number(p.residual_yield)
        });
      }
    }

    const inputSnapshot = {
      batch_id: batch.id,
      batch_code: batch.batch_code,
      facility_id: batch.facility_id,
      facility_name: batch.facility?.name,
      intake_date: batch.intake_date,
      data_source: batch.data_source,
      weights,
      items: batch.items.map((i) => ({
        material_id: i.material_id,
        material_name: i.material?.name,
        quantity_kg: Number(i.quantity_kg)
      })),
      routes: routes.map((r) => ({
        route_id: r.id,
        route_name: r.name,
        capacity_kg: Number(r.capacity_kg),
        period_key: r.period_key
      })),
      profiles
    };

    const mlResult = await callMlOptimizer(inputSnapshot);

    const run = await prisma.optimizationRun.create({
      data: {
        batch_id: batch.id,
        created_by: req.user?.id || null,
        status: mlResult.solver_status || 'error',
        weights,
        metrics: mlResult.metrics || null,
        baseline_metrics: mlResult.baseline_metrics || null,
        validation_summary: mlResult.validation || null,
        input_snapshot: inputSnapshot,
        result_snapshot: mlResult,
        solver_version: mlResult.solver_version || null,
        runtime_ms: mlResult.runtime_ms || null,
        error_message: mlResult.error_message || null,
        allocations:
          Array.isArray(mlResult.allocations) && mlResult.allocations.length > 0
            ? {
                create: mlResult.allocations.map((a) => ({
                  material_id: a.material_id,
                  route_id: a.route_id,
                  allocated_kg: Number(a.allocated_kg),
                  parameter_snapshot: a.parameter_snapshot || {}
                }))
              }
            : undefined
      }
    });

    res.status(201).json({
      success: true,
      data: {
        run_id: run.id,
        batch_id: run.batch_id,
        solver_status: run.status,
        weights: run.weights,
        metrics: run.metrics,
        baseline_metrics: run.baseline_metrics,
        allocations: mlResult.allocations || [],
        validation: run.validation_summary,
        data_source: batch.data_source,
        error_message: run.error_message
      }
    });
  } catch (err) {
    next(err);
  }
};

const getRuns = async (req, res, next) => {
  try {
    const where = {};
    if (req.query.batch_id) where.batch_id = req.query.batch_id;
    if (req.query.status) where.status = req.query.status;

    const runs = await prisma.optimizationRun.findMany({
      where,
      include: {
        batch: {
          select: {
            id: true,
            batch_code: true,
            intake_date: true,
            data_source: true,
            facility_id: true
          }
        }
      },
      orderBy: { created_at: 'desc' }
    });

    res.json({ success: true, data: runs });
  } catch (err) {
    next(err);
  }
};

const getRunById = async (req, res, next) => {
  try {
    const run = await prisma.optimizationRun.findUnique({
      where: { id: req.params.id },
      include: {
        batch: {
          include: { facility: { select: { id: true, name: true } } }
        },
        allocations: {
          include: {
            material: { select: { id: true, name: true, unit: true } },
            route: { select: { id: true, name: true, capacity_kg: true, period_key: true } }
          }
        }
      }
    });

    if (!run) {
      return next(new AppError(404, 'Optimization run not found', 'NOT_FOUND'));
    }

    res.json({ success: true, data: run });
  } catch (err) {
    next(err);
  }
};

const validateBatchFeasibility = async (req, res, next) => {
  try {
    const { batch_id } = req.params;
    const batch = await prisma.wasteIntakeBatch.findUnique({
      where: { id: batch_id },
      include: {
        facility: true,
        items: { include: { material: true } }
      }
    });

    if (!batch) {
      return next(new AppError(404, 'Intake batch not found', 'NOT_FOUND'));
    }

    const routes = await prisma.treatmentRoute.findMany({
      where: { facility_id: batch.facility_id, is_active: true },
      include: { materialProfiles: true }
    });

    const issues = [];
    const totalIntakeKg = (batch.items || []).reduce((s, i) => s + Number(i.quantity_kg), 0);
    const totalActiveCapacityKg = routes.reduce((s, r) => s + Number(r.capacity_kg), 0);
    const periods = new Set(routes.map((r) => r.period_key));

    const hasIntake = Boolean(batch.items && batch.items.length > 0 && totalIntakeKg > 0);
    if (!hasIntake) {
      issues.push({
        kind: 'empty_intake',
        title: 'Batch intake kosong',
        detail: 'Tambahkan minimal satu material dengan berat > 0 kg.'
      });
    }

    if (routes.length === 0) {
      issues.push({
        kind: 'no_routes',
        title: 'Tidak ada rute pengolahan aktif',
        detail: 'Aktifkan atau tambahkan minimal satu rute pengolahan pada fasilitas ini.'
      });
    }

    if (periods.size > 1) {
      issues.push({
        kind: 'period',
        title: 'Periode kapasitas rute tidak seragam',
        detail: `Ditemukan periode berbeda (${Array.from(periods).join(', ')}). Samakan period_key seluruh rute aktif.`
      });
    }

    let allCompatible = true;
    let yieldValid = true;
    for (const item of batch.items || []) {
      const compatibleRoutes = routes.filter((r) =>
        (r.materialProfiles || []).some((p) => p.material_id === item.material_id && p.is_compatible)
      );
      if (compatibleRoutes.length === 0) {
        allCompatible = false;
        issues.push({
          kind: 'compatibility',
          title: `Material "${item.material?.name || item.material_id}" belum memiliki rute kompatibel`,
          detail: 'Tandai minimal satu rute aktif sebagai kompatibel untuk material ini.'
        });
      } else {
        const capForMat = compatibleRoutes.reduce((s, r) => s + Number(r.capacity_kg), 0);
        if (Number(item.quantity_kg) > capForMat) {
          issues.push({
            kind: 'capacity',
            title: `Kapasitas rute kompatibel untuk "${item.material?.name}" tidak mencukupi`,
            detail: `Intake ${Number(item.quantity_kg)} kg melebihi total kapasitas kompatibel ${capForMat} kg.`
          });
        }
      }
    }

    for (const r of routes) {
      for (const p of r.materialProfiles || []) {
        if (Number(p.recovery_yield) + Number(p.residual_yield) > 1 + 1e-6) {
          yieldValid = false;
          issues.push({
            kind: 'yield',
            title: `Yield tidak valid pada rute "${r.name}"`,
            detail: 'recovery_yield + residual_yield harus <= 1 (100%).'
          });
        }
      }
    }

    if (totalIntakeKg > totalActiveCapacityKg && routes.length > 0) {
      issues.push({
        kind: 'capacity',
        title: 'Total intake melebihi total kapasitas fasilitas',
        detail: `Total intake ${totalIntakeKg} kg melebihi total kapasitas aktif ${totalActiveCapacityKg} kg.`
      });
    }

    res.json({
      success: true,
      data: {
        batch_id: batch.id,
        ready: issues.length === 0,
        checks: {
          has_intake: hasIntake,
          has_active_routes: routes.length > 0,
          compatible_routes: allCompatible,
          capacity_sufficient: totalIntakeKg <= totalActiveCapacityKg,
          yield_valid: yieldValid,
          period_consistent: periods.size <= 1
        },
        summary: {
          total_intake_kg: totalIntakeKg,
          total_active_capacity_kg: totalActiveCapacityKg,
          active_routes_count: routes.length
        },
        issues
      }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { runOptimization, getRuns, getRunById, validateBatchFeasibility };
