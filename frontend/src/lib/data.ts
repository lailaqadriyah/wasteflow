export type View =
  | "dashboard"
  | "waste"
  | "facility"
  | "optimization"
  | "scenario"
  | "ai"
  | "history";

export type DemoState = "optimal" | "infeasible" | "offline" | "empty";
export type Source = "field" | "synthetic";

export interface MaterialItem {
  key: string;
  name: string;
}
export type MaterialKey = string;

export const INITIAL_MATERIALS: MaterialItem[] = [
  { key: "organik", name: "Sampah Organik Basah" },
  { key: "plastik", name: "Plastik Kemasan" },
  { key: "kertas", name: "Kertas & Kardus" },
  { key: "residu", name: "Residu Campuran" },
];

let runtimeMaterials: MaterialItem[] = INITIAL_MATERIALS;
export const syncRuntimeMaterials = (list: MaterialItem[]) => {
  runtimeMaterials = list;
};
export const MATERIALS = INITIAL_MATERIALS;
export const matName = (k: MaterialKey, list: MaterialItem[] = runtimeMaterials) =>
  list.find((m) => m.key === k)?.name ?? k;

export const ROUTES = [
  { id: "route-1", key: "sorting", name: "Pemilahan", short: "Pemilahan", capacity: 600 },
  {
    id: "route-2",
    key: "composting",
    name: "Pengomposan",
    short: "Pengomposan",
    capacity: 650,
  },
  {
    id: "route-3",
    key: "residual",
    name: "Penanganan Residu",
    short: "Penanganan Residu",
    capacity: 300,
  },
] as const;
export type RouteKey = (typeof ROUTES)[number]["key"];
export const routeName = (k: RouteKey) => ROUTES.find((r) => r.key === k)!.short;

export type Period = "hari" | "minggu";
export interface RouteCfg {
  id: string;
  key: RouteKey;
  name: string;
  short: string;
  capacity: number;
  period: Period;
  description: string;
}
export const INITIAL_ROUTES: RouteCfg[] = [
  {
    id: "route-1",
    key: "sorting",
    name: "Pemilahan",
    short: "Pemilahan",
    capacity: 600,
    period: "hari",
    description: "Pemilahan manual plastik dan kertas untuk dijual ke pengepul.",
  },
  {
    id: "route-2",
    key: "composting",
    name: "Pengomposan",
    short: "Pengomposan",
    capacity: 650,
    period: "hari",
    description: "Pengomposan aerob sampah organik basah menjadi kompos.",
  },
  {
    id: "route-3",
    key: "residual",
    name: "Penanganan Residu",
    short: "Penanganan Residu",
    capacity: 300,
    period: "hari",
    description: "Pengangkutan residu ke TPA setelah pemilahan akhir.",
  },
];

export interface Batch {
  id: string;
  date: string; // ISO
  source: Source;
  notes?: string;
  materials: { key: MaterialKey; kg: number }[];
}
export const batchTotal = (b: Batch) => b.materials.reduce((s, m) => s + m.kg, 0);

export const INITIAL_BATCHES: Batch[] = [
  {
    id: "WF-001",
    date: "2026-11-18",
    source: "field",
    materials: [
      { key: "organik", kg: 500 },
      { key: "plastik", kg: 350 },
      { key: "kertas", kg: 200 },
      { key: "residu", kg: 150 },
    ],
  },
  {
    id: "WF-002",
    date: "2026-11-17",
    source: "synthetic",
    materials: [
      { key: "organik", kg: 430 },
      { key: "plastik", kg: 300 },
      { key: "kertas", kg: 150 },
      { key: "residu", kg: 100 },
    ],
  },
  {
    id: "WF-003",
    date: "2026-11-16",
    source: "field",
    materials: [
      { key: "organik", kg: 480 },
      { key: "plastik", kg: 330 },
      { key: "kertas", kg: 190 },
      { key: "residu", kg: 140 },
    ],
  },
  {
    id: "WF-004",
    date: "2026-11-15",
    source: "synthetic",
    materials: [
      { key: "organik", kg: 260 },
      { key: "plastik", kg: 180 },
      { key: "kertas", kg: 100 },
      { key: "residu", kg: 80 },
    ],
  },
];

export interface MatrixRow {
  mat: MaterialKey;
  route: RouteKey;
  compatible: boolean;
  cost: number; // Rp/kg
  rec: number; // %
  res: number; // %
}

const m = (
  mat: MaterialKey,
  route: RouteKey,
  compatible: boolean,
  cost: number,
  rec: number,
  res: number,
): MatrixRow => ({ mat, route, compatible, cost, rec, res });

export const INITIAL_MATRIX: MatrixRow[] = [
  m("organik", "sorting", false, 0, 0, 0),
  m("organik", "composting", true, 400, 62, 12),
  m("organik", "residual", true, 1200, 0, 100),
  m("plastik", "sorting", true, 900, 80, 10),
  m("plastik", "composting", false, 0, 0, 0),
  m("plastik", "residual", true, 1200, 0, 100),
  m("kertas", "sorting", true, 700, 85, 5),
  m("kertas", "composting", false, 0, 0, 0),
  m("kertas", "residual", true, 1200, 0, 100),
  m("residu", "sorting", false, 0, 0, 0),
  m("residu", "composting", false, 0, 0, 0),
  m("residu", "residual", true, 1200, 0, 20),
];

// PuLP allocation snapshot for the reference batch (WF-001, 1.200,0 kg).
export interface AllocRow {
  mat: MaterialKey;
  route: RouteKey;
  kg: number;
  rec: number;
  res: number;
  cost: number;
}
export const BASE_ALLOC: AllocRow[] = [
  { mat: "organik", route: "composting", kg: 500, rec: 310, res: 60, cost: 200000 },
  { mat: "plastik", route: "sorting", kg: 300, rec: 240, res: 30, cost: 270000 },
  { mat: "kertas", route: "sorting", kg: 200, rec: 170, res: 10, cost: 140000 },
  { mat: "plastik", route: "residual", kg: 50, rec: 0, res: 50, cost: 60000 },
  { mat: "residu", route: "residual", kg: 150, rec: 0, res: 30, cost: 180000 },
];
export const BASE_KPI = { cost: 850000, rec: 720, res: 180, total: 1200 };
export const BASELINE_KPI = { cost: 920000, rec: 680, res: 210 };

export interface Weights {
  w1: number;
  w2: number;
  w3: number;
}
export const PRESETS: { id: string; label: string; w: Weights; scenarioKey: string }[] = [
  { id: "balanced", label: "Seimbang", w: { w1: 33, w2: 33, w3: 34 }, scenarioKey: "balanced" },
  { id: "cost", label: "Hemat Biaya", w: { w1: 60, w2: 20, w3: 20 }, scenarioKey: "cost" },
  {
    id: "recovery",
    label: "Perbanyak Daur Ulang",
    w: { w1: 20, w2: 60, w3: 20 },
    scenarioKey: "recovery",
  },
  {
    id: "residual",
    label: "Kurangi Sisa ke TPA",
    w: { w1: 20, w2: 20, w3: 60 },
    scenarioKey: "residual",
  },
];
export const presetWeights = (label: string): Weights =>
  PRESETS.find((p) => p.label === label)?.w ?? PRESETS[0].w;
export const presetLabel = (w: Weights) => {
  const p = PRESETS.find((p) => p.w.w1 === w.w1 && p.w.w2 === w.w2 && p.w.w3 === w.w3);
  return p ? p.label : "Kustom";
};

export const SCENARIOS = [
  {
    key: "balanced",
    label: "Seimbang",
    w: "33/33/34",
    cost: 850000,
    rec: 720,
    res: 180,
    tone: "lime",
  },
  {
    key: "cost",
    label: "Hemat Biaya",
    w: "60/20/20",
    cost: 760000,
    rec: 640,
    res: 240,
    tone: "butter",
  },
  {
    key: "recovery",
    label: "Perbanyak Daur Ulang",
    w: "20/60/20",
    cost: 940000,
    rec: 780,
    res: 160,
    tone: "mint",
  },
  {
    key: "residual",
    label: "Kurangi Sisa ke TPA",
    w: "20/20/60",
    cost: 910000,
    rec: 750,
    res: 145,
    tone: "sage",
  },
] as const;

export interface Run {
  id: string;
  date: string;
  status: "optimal" | "infeasible";
  preset: string;
  source: Source;
  batchId: string;
}
export const RUNS: Run[] = [
  {
    id: "WF-OPT-014",
    date: "18 Nov",
    status: "optimal",
    preset: "Seimbang",
    source: "field",
    batchId: "WF-001",
  },
  {
    id: "WF-OPT-013",
    date: "17 Nov",
    status: "infeasible",
    preset: "Hemat Biaya",
    source: "synthetic",
    batchId: "WF-002",
  },
  {
    id: "WF-OPT-012",
    date: "16 Nov",
    status: "optimal",
    preset: "Seimbang",
    source: "field",
    batchId: "WF-003",
  },
];

export interface Analysis {
  id: string;
  runId: string;
  date: string;
  model: string;
  status: "ok" | "skipped";
}
export const ANALYSES: Analysis[] = [
  {
    id: "WF-AI-009",
    runId: "WF-OPT-014",
    date: "18 Nov",
    model: "Gemini AI",
    status: "ok",
  },
  {
    id: "WF-AI-008",
    runId: "WF-OPT-012",
    date: "16 Nov",
    model: "Gemini AI",
    status: "ok",
  },
  {
    id: "WF-AI-007",
    runId: "WF-OPT-013",
    date: "17 Nov",
    model: "Dilewati — kapasitas tidak cukup",
    status: "skipped",
  },
];
