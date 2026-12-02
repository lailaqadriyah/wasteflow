import { batchTotal, matName, type Batch, type MatrixRow, type RouteCfg } from "./data";
import { fmtKg, fmtNum } from "./format";

export type IssueKind = "intake" | "yield" | "compat" | "period" | "capacity";
export interface Issue {
  kind: IssueKind;
  title: string;
  detail: string;
  /** Plain-language rule that was broken. */
  constraint: string;
  metrics?: [string, string][];
}

const rowInvalid = (r: MatrixRow) => r.compatible && r.rec + r.res > 100;

/** Pre-checks that mirror the rules the automatic calculation must obey. */
export function diagnose(
  batch: Batch | undefined,
  matrix: MatrixRow[],
  routes: RouteCfg[],
): Issue[] {
  const issues: Issue[] = [];
  if (!batch || batchTotal(batch) <= 0) {
    issues.push({
      kind: "intake",
      title: "Data sampah masuk masih kosong",
      detail: "Belum ada jenis sampah dengan berat lebih dari 0 kg.",
      constraint: "Total sampah harus lebih dari 0 kg",
    });
    return issues;
  }
  const bad = matrix.filter(rowInvalid);
  if (bad.length)
    issues.push({
      kind: "yield",
      title: `${bad.length} aturan hasil per jalur melebihi 100%`,
      detail: bad
        .map(
          (r) =>
            `${matName(r.mat)} → ${routes.find((x) => x.key === r.route)!.short}: ${fmtNum(r.rec + r.res, 1)}%`,
        )
        .join(" • "),
      constraint: "Daur Ulang + Sisa ke TPA maksimal 100%",
    });
  const orphan = batch.materials.filter(
    (m) => m.kg > 0 && !matrix.some((r) => r.mat === m.key && r.compatible),
  );
  if (orphan.length)
    issues.push({
      kind: "compat",
      title: "Ada jenis sampah tanpa jalur pengolahan",
      detail: `${orphan.map((m) => matName(m.key)).join(", ")} belum punya jalur pengolahan yang cocok.`,
      constraint: "Setiap jenis sampah butuh minimal satu jalur yang cocok",
    });
  const weekly = routes.filter((r) => r.period !== "hari");
  if (weekly.length)
    issues.push({
      kind: "period",
      title: "Periode kapasitas belum sama dengan data sampah",
      detail: `${weekly.map((r) => r.short).join(", ")} memakai kapasitas per minggu, sedangkan data sampah masuk dicatat per hari.`,
      constraint: "Kapasitas jalur harus dinyatakan per hari (kg/hari)",
    });
  const total = batchTotal(batch);
  const cap = routes.reduce((s, r) => s + r.capacity, 0);
  if (total > cap)
    issues.push({
      kind: "capacity",
      title: "Total sampah melebihi kapasitas semua jalur",
      detail: `Sampah masuk ${fmtKg(total)}, sedangkan total kapasitas hanya ${fmtKg(cap)}/hari.`,
      constraint: "Total sampah tidak boleh melebihi total kapasitas jalur",
      metrics: [
        ["Total sampah", fmtKg(total)],
        ["Total kapasitas", `${fmtKg(cap)}/hari`],
        ["Kelebihan muatan", fmtKg(total - cap)],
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
        title: `Kapasitas jalur ${r.short} tidak cukup`,
        detail: `Sampah yang hanya cocok untuk jalur ${r.short} berjumlah ${fmtKg(forced)}, melebihi kapasitas ${fmtKg(r.capacity)}/hari.`,
        constraint: `Muatan ke jalur ${r.short} maksimal ${fmtKg(r.capacity)}/hari`,
        metrics: [
          [`Muatan ${r.short}`, fmtKg(forced)],
          [`Kapasitas ${r.short}`, `${fmtKg(r.capacity)}/hari`],
          ["Kelebihan muatan", fmtKg(forced - r.capacity)],
        ],
      });
  }
  return issues;
}

/** Problem recorded with the past calculation when current data is valid again. */
export const SNAPSHOT_ISSUE: Issue = {
  kind: "capacity",
  title: "Kapasitas jalur Pemilahan tidak cukup",
  detail:
    "Perhitungan ini mencatat Plastik Kemasan dan Kertas & Kardus sebanyak 750,0 kg. Jalur Penanganan Residu sudah penuh oleh residu campuran, sehingga semua sampah itu harus masuk Pemilahan yang hanya berkapasitas 600,0 kg/hari.",
  constraint: "Muatan ke jalur Pemilahan maksimal 600,0 kg/hari",
  metrics: [
    ["Muatan Pemilahan", "750,0 kg"],
    ["Kapasitas Pemilahan", "600,0 kg/hari"],
    ["Kelebihan muatan", "150,0 kg"],
  ],
};
