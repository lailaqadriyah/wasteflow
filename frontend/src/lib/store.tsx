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
  INITIAL_MATRIX,
  INITIAL_ROUTES,
  PRESETS,
  RUNS,
  type Analysis,
  type RouteCfg,
  type RouteKey,
  type Batch,
  type DemoState,
  type MaterialKey,
  type MatrixRow,
  type Run,
  type Source,
  type View,
  type Weights,
  presetLabel,
} from "./data";
import type { EvidenceContext } from "./evidence";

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
  return "residu";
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

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "operator";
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
  view: View;
  go: (v: View) => void;
  demo: DemoState;
  setDemo: (d: DemoState) => void;
  dataSource: Source;
  setDataSource: (s: Source) => void;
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
  user: AuthUser | null;
  authOpen: boolean;
  authMode: "login" | "register";
  setAuthMode: (m: "login" | "register") => void;
  openAuth: (mode?: "login" | "register") => void;
  closeAuth: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role: "admin" | "operator") => Promise<void>;
  logout: () => void;
  aiResult: AiInsightResult | null;
  runSnapshot: EvidenceContext | null;
  aiLoading: boolean;
  generateAiAnalysis: () => Promise<boolean>;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error("Store missing");
  return s;
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View>(() => pathToView(window.location.pathname));
  const [demo, setDemo] = useState<DemoState>("optimal");
  const [dataSource, setDataSource] = useState<Source>("synthetic");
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
    presetLabel: "Balanced",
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
  const [aiLoading, setAiLoading] = useState(false);
  const latestRunUuidRef = useRef<string | null>(null);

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
      return ctx;
    } catch {
      return null;
    }
  }, []);
  const [authOpen, setAuthOpen] = useState(() => {
    const p = window.location.pathname;
    return p === "/login" || p === "/register";
  });
  const [authMode, setAuthModeState] = useState<"login" | "register">(() =>
    window.location.pathname === "/register" ? "register" : "login",
  );
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem("wasteflow_user");
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const p = window.location.pathname;
    if (p !== "/login" && p !== "/register") {
      const target = VIEW_PATH[pathToView(p)];
      if (p !== target) window.history.replaceState(null, "", target);
    }
    const onPop = () => {
      const path = window.location.pathname;
      if (path === "/login" || path === "/register") {
        setAuthOpen(true);
        setAuthModeState(path === "/register" ? "register" : "login");
      } else {
        setAuthOpen(false);
        setView(pathToView(path));
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Backend UUID mappings (kept internal so UI types remain unchanged)
  const facilityIdRef = useRef<string | null>(null);
  const matIdMapRef = useRef<Partial<Record<MaterialKey, string>>>({});
  const routeIdMapRef = useRef<Partial<Record<RouteKey, string>>>({});
  const batchUuidMapRef = useRef<Record<string, string>>({});
  const backendReadyRef = useRef(false);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 4000);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Hydrate initial state from Express + MySQL if available
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [facilities, materials, apiRoutes, apiBatches, apiRuns, apiAi] = await Promise.all([
          apiFetch<{ id: string; name: string }[]>("/facilities"),
          apiFetch<{ id: string; name: string }[]>("/materials"),
          apiFetch<any[]>("/routes"),
          apiFetch<any[]>("/intakes"),
          apiFetch<any[]>("/optimization/runs"),
          apiFetch<any[]>("/ai/history").catch(() => []),
        ]);

        if (!active) return;
        backendReadyRef.current = true;

        if (facilities.length > 0) {
          facilityIdRef.current = facilities[0].id;
        }

        const matMap: Partial<Record<MaterialKey, string>> = {};
        for (const m of materials) {
          matMap[mapMaterialKey(m.name)] = m.id;
        }
        matIdMapRef.current = matMap;

        if (apiRoutes.length > 0) {
          const rMap: Partial<Record<RouteKey, string>> = {};
          const mappedRoutes: RouteCfg[] = apiRoutes.map((r) => {
            const key = mapRouteKey(r.name);
            rMap[key] = r.id;
            return {
              id: r.id,
              key,
              name: r.name,
              short: r.name.split(" ")[0],
              capacity: Number(r.capacity_kg),
              period: r.period_key === "week" ? "minggu" : "hari",
              description: r.description || "",
            };
          });
          routeIdMapRef.current = rMap;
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
          if (mappedMatrix.length > 0) {
            setMatrixState(mappedMatrix);
          }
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
          const mappedRuns: Run[] = apiRuns.map((r) => ({
            id: r.id.slice(0, 12).toUpperCase(),
            date: new Date(r.created_at).toLocaleDateString("id-ID", {
              day: "2-digit",
              month: "short",
            }),
            status: r.status === "infeasible" || r.status === "error" ? "infeasible" : "optimal",
            preset: r.weights
              ? presetLabel({
                  w1: Math.round((r.weights.cost || 0) * 100),
                  w2: Math.round((r.weights.recovery || 0) * 100),
                  w3: Math.round((r.weights.residual || 0) * 100),
                })
              : "Balanced",
            source: r.batch?.data_source || "synthetic",
            batchId: r.batch?.batch_code || r.batch_id,
          }));
          setRuns(mappedRuns);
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
        // Backend offline: keep Figma Make initial prototype data silently
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const go = useCallback((v: View) => {
    setView(v);
    setAuthOpen(false);
    setNavOpen(false);
    const target = VIEW_PATH[v];
    if (window.location.pathname !== target) {
      window.history.pushState(null, "", target);
    }
    window.scrollTo({ top: 0 });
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
              if (created?.run_id) latestRunUuidRef.current = created.run_id;
            })
            .catch((err) => notify(`Run tersimpan lokal; server: ${err.message}`));
        }
      }
    },
    [weights, notify],
  );

  const setRoutes = useCallback(
    (nextRoutes: RouteCfg[]) => {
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
    },
    [],
  );

  const setMatrix = useCallback(
    (nextMatrix: MatrixRow[]) => {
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
    },
    [],
  );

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
      go("optimization");
    },
    [go],
  );

  const openAuth = useCallback((mode: "login" | "register" = "login") => {
    setAuthModeState(mode);
    setAuthOpen(true);
    window.history.pushState(null, "", mode === "register" ? "/register" : "/login");
  }, []);

  const closeAuth = useCallback(() => {
    setAuthOpen(false);
    window.history.pushState(null, "", VIEW_PATH[view]);
  }, [view]);

  const setAuthMode = useCallback((mode: "login" | "register") => {
    setAuthModeState(mode);
    window.history.replaceState(null, "", mode === "register" ? "/register" : "/login");
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch<{ token: string; user: AuthUser }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem("wasteflow_token", res.token);
      localStorage.setItem("wasteflow_user", JSON.stringify(res.user));
      setUser(res.user);
      setAuthOpen(false);
      window.history.pushState(null, "", "/");
      notify(`Selamat datang, ${res.user.name}`);
    },
    [notify],
  );

  const register = useCallback(
    async (name: string, email: string, password: string, role: "admin" | "operator") => {
      const res = await apiFetch<{ token: string; user: AuthUser }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password, role }),
      });
      localStorage.setItem("wasteflow_token", res.token);
      localStorage.setItem("wasteflow_user", JSON.stringify(res.user));
      setUser(res.user);
      setAuthOpen(false);
      window.history.pushState(null, "", "/");
      notify(`Akun ${res.user.name} berhasil dibuat`);
    },
    [notify],
  );

  const logout = useCallback(() => {
    localStorage.removeItem("wasteflow_token");
    localStorage.removeItem("wasteflow_user");
    setUser(null);
    notify("Anda telah keluar");
  }, [notify]);

  const generateAiAnalysis = useCallback(async () => {
    const runUuid = latestRunUuidRef.current;
    if (!backendReadyRef.current || !runUuid) {
      notify("Jalankan optimasi terlebih dahulu agar AI dapat menganalisis snapshot server.");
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
      notify("Analisis AI Gemini berhasil dibuat!");
      return true;
    } catch (err: any) {
      notify(`Gagal meminta analisis AI: ${err.message}`);
      return false;
    } finally {
      setAiLoading(false);
    }
  }, [notify]);

  return (
    <Ctx.Provider
      value={{
        view,
        go,
        demo,
        setDemo,
        dataSource,
        setDataSource,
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
        user,
        authOpen,
        authMode,
        setAuthMode,
        openAuth,
        closeAuth,
        login,
        register,
        logout,
        aiResult,
        runSnapshot,
        aiLoading,
        generateAiAnalysis,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
