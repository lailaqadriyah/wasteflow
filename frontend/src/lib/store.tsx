import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ANALYSES,
  INITIAL_BATCHES,
  INITIAL_MATERIALS,
  INITIAL_MATRIX,
  INITIAL_ROUTES,
  PRESETS,
  RUNS,
  syncRuntimeMaterials,
  type Analysis,
  type MaterialItem,
  type MaterialKey,
  type RouteCfg,
  type RouteKey,
  type Batch,
  type DemoState,
  type MatrixRow,
  type Run,
  type Source,
  type View,
  type Weights,
  presetLabel,
} from "./data";
import type { EvidenceContext } from "./evidence";
import { buildLiveSnapshot, type Snapshot } from "../shared";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api/v1";

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem("wasteflow_token");
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers || {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json.message || `API error ${res.status}`);
  }
  return (json.data !== undefined ? json.data : json) as T;
}

const mapMaterialKey = (name: string): MaterialKey => {
  const n = name.toLowerCase();
  if (n.includes("organik")) return "organik";
  if (n.includes("plastik")) return "plastik";
  if (n.includes("kertas") || n.includes("kardus")) return "kertas";
  if (n.includes("residu") || n.includes("campuran")) return "residu";
  return n.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "sampah";
};

const mapRouteKey = (name: string): RouteKey => {
  const n = name.toLowerCase();
  if (n.includes("kompos") || n.includes("compost")) return "composting";
  if (n.includes("pilah") || n.includes("sort") || n.includes("daur")) return "sorting";
  return "residual";
};

const VIEW_PATH: Record<View, string> = {
  dashboard: "/",
  waste: "/waste",
  facility: "/facility",
  optimization: "/optimization",
  scenario: "/scenario",
  ai: "/ai-insights",
  history: "/history",
};

const pathToView = (pathname: string): View => {
  const entry = (Object.entries(VIEW_PATH) as [View, string][]).find(([, p]) => p === pathname);
  return entry ? entry[0] : "dashboard";
};

export interface ResultCtx {
  runId: string;
  batchId: string;
  presetLabel: string;
  forceInfeasible: boolean;
  weights: Weights;
}

export type HistTab = "runs" | "ai";
export type AuthView = "login" | "register";

export interface UserSession {
  id?: string;
  name: string;
  role: string;
  email: string;
}

export interface AiInsightResult {
  analysis_id: string;
  run_id: string;
  model: string | null;
  prompt_version: string | null;
  created_at: string;
  result: {
    summary: string;
    operational_insights: {
      title: string;
      finding: string;
      evidence: string[];
      severity: "low" | "medium" | "high";
    }[];
    optimization_interpretation: {
      solver_status: string;
      tradeoffs: { statement: string; evidence?: string[] }[];
    };
    recommendations: {
      action: string;
      rationale: string;
      evidence: string[];
      priority: "low" | "medium" | "high";
    }[];
    limitations: string[];
  };
}

interface Store {
  user: UserSession | null;
  authView: AuthView;
  setAuthView: (v: AuthView) => void;
  login: (email: string, password?: string) => void;
  register: (data: UserSession & { password?: string }) => void;
  logout: () => void;
  view: View;
  go: (v: View) => void;
  demo: DemoState;
  setDemo: (d: DemoState) => void;
  dataSource: Source;
  setDataSource: (s: Source) => void;
  materials: MaterialItem[];
  addMaterial: (name: string, rows: Omit<MatrixRow, "mat">[]) => MaterialItem;
  addMatOpen: boolean;
  setAddMatOpen: (b: boolean) => void;
  jumpToAddMaterial: () => void;
  batches: Batch[];
  addBatch: (b: Omit<Batch, "id">) => string;
  runs: Run[];
  addRun: (r: Run) => void;
  analyses: Analysis[];
  intakeOpen: boolean;
  openIntake: () => void;
  closeIntake: () => void;
  weights: Weights;
  setWeights: (w: Weights) => void;
  selectedBatchId: string;
  setSelectedBatchId: (id: string) => void;
  optSub: "config" | "result";
  setOptSub: (s: "config" | "result") => void;
  result: ResultCtx;
  openResult: (r: ResultCtx) => void;
  matrix: MatrixRow[];
  setMatrix: (m: MatrixRow[]) => void;
  routes: RouteCfg[];
  setRoutes: (r: RouteCfg[]) => void;
  batchDetail: string | null;
  openBatch: (id: string | null) => void;
  routeEdit: RouteKey | null;
  editRoute: (k: RouteKey | null) => void;
  histTab: HistTab;
  setHistTab: (t: HistTab) => void;
  toast: string | null;
  notify: (msg: string) => void;
  navOpen: boolean;
  setNavOpen: (b: boolean) => void;
  aiResult: AiInsightResult | null;
  runSnapshot: EvidenceContext | null;
  liveSnap: Snapshot | null;
  aiLoading: boolean;
  generateAiAnalysis: () => Promise<boolean>;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error("Store missing");
  return s;
};

function initialDemo(): DemoState {
  const p = new URLSearchParams(window.location.search).get("demo");
  return p === "infeasible" || p === "offline" || p === "empty" ? p : "optimal";
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(() => {
    try {
      const raw = localStorage.getItem("wasteflow_user");
      return raw ? (JSON.parse(raw) as UserSession) : null;
    } catch {
      return null;
    }
  });
  const [authView, setAuthViewState] = useState<AuthView>(() =>
    window.location.pathname === "/register" ? "register" : "login",
  );
  const [view, setView] = useState<View>(() => pathToView(window.location.pathname));
  const [demo, setDemo] = useState<DemoState>(initialDemo);
  const [dataSource, setDataSource] = useState<Source>("synthetic");
  const [materials, setMaterials] = useState<MaterialItem[]>(INITIAL_MATERIALS);
  const [addMatOpen, setAddMatOpen] = useState(false);
  const [batches, setBatches] = useState<Batch[]>(INITIAL_BATCHES);
  const [runs, setRuns] = useState<Run[]>(RUNS);
  const [analyses, setAnalyses] = useState<Analysis[]>(ANALYSES);
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [weights, setWeights] = useState<Weights>(PRESETS[0].w);
  const [selectedBatchId, setSelectedBatchId] = useState("WF-001");
  const [optSub, setOptSub] = useState<"config" | "result">("config");
  const [result, setResult] = useState<ResultCtx>({
    runId: "WF-OPT-014",
    batchId: "WF-001",
    presetLabel: "Seimbang",
    forceInfeasible: false,
    weights: PRESETS[0].w,
  });
  const [matrix, setMatrixState] = useState<MatrixRow[]>(INITIAL_MATRIX);
  const [routes, setRoutesState] = useState<RouteCfg[]>(INITIAL_ROUTES);
  const [batchDetail, setBatchDetail] = useState<string | null>(null);
  const [routeEdit, setRouteEdit] = useState<RouteKey | null>(null);
  const [histTab, setHistTab] = useState<HistTab>("runs");
  const [toast, setToast] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [aiResult, setAiResult] = useState<AiInsightResult | null>(null);
  const [runSnapshot, setRunSnapshot] = useState<EvidenceContext | null>(null);
  const [liveSnap, setLiveSnap] = useState<Snapshot | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const facilityIdRef = useRef<string | null>(null);
  const matIdMapRef = useRef<Record<string, string>>({});
  const routeIdMapRef = useRef<Partial<Record<RouteKey, string>>>({});
  const batchUuidMapRef = useRef<Record<string, string>>({});
  const runUuidMapRef = useRef<Record<string, string>>({});
  const routesRef = useRef<RouteCfg[]>(INITIAL_ROUTES);
  const latestRunUuidRef = useRef<string | null>(null);
  const backendReadyRef = useRef(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 4000);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const setAuthView = useCallback((v: AuthView) => {
    setAuthViewState(v);
    window.history.replaceState(null, "", v === "register" ? "/register" : "/login");
  }, []);

  useEffect(() => {
    const onPop = () => {
      const path = window.location.pathname;
      if (path === "/register") {
        setAuthViewState("register");
      } else if (path === "/login") {
        setAuthViewState("login");
      } else {
        setView(pathToView(path));
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const loadRunSnapshot = useCallback(async (runId: string): Promise<EvidenceContext | null> => {
    try {
      const r = await apiFetch<any>(`/optimization/runs/${runId}`);
      const snapRoutes = r.input_snapshot?.routes || [];
      const allocs = r.allocations || [];
      const routeUsage: Record<string, number> = {};
      for (const a of allocs) {
        routeUsage[a.route_id] = (routeUsage[a.route_id] || 0) + Number(a.allocated_kg);
      }
      const ctx: EvidenceContext = {
        solver: { status: r.status === "optimal" ? "Optimal" : r.status === "feasible" ? "Feasible" : r.status },
        weights: r.weights,
        metrics: r.metrics,
        baseline_metrics: r.baseline_metrics,
        validation: r.validation_summary,
        routes: snapRoutes.map((sr: any) => {
          const allocated = Number((routeUsage[sr.route_id] || 0).toFixed(2));
          const cap = Number(sr.capacity_kg || 0);
          return {
            route_id: sr.route_id,
            route_name: sr.route_name,
            allocated_kg: allocated,
            capacity_kg: cap,
            utilization_rate: cap > 0 ? Number((allocated / cap).toFixed(4)) : 0,
          };
        }),
        allocations: allocs.map((a: any) => ({
          material_id: a.material_id,
          material_name: a.material?.name || "Material",
          route_id: a.route_id,
          allocated_kg: Number(a.allocated_kg),
        })),
      };
      setRunSnapshot(ctx);
      const builtSnap = buildLiveSnapshot(r, routesRef.current);
      if (builtSnap) setLiveSnap(builtSnap);
      return ctx;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [facilities, apiMaterials, apiRoutes, apiBatches, apiRuns, apiAi] = await Promise.all([
          apiFetch<{ id: string; name: string }[]>("/facilities"),
          apiFetch<{ id: string; name: string }[]>("/materials"),
          apiFetch<any[]>("/routes"),
          apiFetch<any[]>("/intakes"),
          apiFetch<any[]>("/optimization/runs"),
          apiFetch<any[]>("/ai/history").catch(() => []),
        ]);
        if (!active) return;
        backendReadyRef.current = true;

        if (facilities.length > 0) facilityIdRef.current = facilities[0].id;

        if (apiMaterials.length > 0) {
          const mMap: Record<string, string> = {};
          const mappedMats: MaterialItem[] = apiMaterials.map((m) => {
            const key = mapMaterialKey(m.name);
            mMap[key] = m.id;
            return { key, name: m.name };
          });
          matIdMapRef.current = mMap;
          syncRuntimeMaterials(mappedMats);
          setMaterials(mappedMats);
        }

        if (apiRoutes.length > 0) {
          const rMap: Partial<Record<RouteKey, string>> = {};
          const mappedRoutes: RouteCfg[] = apiRoutes.map((r) => {
            const key = mapRouteKey(r.name);
            rMap[key] = r.id;
            return {
              id: r.id,
              key,
              name: r.name,
              short: r.name,
              capacity: Number(r.capacity_kg),
              period: r.period_key === "week" ? "minggu" : "hari",
              description: r.description || "",
            };
          });
          routeIdMapRef.current = rMap;
          routesRef.current = mappedRoutes;
          setRoutesState(mappedRoutes);

          const mappedMatrix: MatrixRow[] = [];
          for (const r of apiRoutes) {
            const rKey = mapRouteKey(r.name);
            for (const p of r.materialProfiles || []) {
              const mKey = mapMaterialKey(p.material?.name || "");
              mappedMatrix.push({
                mat: mKey,
                route: rKey,
                compatible: Boolean(p.is_compatible),
                cost: Number(p.cost_per_kg),
                rec: Number(p.recovery_yield) * 100,
                res: Number(p.residual_yield) * 100,
              });
            }
          }
          if (mappedMatrix.length > 0) setMatrixState(mappedMatrix);
        }

        if (apiBatches.length > 0) {
          const bMap: Record<string, string> = {};
          const mappedBatches: Batch[] = apiBatches.map((b) => {
            const code = b.batch_code || b.id;
            bMap[code] = b.id;
            return {
              id: code,
              date: b.intake_date,
              source: b.data_source,
              notes: b.notes || undefined,
              materials: (b.items || []).map((it: any) => ({
                key: mapMaterialKey(it.material?.name || ""),
                kg: Number(it.quantity_kg),
              })),
            };
          });
          batchUuidMapRef.current = bMap;
          setBatches(mappedBatches);
          setSelectedBatchId(mappedBatches[0].id);
        }

        if (apiRuns.length > 0) {
          latestRunUuidRef.current = apiRuns[0].id;
          const rUuidMap: Record<string, string> = {};
          const mappedRuns = apiRuns.map((r) => {
            const shortId = r.id.slice(0, 12).toUpperCase();
            rUuidMap[shortId] = r.id;
            return {
              id: shortId,
              date: new Date(r.created_at).toLocaleDateString("id-ID", {
                day: "2-digit",
                month: "short",
              }),
              status: (r.status === "infeasible" || r.status === "error" ? "infeasible" : "optimal") as
                | "optimal"
                | "infeasible",
              preset: r.weights
                ? presetLabel({
                    w1: Math.round((r.weights.cost || 0) * 100),
                    w2: Math.round((r.weights.recovery || 0) * 100),
                    w3: Math.round((r.weights.residual || 0) * 100),
                  })
                : "Seimbang",
              source: (r.batch?.data_source || "synthetic") as Source,
              batchId: r.batch?.batch_code || r.batch_id,
            };
          });
          runUuidMapRef.current = rUuidMap;
          setRuns(mappedRuns);
          loadRunSnapshot(apiRuns[0].id);
        }

        if (apiAi.length > 0) {
          setAnalyses(
            apiAi.map((a) => ({
              id: a.id.slice(0, 10).toUpperCase(),
              runId: a.run_id.slice(0, 12).toUpperCase(),
              date: new Date(a.created_at).toLocaleDateString("id-ID", {
                day: "2-digit",
                month: "short",
              }),
              model: a.model || "Gemini",
              status: a.validation_status === "valid" ? "ok" : "skipped",
            })),
          );
          const validLatest = apiAi.find((a) => a.validation_status === "valid");
          if (validLatest) {
            apiFetch<any>(`/ai/analyses/${validLatest.id}`)
              .then((detail) => {
                if (active && detail?.output_json) {
                  setAiResult({
                    analysis_id: detail.id,
                    run_id: detail.run_id,
                    model: detail.model,
                    prompt_version: detail.prompt_version,
                    created_at: detail.created_at,
                    result: detail.output_json,
                  });
                  loadRunSnapshot(detail.run_id);
                }
              })
              .catch(() => {});
          }
        }
      } catch {
        // Fallback to prototype data when backend is offline
      }
    })();
    return () => {
      active = false;
    };
  }, [loadRunSnapshot]);

  const login = useCallback(
    (email: string, password = "Password123!") => {
      const name = email.split("@")[0]?.replace(/[._-]+/g, " ") || "Pengelola TPS3R";
      const formatted = name.replace(/\b\w/g, (c) => c.toUpperCase());
      const fallbackUser: UserSession = { name: formatted, role: "Pengelola TPS3R", email };

      if (backendReadyRef.current) {
        apiFetch<{ token: string; user: UserSession }>("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        })
          .then((res) => {
            localStorage.setItem("wasteflow_token", res.token);
            localStorage.setItem("wasteflow_user", JSON.stringify(res.user));
            setUser(res.user);
            setView("dashboard");
            window.history.pushState(null, "", "/");
            notify(`Selamat datang kembali, ${res.user.name}`);
          })
          .catch(() => {
            localStorage.setItem("wasteflow_user", JSON.stringify(fallbackUser));
            setUser(fallbackUser);
            setView("dashboard");
            window.history.pushState(null, "", "/");
            notify(`Selamat datang kembali, ${formatted}`);
          });
      } else {
        localStorage.setItem("wasteflow_user", JSON.stringify(fallbackUser));
        setUser(fallbackUser);
        setView("dashboard");
        window.history.pushState(null, "", "/");
        notify(`Selamat datang kembali, ${formatted}`);
      }
    },
    [notify],
  );

  const register = useCallback(
    (data: UserSession & { password?: string }) => {
      const apiRole = /admin/i.test(data.role) ? "admin" : "operator";
      if (backendReadyRef.current) {
        apiFetch<{ token: string; user: UserSession }>("/auth/register", {
          method: "POST",
          body: JSON.stringify({
            name: data.name,
            email: data.email,
            password: data.password || "Password123!",
            role: apiRole,
          }),
        })
          .then((res) => {
            localStorage.setItem("wasteflow_token", res.token);
            localStorage.setItem("wasteflow_user", JSON.stringify(res.user));
            setUser(res.user);
            setView("dashboard");
            window.history.pushState(null, "", "/");
            notify(`Akun ${res.user.name} berhasil dibuat`);
          })
          .catch(() => {
            localStorage.setItem("wasteflow_user", JSON.stringify(data));
            setUser(data);
            setView("dashboard");
            window.history.pushState(null, "", "/");
            notify(`Akun ${data.name} berhasil dibuat`);
          });
      } else {
        localStorage.setItem("wasteflow_user", JSON.stringify(data));
        setUser(data);
        setView("dashboard");
        window.history.pushState(null, "", "/");
        notify(`Akun ${data.name} berhasil dibuat`);
      }
    },
    [notify],
  );

  const logout = useCallback(() => {
    localStorage.removeItem("wasteflow_token");
    localStorage.removeItem("wasteflow_user");
    setUser(null);
    setAuthViewState("login");
    setNavOpen(false);
    window.history.pushState(null, "", "/login");
    notify("Anda telah keluar dari akun");
  }, [notify]);

  const go = useCallback((v: View) => {
    setView(v);
    setNavOpen(false);
    const target = VIEW_PATH[v];
    if (window.location.pathname !== target) {
      window.history.pushState(null, "", target);
    }
    window.scrollTo({ top: 0 });
  }, []);

  const addMaterial = useCallback(
    (rawName: string, rows: Omit<MatrixRow, "mat">[]) => {
      const name = rawName.trim();
      const base =
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "sampah";
      let key = base;
      let n = 2;
      while (materials.some((m) => m.key === key)) {
        key = `${base}-${n++}`;
      }
      const item: MaterialItem = { key, name };
      const nextMats = [...materials, item];
      syncRuntimeMaterials(nextMats);
      setMaterials(nextMats);
      setMatrixState((prev) => [...prev, ...rows.map((r) => ({ ...r, mat: key }))]);

      if (backendReadyRef.current) {
        apiFetch<{ id: string }>("/materials", {
          method: "POST",
          body: JSON.stringify({ name, unit: "kg" }),
        })
          .then((created) => {
            matIdMapRef.current[key] = created.id;
          })
          .catch((err) => notify(`Gagal simpan material ke server: ${err.message}`));
      }
      return item;
    },
    [materials, notify],
  );

  const jumpToAddMaterial = useCallback(() => {
    setIntakeOpen(false);
    setRouteEdit(null);
    setAddMatOpen(true);
    setView("facility");
    setNavOpen(false);
    window.history.pushState(null, "", "/facility");
  }, []);

  const addBatch = useCallback(
    (b: Omit<Batch, "id">) => {
      const code = `WF-${String(batches.length + 1).padStart(3, "0")}`;
      setBatches((prev) => [{ ...b, id: code }, ...prev]);
      setDemo((d) => (d === "empty" ? "optimal" : d));
      setSelectedBatchId((cur) => cur || code);

      if (backendReadyRef.current && facilityIdRef.current) {
        const items = b.materials
          .map((m) => ({
            material_id: matIdMapRef.current[m.key],
            quantity_kg: m.kg,
          }))
          .filter((it) => Boolean(it.material_id));

        if (items.length > 0) {
          apiFetch<{ id: string; batch_code: string }>("/intakes", {
            method: "POST",
            body: JSON.stringify({
              facility_id: facilityIdRef.current,
              batch_code: code,
              intake_date: b.date,
              data_source: b.source,
              notes: b.notes || undefined,
              items,
            }),
          })
            .then((created) => {
              batchUuidMapRef.current[created.batch_code || code] = created.id;
            })
            .catch((err) => notify(`Gagal sinkron batch ke server: ${err.message}`));
        }
      }
      return code;
    },
    [batches.length, notify],
  );

  const addRun = useCallback(
    (r: Run) => {
      setRuns((prev) => [r, ...prev.filter((x) => x.id !== r.id)]);
      if (backendReadyRef.current) {
        const batchUuid = batchUuidMapRef.current[r.batchId];
        if (batchUuid) {
          apiFetch<{ run_id: string }>("/optimization/run", {
            method: "POST",
            body: JSON.stringify({
              batch_id: batchUuid,
              weights: {
                cost: Number((weights.w1 / 100).toFixed(4)),
                recovery: Number((weights.w2 / 100).toFixed(4)),
                residual: Number((weights.w3 / 100).toFixed(4)),
              },
            }),
          })
            .then((created) => {
              if (created?.run_id) {
                latestRunUuidRef.current = created.run_id;
                runUuidMapRef.current[r.id] = created.run_id;
                loadRunSnapshot(created.run_id);
              }
            })
            .catch((err) => notify(`Run tersimpan lokal; server: ${err.message}`));
        }
      }
    },
    [weights, notify],
  );

  const setRoutes = useCallback((nextRoutes: RouteCfg[]) => {
    setRoutesState(nextRoutes);
    if (backendReadyRef.current) {
      for (const r of nextRoutes) {
        const uuid = routeIdMapRef.current[r.key] || r.id;
        if (uuid && uuid.includes("-")) {
          apiFetch(`/routes/${uuid}`, {
            method: "PUT",
            body: JSON.stringify({
              name: r.name,
              description: r.description,
              capacity_kg: r.capacity,
              period_key: r.period === "minggu" ? "week" : "day",
            }),
          }).catch(() => {});
        }
      }
    }
  }, []);

  const setMatrix = useCallback((nextMatrix: MatrixRow[]) => {
    setMatrixState(nextMatrix);
    if (backendReadyRef.current) {
      const byRoute: Partial<Record<RouteKey, MatrixRow[]>> = {};
      for (const row of nextMatrix) {
        if (!byRoute[row.route]) byRoute[row.route] = [];
        byRoute[row.route]!.push(row);
      }
      for (const [rKey, rows] of Object.entries(byRoute) as [RouteKey, MatrixRow[]][]) {
        const routeUuid = routeIdMapRef.current[rKey];
        if (!routeUuid) continue;
        const profiles = rows
          .map((row) => {
            const matUuid = matIdMapRef.current[row.mat];
            if (!matUuid) return null;
            return {
              material_id: matUuid,
              is_compatible: row.compatible,
              cost_per_kg: row.compatible ? row.cost : 0,
              recovery_yield: row.compatible ? Number((row.rec / 100).toFixed(4)) : 0,
              residual_yield: row.compatible ? Number((row.res / 100).toFixed(4)) : 0,
            };
          })
          .filter(Boolean);
        if (profiles.length > 0) {
          apiFetch(`/routes/${routeUuid}`, {
            method: "PUT",
            body: JSON.stringify({ profiles }),
          }).catch(() => {});
        }
      }
    }
  }, []);

  const generateAiAnalysis = useCallback(async () => {
    const runUuid = latestRunUuidRef.current;
    if (!backendReadyRef.current || !runUuid) {
      notify("Jalankan hitung alokasi terlebih dahulu agar AI dapat menganalisis snapshot server.");
      return false;
    }
    setAiLoading(true);
    try {
      const res = await apiFetch<AiInsightResult>(`/optimization/runs/${runUuid}/analysis`, {
        method: "POST",
        body: JSON.stringify({ analysis_type: "full" }),
      });
      setAiResult(res);
      loadRunSnapshot(res.run_id);
      setAnalyses((prev) => [
        {
          id: res.analysis_id.slice(0, 10).toUpperCase(),
          runId: res.run_id.slice(0, 12).toUpperCase(),
          date: new Date(res.created_at).toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "short",
          }),
          model: res.model || "Gemini",
          status: "ok",
        },
        ...prev,
      ]);
      notify("Penjelasan AI Gemini berhasil dibuat!");
      return true;
    } catch (err: any) {
      notify(`Gagal meminta penjelasan AI: ${err.message}`);
      return false;
    } finally {
      setAiLoading(false);
    }
  }, [notify, loadRunSnapshot]);

  const openBatch = useCallback(
    (id: string | null) => {
      setBatchDetail(id);
      go("waste");
    },
    [go],
  );
  const editRoute = useCallback(
    (k: RouteKey | null) => {
      setRouteEdit(k);
      go("facility");
    },
    [go],
  );
  const openResult = useCallback(
    (r: ResultCtx) => {
      setResult(r);
      setOptSub("result");
      const uuid = runUuidMapRef.current[r.runId];
      if (uuid) loadRunSnapshot(uuid);
      go("optimization");
    },
    [go, loadRunSnapshot],
  );

  return (
    <Ctx.Provider
      value={{
        user,
        authView,
        setAuthView,
        login,
        register,
        logout,
        view,
        go,
        demo,
        setDemo,
        dataSource,
        setDataSource,
        materials,
        addMaterial,
        addMatOpen,
        setAddMatOpen,
        jumpToAddMaterial,
        batches: demo === "empty" ? [] : batches,
        addBatch,
        runs: demo === "empty" ? [] : runs,
        addRun,
        analyses: demo === "empty" ? [] : analyses,
        intakeOpen,
        openIntake: () => setIntakeOpen(true),
        closeIntake: () => setIntakeOpen(false),
        weights,
        setWeights,
        selectedBatchId,
        setSelectedBatchId,
        optSub,
        setOptSub,
        result,
        openResult,
        matrix,
        setMatrix,
        routes,
        setRoutes,
        batchDetail,
        openBatch,
        routeEdit,
        editRoute,
        histTab,
        setHistTab,
        toast,
        notify,
        navOpen,
        setNavOpen,
        aiResult,
        runSnapshot,
        liveSnap,
        aiLoading,
        generateAiAnalysis,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
