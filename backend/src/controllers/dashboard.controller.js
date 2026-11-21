const prisma = require('../config/prisma');

const getDashboard = async (req, res, next) => {
  try {
    const { facility_id } = req.query;
    const batchWhere = facility_id ? { facility_id } : {};

    const latestRun = await prisma.optimizationRun.findFirst({
      where: facility_id ? { batch: { facility_id } } : {},
      include: {
        batch: { include: { facility: true } },
        allocations: { include: { route: true, material: true } }
      },
      orderBy: { created_at: 'desc' }
    });

    const recentRuns = await prisma.optimizationRun.findMany({
      where: facility_id ? { batch: { facility_id } } : {},
      include: { batch: true },
      orderBy: { created_at: 'desc' },
      take: 5
    });

    const latestBatch = await prisma.wasteIntakeBatch.findFirst({
      where: batchWhere,
      include: {
        items: { include: { material: true } }
      },
      orderBy: [{ intake_date: 'desc' }, { created_at: 'desc' }]
    });

    const routes = await prisma.treatmentRoute.findMany({
      where: facility_id ? { facility_id, is_active: true } : { is_active: true }
    });

    const routeUsageMap = {};
    if (latestRun?.allocations) {
      for (const alloc of latestRun.allocations) {
        routeUsageMap[alloc.route_id] = (routeUsageMap[alloc.route_id] || 0) + Number(alloc.allocated_kg);
      }
    }

    const routeUtilization = routes.map((r) => {
      const usedKg = Number((routeUsageMap[r.id] || 0).toFixed(2));
      const capacityKg = Number(r.capacity_kg);
      return {
        route_id: r.id,
        route_name: r.name,
        period_key: r.period_key,
        used_kg: usedKg,
        capacity_kg: capacityKg,
        utilization_rate: capacityKg > 0 ? Number((usedKg / capacityKg).toFixed(4)) : 0
      };
    });

    const wasteDistribution = (latestBatch?.items || []).map((item) => ({
      material_id: item.material_id,
      material_name: item.material?.name || 'Unknown',
      quantity_kg: Number(item.quantity_kg)
    }));

    res.json({
      success: true,
      data: {
        data_source: latestRun?.batch?.data_source || latestBatch?.data_source || 'synthetic',
        kpis: latestRun?.metrics || null,
        baseline_kpis: latestRun?.baseline_metrics || null,
        latest_run_status: latestRun?.status || null,
        latest_run_id: latestRun?.id || null,
        waste_distribution: wasteDistribution,
        route_utilization: routeUtilization,
        recent_runs: recentRuns.map((r) => ({
          run_id: r.id,
          batch_id: r.batch_id,
          batch_code: r.batch?.batch_code,
          status: r.status,
          data_source: r.batch?.data_source,
          created_at: r.created_at
        }))
      }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboard };
