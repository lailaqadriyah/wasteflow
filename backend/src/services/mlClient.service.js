const axios = require('axios');
const AppError = require('../utils/appError');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || '';
const ML_SERVICE_TIMEOUT_MS = parseInt(process.env.ML_SERVICE_TIMEOUT_MS, 10) || 30000;
const ML_MOCK_MODE = process.env.ML_MOCK_MODE === 'true';
const AI_MOCK_MODE = process.env.AI_MOCK_MODE === 'true';

/**
 * Greedy Lowest-Cost Feasible Allocation fallback used ONLY when ML_MOCK_MODE=true
 * for local FE/BE integration testing before the Python ML service is connected.
 */
const runMockOptimization = (payload) => {
  const start = Date.now();
  const remainingCapacity = {};
  payload.routes.forEach((r) => {
    remainingCapacity[r.route_id] = Number(r.capacity_kg);
  });

  const allocations = [];
  let totalCost = 0;
  let totalRecovered = 0;
  let totalResidual = 0;
  let totalInput = 0;
  let infeasible = false;

  for (const item of payload.items) {
    let remainingQty = Number(item.quantity_kg);
    totalInput += remainingQty;

    const compatibleProfiles = payload.profiles
      .filter((p) => p.material_id === item.material_id && p.is_compatible)
      .sort((a, b) => Number(a.cost_per_kg) - Number(b.cost_per_kg));

    for (const profile of compatibleProfiles) {
      if (remainingQty <= 0) break;
      const cap = remainingCapacity[profile.route_id] || 0;
      if (cap <= 0) continue;

      const alloc = Math.min(remainingQty, cap);
      remainingQty -= alloc;
      remainingCapacity[profile.route_id] -= alloc;

      totalCost += alloc * Number(profile.cost_per_kg);
      totalRecovered += alloc * Number(profile.recovery_yield);
      totalResidual += alloc * Number(profile.residual_yield);

      allocations.push({
        material_id: item.material_id,
        route_id: profile.route_id,
        allocated_kg: Number(alloc.toFixed(2)),
        parameter_snapshot: {
          cost_per_kg: Number(profile.cost_per_kg),
          recovery_yield: Number(profile.recovery_yield),
          residual_yield: Number(profile.residual_yield)
        }
      });
    }

    if (remainingQty > 0.001) {
      infeasible = true;
      break;
    }
  }

  if (infeasible) {
    return {
      solver_status: 'infeasible',
      solver_version: 'mock-greedy-v1',
      runtime_ms: Date.now() - start,
      metrics: null,
      baseline_metrics: null,
      allocations: [],
      validation: {
        mass_balance_error_kg: null,
        capacity_violations: 0,
        compatibility_violations: 0
      },
      error_message: 'Total capacity across compatible routes is insufficient for intake batch.'
    };
  }

  const metrics = {
    total_input_kg: Number(totalInput.toFixed(2)),
    total_cost_rp: Number(totalCost.toFixed(2)),
    recovered_kg: Number(totalRecovered.toFixed(2)),
    recovery_rate: totalInput > 0 ? Number((totalRecovered / totalInput).toFixed(4)) : 0,
    residual_kg: Number(totalResidual.toFixed(2)),
    residual_rate: totalInput > 0 ? Number((totalResidual / totalInput).toFixed(4)) : 0
  };

  return {
    solver_status: 'feasible',
    solver_version: 'mock-greedy-v1',
    runtime_ms: Date.now() - start,
    metrics,
    baseline_metrics: { ...metrics },
    allocations,
    validation: {
      mass_balance_error_kg: 0,
      capacity_violations: 0,
      compatibility_violations: 0
    }
  };
};

const runOptimization = async (payload) => {
  if (ML_MOCK_MODE) {
    return runMockOptimization(payload);
  }

  if (!ML_SERVICE_URL) {
    throw new AppError(503, 'ML optimization service URL is not configured (ML_SERVICE_URL)', 'ML_SERVICE_UNAVAILABLE');
  }

  try {
    const response = await axios.post(`${ML_SERVICE_URL}/api/v1/optimize`, payload, {
      timeout: ML_SERVICE_TIMEOUT_MS
    });
    return response.data;
  } catch (err) {
    if (err.response) {
      throw new AppError(
        err.response.status >= 500 ? 502 : err.response.status,
        err.response.data?.message || 'ML optimization service returned an error',
        'ML_SERVICE_ERROR'
      );
    }
    throw new AppError(503, 'Unable to reach ML optimization service', 'ML_SERVICE_UNAVAILABLE');
  }
};

const runAiAnalysis = async (payload) => {
  if (AI_MOCK_MODE) {
    return {
      provider: 'gemini',
      model: 'mock-gemini-v1',
      prompt_version: 'wasteflow-ai-v1',
      latency_ms: 120,
      validation_status: 'valid',
      output_json: {
        summary: `Analisis simulasi untuk run ${payload.run_id} (${payload.data_source} data) dengan total input ${payload.metrics?.total_input_kg || 0} kg.`,
        operational_insights: [
          {
            title: 'Ringkasan Pemanfaatan Rute (Mock)',
            finding: 'Mode mock aktif: hubungkan ML_SERVICE_URL untuk analisis Gemini aktual.',
            evidence: payload.evidence_catalog?.slice(0, 1) || [],
            severity: 'low'
          }
        ],
        optimization_interpretation: {
          solver_status: payload.solver?.status || 'feasible',
          tradeoffs: []
        },
        recommendations: [],
        limitations: [
          payload.data_source === 'synthetic'
            ? 'Data menggunakan sumber synthetic, bukan pengukuran lapangan.'
            : 'Analisis berasal dari mode mock lokal.'
        ]
      }
    };
  }

  if (!ML_SERVICE_URL) {
    throw new AppError(503, 'ML AI service URL is not configured (ML_SERVICE_URL)', 'AI_SERVICE_UNAVAILABLE');
  }

  const start = Date.now();
  try {
    // 1. Sync immutable run snapshot to AI-WASTE-FLOW (requires ENABLE_DEV_ENDPOINTS=true)
    const createRunRes = await axios.post(
      `${ML_SERVICE_URL}/api/v1/optimization/runs`,
      {
        status: payload.solver?.status || 'Optimal',
        data_source: payload.data_source || 'synthetic',
        snapshot_data: payload
      },
      { timeout: ML_SERVICE_TIMEOUT_MS }
    );
    const mlRunId = createRunRes.data?.run_id;

    // 2. Trigger Gemini AI analysis on AI-WASTE-FLOW
    const response = await axios.post(
      `${ML_SERVICE_URL}/api/v1/optimization/runs/${mlRunId}/analysis`,
      { analysis_type: 'full' },
      { timeout: ML_SERVICE_TIMEOUT_MS }
    );
    const data = response.data || {};
    return {
      provider: data.provider || 'gemini',
      model: data.model || null,
      prompt_version: data.prompt_version || 'wasteflow-ai-v1',
      latency_ms: Date.now() - start,
      validation_status: data.status === 'completed' ? 'valid' : 'failed',
      output_json: data.result || null
    };
  } catch (err) {
    const apiErr = err.response?.data?.error;
    if (err.response?.status === 429) {
      throw new AppError(429, apiErr?.message || 'AI provider rate limit exceeded', apiErr?.code || 'AI_RATE_LIMITED');
    }
    if (err.response) {
      throw new AppError(
        err.response.status >= 500 ? 502 : err.response.status,
        apiErr?.message || err.response.data?.detail || err.response.data?.message || 'ML AI service returned an error',
        apiErr?.code || 'AI_SERVICE_ERROR'
      );
    }
    throw new AppError(503, 'Unable to reach ML AI service', 'AI_SERVICE_UNAVAILABLE');
  }
};

module.exports = { runOptimization, runAiAnalysis };
