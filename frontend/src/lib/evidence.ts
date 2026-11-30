import { fmtKg, fmtNum, fmtPct, fmtRp } from "./format";

export interface EvidenceRoute {
  route_id: string;
  route_name: string;
  allocated_kg: number;
  capacity_kg: number;
  utilization_rate: number;
}

export interface EvidenceAllocation {
  material_id: string;
  material_name: string;
  route_id: string;
  allocated_kg: number;
}

export interface EvidenceContext {
  solver?: { status?: string };
  weights?: { cost?: number; recovery?: number; residual?: number };
  metrics?: {
    total_input_kg?: number;
    total_cost_rp?: number;
    recovered_kg?: number;
    recovery_rate?: number;
    residual_kg?: number;
    residual_rate?: number;
  };
  baseline_metrics?: {
    status?: string;
    total_cost_rp?: number;
    recovered_kg?: number;
    residual_kg?: number;
  } | null;
  validation?: {
    mass_balance_error_kg?: number;
    capacity_violations?: number;
    compatibility_violations?: number;
  } | null;
  routes?: EvidenceRoute[];
  allocations?: EvidenceAllocation[];
  materials?: Record<string, string>;
}

const DATA_QUALITY_LABELS: Record<string, string> = {
  synthetic_data: "Data Simulasi (Synthetic)",
  baseline_unavailable: "Baseline Tidak Tersedia",
  yield_assumption: "Menggunakan Asumsi Yield",
  missing_route_profile: "Profil Rute Belum Lengkap",
  period_mismatch: "Periode Data Tidak Cocok",
};

const looksLikeUuid = (s: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

const findRoute = (ctx: EvidenceContext | null | undefined, routeId: string) =>
  ctx?.routes?.find((r) => r.route_id === routeId);

const findMaterialName = (ctx: EvidenceContext | null | undefined, matId: string) => {
  if (ctx?.materials?.[matId]) return ctx.materials[matId];
  const alloc = ctx?.allocations?.find((a) => a.material_id === matId);
  return alloc?.material_name;
};

export function formatEvidenceKey(rawKey: string, ctx?: EvidenceContext | null): string {
  const key = rawKey.trim();
  const parts = key.split(":");
  const prefix = parts[0];
  const arg1 = parts[1] ?? "";
  const arg2 = parts[2] ?? "";

  switch (prefix) {
    case "route_utilization": {
      const r = findRoute(ctx, arg1);
      if (r) {
        return `Utilisasi ${r.route_name}: ${fmtPct((r.utilization_rate ?? 0) * 100)}`;
      }
      return looksLikeUuid(arg1) ? "Utilisasi Rute" : `Utilisasi ${arg1 || "Rute"}`;
    }

    case "route_allocated": {
      const r = findRoute(ctx, arg1);
      if (r) {
        return `Alokasi ${r.route_name}: ${fmtKg(r.allocated_kg)}`;
      }
      return looksLikeUuid(arg1) ? "Alokasi Rute" : `Alokasi ${arg1 || "Rute"}`;
    }

    case "capacity": {
      const r = findRoute(ctx, arg1);
      if (r) {
        return `Kapasitas ${r.route_name}: ${fmtKg(r.capacity_kg)}`;
      }
      return looksLikeUuid(arg1) ? "Kapasitas Rute" : `Kapasitas ${arg1 || "Rute"}`;
    }

    case "allocation": {
      const matName = findMaterialName(ctx, arg1);
      const r = findRoute(ctx, arg2);
      const alloc = ctx?.allocations?.find(
        (a) => a.material_id === arg1 && a.route_id === arg2,
      );
      if (matName && r && alloc) {
        return `${matName} → ${r.route_name}: ${fmtKg(alloc.allocated_kg)}`;
      }
      if (matName && r) {
        return `${matName} → ${r.route_name}`;
      }
      return "Alokasi Material ke Rute";
    }

    case "metric": {
      const m = ctx?.metrics;
      if (arg1 === "total_input_kg") {
        return m?.total_input_kg !== undefined
          ? `Total Input: ${fmtKg(m.total_input_kg)}`
          : "Total Input (kg)";
      }
      if (arg1 === "total_cost_rp") {
        return m?.total_cost_rp !== undefined
          ? `Total Biaya: ${fmtRp(m.total_cost_rp)}`
          : "Total Biaya (Rp)";
      }
      if (arg1 === "recovered_kg") {
        return m?.recovered_kg !== undefined
          ? `Material Pulih: ${fmtKg(m.recovered_kg)}`
          : "Material Pulih (kg)";
      }
      if (arg1 === "recovery_rate") {
        return m?.recovery_rate !== undefined
          ? `Recovery Rate: ${fmtPct(m.recovery_rate * 100)}`
          : "Recovery Rate (%)";
      }
      if (arg1 === "residual_kg") {
        return m?.residual_kg !== undefined
          ? `Residu: ${fmtKg(m.residual_kg)}`
          : "Residu (kg)";
      }
      if (arg1 === "residual_rate") {
        return m?.residual_rate !== undefined
          ? `Residual Rate: ${fmtPct(m.residual_rate * 100)}`
          : "Residual Rate (%)";
      }
      return `Metrik: ${arg1.replace(/_/g, " ")}`;
    }

    case "weight": {
      const w = ctx?.weights;
      if (arg1 === "cost") {
        return w?.cost !== undefined ? `Bobot Biaya: ${fmtPct(w.cost * 100, 0)}` : "Bobot Biaya";
      }
      if (arg1 === "recovery") {
        return w?.recovery !== undefined
          ? `Bobot Recovery: ${fmtPct(w.recovery * 100, 0)}`
          : "Bobot Recovery";
      }
      if (arg1 === "residual") {
        return w?.residual !== undefined
          ? `Bobot Residu: ${fmtPct(w.residual * 100, 0)}`
          : "Bobot Residu";
      }
      return `Bobot: ${arg1}`;
    }

    case "solver": {
      const st = ctx?.solver?.status;
      return st ? `Status Solver: ${st}` : "Status Solver";
    }

    case "baseline": {
      const b = ctx?.baseline_metrics;
      if (arg1 === "total_cost_rp" || arg1 === "cost") {
        return b?.total_cost_rp !== undefined
          ? `Baseline Biaya: ${fmtRp(b.total_cost_rp)}`
          : "Baseline Biaya";
      }
      if (arg1 === "recovered_kg" || arg1 === "rec" || arg1 === "recovery") {
        return b?.recovered_kg !== undefined
          ? `Baseline Pulih: ${fmtKg(b.recovered_kg)}`
          : "Baseline Pulih";
      }
      if (arg1 === "residual_kg" || arg1 === "res" || arg1 === "residual") {
        return b?.residual_kg !== undefined
          ? `Baseline Residu: ${fmtKg(b.residual_kg)}`
          : "Baseline Residu";
      }
      return `Baseline: ${arg1.replace(/_/g, " ")}`;
    }

    case "validation": {
      const v = ctx?.validation;
      if (arg1 === "mass_balance" || arg1 === "mass_balance_error_kg") {
        const err = v?.mass_balance_error_kg ?? 0;
        return `Validasi Neraca Massa: selisih ${fmtNum(err, 1)} kg`;
      }
      if (arg1 === "capacity" || arg1 === "capacity_violations") {
        const viol = v?.capacity_violations ?? 0;
        return `Validasi Kapasitas: ${viol} pelanggaran`;
      }
      if (arg1 === "compatibility" || arg1 === "compatibility_violations") {
        const viol = v?.compatibility_violations ?? 0;
        return `Validasi Kompatibilitas: ${viol} pelanggaran`;
      }
      return `Validasi: ${arg1.replace(/_/g, " ")}`;
    }

    case "constraint": {
      const r = findRoute(ctx, arg1);
      if (r) return `Kendala Aktif: ${r.route_name}`;
      return looksLikeUuid(arg1) ? "Kendala Aktif Rute" : `Kendala Aktif: ${arg1.replace(/_/g, " ")}`;
    }

    case "data_quality":
    case "limitation": {
      return DATA_QUALITY_LABELS[arg1] || arg1.replace(/_/g, " ");
    }

    default: {
      if (looksLikeUuid(key) || (arg1 && looksLikeUuid(arg1))) {
        return prefix.replace(/_/g, " ");
      }
      return key;
    }
  }
}

export function cleanAiText(text: string): string {
  return text.replace(/\bkapasitas\s+kapasitas\b/gi, "kapasitas");
}
