const prisma = require('../config/prisma');
const { runAiAnalysis: callMlAi } = require('../services/mlClient.service');
const AppError = require('../utils/appError');

const requestAnalysis = async (req, res, next) => {
  try {
    const { id: runId } = req.params;

    const run = await prisma.optimizationRun.findUnique({
      where: { id: runId },
      include: {
        batch: { include: { facility: true } },
        allocations: { include: { material: true, route: true } }
      }
    });

    if (!run) {
      return next(new AppError(404, 'Optimization run not found', 'NOT_FOUND'));
    }

    if (!['optimal', 'feasible'].includes(run.status)) {
      return next(
        new AppError(
          422,
          `AI analysis cannot be generated for solver status '${run.status}'`,
          'RUN_NOT_ELIGIBLE'
        )
      );
    }

    const routeUsage = {};
    for (const a of run.allocations || []) {
      routeUsage[a.route_id] = (routeUsage[a.route_id] || 0) + Number(a.allocated_kg);
    }

    const snapshotRoutes = run.input_snapshot?.routes || [];
    const routesSummary = snapshotRoutes.map((r) => {
      const allocatedKg = Number((routeUsage[r.route_id] || 0).toFixed(2));
      const capacityKg = Number(r.capacity_kg);
      return {
        route_id: r.route_id,
        route_name: r.route_name,
        allocated_kg: allocatedKg,
        capacity_kg: capacityKg,
        utilization_rate: capacityKg > 0 ? Number((allocatedKg / capacityKg).toFixed(4)) : 0
      };
    });

    const evidenceCatalog = [
      'metric:total_input_kg',
      'metric:total_cost_rp',
      'metric:recovered_kg',
      'metric:recovery_rate',
      'metric:residual_kg',
      'metric:residual_rate',
      ...routesSummary.map((r) => `route_utilization:${r.route_id}`)
    ];

    const intakeDate = String(run.batch?.intake_date || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const baseline = run.baseline_metrics
      ? {
          status: 'feasible',
          total_cost_rp: Number(run.baseline_metrics.total_cost_rp || 0),
          recovered_kg: Number(run.baseline_metrics.recovered_kg || 0),
          residual_kg: Number(run.baseline_metrics.residual_kg || 0)
        }
      : null;

    const aiPayload = {
      run_id: run.id,
      batch_id: run.batch_id,
      facility: {
        facility_id: run.batch?.facility_id || 'default-facility',
        facility_name: run.batch?.facility?.name || 'TPS3R Demo'
      },
      data_source: run.batch?.data_source || 'synthetic',
      period: {
        start: intakeDate,
        end: intakeDate,
        capacity_period: snapshotRoutes[0]?.period_key || 'day'
      },
      solver: {
        status: run.status === 'optimal' ? 'Optimal' : 'Feasible',
        name: 'PuLP',
        version: run.solver_version || null
      },
      weights: run.weights,
      metrics: run.metrics,
      routes: routesSummary,
      allocations: (run.allocations || []).map((a) => ({
        material_id: a.material_id,
        material_name: a.material?.name || 'Material',
        route_id: a.route_id,
        allocated_kg: Number(a.allocated_kg)
      })),
      baseline_metrics: baseline,
      validation: {
        mass_balance_error_kg: Number(run.validation_summary?.mass_balance_error_kg || 0),
        capacity_violations: Number(run.validation_summary?.capacity_violations || 0),
        compatibility_violations: Number(run.validation_summary?.compatibility_violations || 0)
      },
      evidence_catalog: evidenceCatalog
    };

    let aiResult;
    try {
      aiResult = await callMlAi(aiPayload);
    } catch (err) {
      await prisma.aiAnalysis.create({
        data: {
          run_id: run.id,
          requested_by: req.user?.id || null,
          provider: 'gemini',
          model: null,
          prompt_version: 'wasteflow-ai-v1',
          input_json: aiPayload,
          output_json: null,
          validation_status: 'failed',
          error_code: err.code || 'AI_SERVICE_ERROR',
          error_message: err.message
        }
      });
      return next(err);
    }

    const analysis = await prisma.aiAnalysis.create({
      data: {
        run_id: run.id,
        requested_by: req.user?.id || null,
        provider: aiResult.provider || 'gemini',
        model: aiResult.model || null,
        prompt_version: aiResult.prompt_version || 'wasteflow-ai-v1',
        input_json: aiPayload,
        output_json: aiResult.output_json || null,
        validation_status: aiResult.validation_status || 'valid',
        latency_ms: aiResult.latency_ms || null,
        error_code: aiResult.error_code || null,
        error_message: aiResult.error_message || null
      }
    });

    res.status(201).json({
      success: true,
      data: {
        analysis_id: analysis.id,
        run_id: analysis.run_id,
        status: analysis.validation_status,
        provider: analysis.provider,
        model: analysis.model,
        prompt_version: analysis.prompt_version,
        result: analysis.output_json,
        created_at: analysis.created_at
      }
    });
  } catch (err) {
    next(err);
  }
};

const getAiHistory = async (req, res, next) => {
  try {
    const where = {};
    if (req.query.run_id) where.run_id = req.query.run_id;
    if (req.query.validation_status) where.validation_status = req.query.validation_status;

    const analyses = await prisma.aiAnalysis.findMany({
      where,
      select: {
        id: true,
        run_id: true,
        provider: true,
        model: true,
        prompt_version: true,
        validation_status: true,
        latency_ms: true,
        error_code: true,
        created_at: true
      },
      orderBy: { created_at: 'desc' }
    });

    res.json({ success: true, data: analyses });
  } catch (err) {
    next(err);
  }
};

const getAnalysisById = async (req, res, next) => {
  try {
    const analysis = await prisma.aiAnalysis.findUnique({ where: { id: req.params.id } });
    if (!analysis) {
      return next(new AppError(404, 'AI analysis not found', 'NOT_FOUND'));
    }
    res.json({ success: true, data: analysis });
  } catch (err) {
    next(err);
  }
};

module.exports = { requestAnalysis, getAiHistory, getAnalysisById };
