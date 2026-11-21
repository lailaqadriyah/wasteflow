import { batchTotal, matName, type Batch, type MatrixRow, type RouteCfg } from "./data";
import { fmtKg, fmtNum } from "./format";

export type IssueKind = "intake" | "yield" | "compat" | "period" | "capacity";
export interface Issue {
  kind: IssueKind;
  title: string;
  detail: string;
  constraint: string;
  metrics?: [string, string][];
}

const rowInvalid = (r: MatrixRow) => r.compatible && r.rec + r.res > 100;

/** Static pre-solve checks mirroring the LP constraints PuLP will enforce. */
export function diagnose(
  batch: Batch | undefined,
  matrix: MatrixRow[],
  routes: RouteCfg[],
): Issue[] {
  const issues: Issue[] = [];
  if (!batch || batchTotal(batch) <= 0) {
    issues.push({
      kind: "intake",
      title: "Data intake kosong",
      detail: "Batch belum memiliki material dengan berat lebih dari 0 kg.",
      constraint: "Σ intake > 0 kg",
    });
    return issues;
  }
  const bad = matrix.filter(rowInvalid);
  if (bad.length)
    issues.push({
      kind: "yield",
      title: `${bad.length} profil material-jalur melebihi 100,0%`,
      detail: bad
        .map(
          (r) =>
            `${matName(r.mat)} → ${routes.find((x) => x.key === r.route)!.short}: ${fmtNum(r.rec + r.res, 1)}%`,
        )
        .join(" • "),
      constraint: "Recovery (%) + Residu (%) ≤ 100,0%",
    });
  const orphan = batch.materials.filter(
    (m) => m.kg > 0 && !matrix.some((r) => r.mat === m.key && r.compatible),
  );
  if (orphan.length)
    issues.push({
      kind: "compat",
      title: "Material tanpa jalur kompatibel",
      detail: `${orphan.map((m) => matName(m.key)).join(", ")} tidak memiliki jalur pengolahan yang kompatibel.`,
      constraint: "Setiap material wajib punya ≥ 1 jalur kompatibel",
    });
  const weekly = routes.filter((r) => r.period !== "hari");
  if (weekly.length)
    issues.push({
      kind: "period",
      title: "Periode kapasitas tidak sesuai",
      detail: `${weekly.map((r) => r.short).join(", ")} memakai kapasitas per minggu, sedangkan batch intake bersifat harian.`,
      constraint: "Periode kapasitas = periode intake (kg/hari)",
    });
  const total = batchTotal(batch);
  const cap = routes.reduce((s, r) => s + r.capacity, 0);
  if (total > cap)
    issues.push({
      kind: "capacity",
      title: "Total intake melebihi kapasitas seluruh jalur",
      detail: `Intake ${fmtKg(total)} lebih besar dari total kapasitas ${fmtKg(cap)}/hari.`,
      constraint: "Σ alokasi ≤ Σ kapasitas jalur",
      metrics: [
        ["Total intake", fmtKg(total)],
        ["Total kapasitas", `${fmtKg(cap)}/hari`],
        ["Kelebihan beban", fmtKg(total - cap)],
      ],
    });
  for (const r of routes) {
    // Load that can only go to this route.
    const forced = batch.materials
      .filter((m) => {
        const rs = matrix.filter((x) => x.mat === m.key && x.compatible);
        return rs.length === 1 && rs[0].route === r.key;
      })
      .reduce((s, m) => s + m.kg, 0);
    if (forced > r.capacity)
      issues.push({
        kind: "capacity",
        title: `Kapasitas ${r.short} terlampaui`,
        detail: `Material yang hanya kompatibel dengan ${r.short} berjumlah ${fmtKg(forced)}, melebihi kapasitas ${fmtKg(r.capacity)}/hari.`,
        constraint: `Σ alokasi ke ${r.short} ≤ ${fmtKg(r.capacity)}`,
        metrics: [
          [`Kebutuhan ${r.short}`, fmtKg(forced)],
          [`Kapasitas ${r.short}`, `${fmtKg(r.capacity)}/hari`],
          ["Kelebihan beban", fmtKg(forced - r.capacity)],
        ],
      });
  }
  return issues;
}

/** Diagnostic recorded in the run snapshot when the solver returned Infeasible but master data is now valid. */
export const SNAPSHOT_ISSUE: Issue = {
  kind: "capacity",
  title: "Kapasitas Sorting (Pemilahan) terlampaui",
  detail:
    "Snapshot run mencatat Plastik Kemasan dan Kertas & Kardus sebesar 750,0 kg. Residual Handling sudah penuh oleh residu campuran, sehingga seluruh material ini harus masuk Sorting yang hanya berkapasitas 600,0 kg/hari.",
  constraint: "Σ alokasi ke Sorting ≤ 600,0 kg/hari",
  metrics: [
    ["Kebutuhan Sorting", "750,0 kg"],
    ["Kapasitas Sorting", "600,0 kg/hari"],
    ["Kelebihan beban", "150,0 kg"],
  ],
};
