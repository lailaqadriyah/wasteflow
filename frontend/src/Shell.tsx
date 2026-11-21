import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Building2,
  Check,
  History,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PackageOpen,
  Route,
  SlidersHorizontal,
  Sparkles,
  GitCompareArrows,
  UserRound,
  X,
} from "lucide-react";
import { useStore } from "./lib/store";
import type { DemoState, View } from "./lib/data";
import { cn, SourceBadge } from "./ui";
import wasteflowMark from "./assets/wasteflow-mark.png";

type Sub = { label: string; active: boolean; on: () => void };
function useSubs(): Partial<Record<View, Sub[]>> {
  const s = useStore();
  return {
    waste: [
      {
        label: "Intake Batches",
        active: !s.batchDetail && !s.intakeOpen,
        on: () => s.openBatch(null),
      },
      {
        label: "New Intake",
        active: s.intakeOpen,
        on: () => {
          s.openBatch(null);
          s.openIntake();
        },
      },
      {
        label: "Batch Detail",
        active: !!s.batchDetail,
        on: () => s.openBatch(s.batchDetail ?? s.batches[0]?.id ?? null),
      },
    ],
    facility: [
      { label: "Treatment Routes", active: !s.routeEdit, on: () => s.editRoute(null) },
      {
        label: "Edit Treatment Route",
        active: !!s.routeEdit,
        on: () => s.editRoute(s.routeEdit ?? "sorting"),
      },
    ],
    optimization: [
      {
        label: "New Optimization",
        active: s.optSub === "config",
        on: () => {
          s.setOptSub("config");
          s.go("optimization");
        },
      },
      {
        label: "Run Detail",
        active: s.optSub === "result",
        on: () => {
          s.setOptSub("result");
          s.go("optimization");
        },
      },
    ],
    history: [
      {
        label: "Optimization Runs",
        active: s.histTab === "runs",
        on: () => {
          s.setHistTab("runs");
          s.go("history");
        },
      },
      {
        label: "AI Analyses",
        active: s.histTab === "ai",
        on: () => {
          s.setHistTab("ai");
          s.go("history");
        },
      },
    ],
  };
}

export const NAV: { id: View; label: string; icon: typeof History }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "waste", label: "Waste Management", icon: PackageOpen },
  { id: "facility", label: "Facility Configuration", icon: Route },
  { id: "optimization", label: "Optimization", icon: SlidersHorizontal },
  { id: "scenario", label: "Scenario Analysis", icon: GitCompareArrows },
  { id: "ai", label: "AI Insights", icon: Sparkles },
  { id: "history", label: "History", icon: History },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <img src={wasteflowMark} alt="" aria-hidden className="h-9 w-auto shrink-0 object-contain" />
      <span className="text-[20px] font-medium leading-none tracking-[-0.025em]">
        <span className="text-ink">Waste</span>
        <span className="text-deep-forest">Flow</span>
      </span>
    </div>
  );
}

const DEMOS: { id: DemoState; label: string }[] = [
  { id: "optimal", label: "Optimal" },
  { id: "infeasible", label: "Infeasible" },
  { id: "offline", label: "AI Offline" },
  { id: "empty", label: "Empty State" },
];

function Sidebar() {
  const { view, go, demo, setDemo, navOpen, setNavOpen, openBatch, editRoute } = useStore();
  const subs = useSubs();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!navOpen) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setNavOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen, setNavOpen]);

  return (
    <>
      <div
        aria-hidden
        onClick={() => setNavOpen(false)}
        className={cn(
          "fixed inset-0 z-30 bg-ink/30 transition-opacity duration-200 md:hidden",
          navOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <aside
        id="sidebar"
        aria-label="Sidebar"
        className={cn(
          "fixed inset-y-0 start-0 z-40 flex w-64 flex-col overflow-y-auto border-e border-line bg-rail px-4 py-5",
          "transition-[translate,visibility] duration-200 ease-out max-md:shadow-drawer",
          navOpen ? "translate-x-0 visible" : "max-md:invisible max-md:-translate-x-full",
        )}
      >
        <div className="mb-8 flex h-8 items-center justify-between ps-2">
          <Brand />
          <button
            ref={closeRef}
            type="button"
            aria-label="Tutup navigasi"
            onClick={() => setNavOpen(false)}
            className="inline-flex size-10 items-center justify-center rounded-full md:hidden"
          >
            <X className="size-5" strokeWidth={1.5} />
          </button>
        </div>

        <nav aria-label="Navigasi utama" className="flex flex-col gap-1">
          {NAV.map(({ id, label, icon: Icon }) => {
            const active = view === id;
            const children = active ? subs[id] : undefined;
            return (
              <div key={id}>
                <button
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() =>
                    id === "waste" ? openBatch(null) : id === "facility" ? editRoute(null) : go(id)
                  }
                  className={cn(
                    "flex min-h-11 w-full items-center gap-3 rounded-[22px] border px-3.5 text-start text-[14px] transition-[background-color,border-color,color,scale] duration-150 ease-out active:scale-[0.96]",
                    active
                      ? "border-sage-leaf bg-soft-meadow font-medium text-deep-forest"
                      : "border-transparent text-slate hover:bg-paper hover:text-ink",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-[18px] shrink-0",
                      active && (id === "ai" ? "text-violet" : "text-deep-forest"),
                    )}
                    strokeWidth={1.5}
                    aria-hidden
                  />
                  {label}
                </button>
                {children && (
                  <ul
                    aria-label={`Sub-halaman ${label}`}
                    className="mb-1 ms-[25px] mt-1 border-s border-line ps-3"
                  >
                    {children.map((c) => (
                      <li key={c.label}>
                        <button
                          type="button"
                          aria-current={c.active ? "true" : undefined}
                          onClick={c.on}
                          className={cn(
                            "relative flex min-h-9 w-full items-center rounded-lg px-2.5 text-start text-[13px] transition-colors duration-150",
                            c.active
                              ? "font-medium text-deep-forest before:absolute before:-start-[13px] before:inset-y-2 before:w-0.5 before:rounded-full before:bg-deep-forest"
                              : "text-slate hover:bg-paper hover:text-ink",
                          )}
                        >
                          {c.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>

        <div className="mt-auto space-y-4">
          <fieldset className="rounded-2xl border border-line bg-paper p-3">
            <legend className="eyebrow px-1 text-stone">Status demo</legend>
            <div role="radiogroup" aria-label="Status demo" className="flex flex-col">
              {DEMOS.map((d) => {
                const active = demo === d.id;
                return (
                  <label
                    key={d.id}
                    className={cn(
                      "flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-[13px] transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink",
                      active ? "font-medium text-ink" : "text-slate hover:bg-rail",
                    )}
                  >
                    <input
                      type="radio"
                      name="demo-state"
                      className="sr-only"
                      checked={active}
                      onChange={() => setDemo(d.id)}
                    />
                    <span
                      aria-hidden
                      className={cn(
                        "inline-flex size-4 items-center justify-center rounded-full border",
                        active ? "border-deep-forest bg-deep-forest" : "border-ink/40",
                      )}
                    >
                      {active && <Check className="size-2.5 text-paper" strokeWidth={2.5} />}
                    </span>
                    {d.label}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <p className="flex items-center gap-2 rounded-[22px] border border-line bg-paper px-3 py-2 text-[12px] font-medium">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-sage-leaf" />
            Solver: PuLP LP • Siap
          </p>
        </div>
      </aside>
    </>
  );
}

function Topbar() {
  const { view, dataSource, setDataSource, setNavOpen, navOpen, user, openAuth, logout } = useStore();
  const label = NAV.find((n) => n.id === view)!.label;
  const sub = useSubs()[view]?.find((c) => c.active)?.label;
  return (
    <div className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-paper/95 px-4 backdrop-blur-sm md:px-8">
      <button
        type="button"
        aria-label="Buka navigasi"
        aria-expanded={navOpen}
        aria-controls="sidebar"
        onClick={() => setNavOpen(true)}
        className="-ms-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-[scale] duration-150 active:scale-[0.96] md:hidden"
      >
        <Menu className="size-5" strokeWidth={1.5} />
      </button>
      <span className="min-w-0 truncate text-[14px] font-medium sm:hidden">{sub ?? label}</span>
      <nav aria-label="Breadcrumb" className="eyebrow hidden min-w-0 truncate text-slate sm:block">
        WasteFlow{" "}
        <span aria-hidden className="mx-1.5 text-stone">
          /
        </span>
        {sub ? (
          <>
            {label}{" "}
            <span aria-hidden className="mx-1.5 text-stone">
              /
            </span>
            <span aria-current="page" className="text-ink">
              {sub}
            </span>
          </>
        ) : (
          <span aria-current="page" className="text-ink">
            {label}
          </span>
        )}
      </nav>
      <div className="ms-auto flex items-center gap-2">
        <span className="hidden items-center gap-2 whitespace-nowrap rounded-[22px] border border-line bg-paper px-3 py-1.5 text-[13px] lg:inline-flex">
          <Building2 className="size-4" strokeWidth={1.5} aria-hidden />
          TPS3R Demo • Padang
        </span>
        <button
          type="button"
          onClick={() => setDataSource(dataSource === "field" ? "synthetic" : "field")}
          title="Klik untuk mengganti sumber data tampilan"
          aria-label={`Sumber data: ${dataSource === "field" ? "Field Data" : "Synthetic Data"}. Klik untuk mengganti.`}
          className="rounded-[22px] transition-[scale] duration-150 active:scale-[0.96]"
        >
          <SourceBadge source={dataSource} />
        </button>
        {user ? (
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 whitespace-nowrap rounded-[22px] border border-line bg-rail px-3 py-1.5 text-[13px] md:inline-flex">
              <UserRound className="size-4 text-deep-forest" strokeWidth={1.5} aria-hidden />
              <span>{user.name}</span>
              <span className="rounded-full bg-soft-meadow px-2 py-0.5 text-[10px] font-medium uppercase text-deep-forest">
                {user.role}
              </span>
            </span>
            <button
              type="button"
              onClick={logout}
              title="Keluar"
              className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-[22px] border border-line bg-paper px-3 text-[12px] font-medium text-slate transition-colors hover:bg-rail hover:text-ink"
            >
              <LogOut className="size-3.5" strokeWidth={1.5} aria-hidden />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={openAuth}
            className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-[22px] border border-sage-leaf bg-soft-meadow px-3.5 text-[13px] font-medium text-deep-forest transition-[background-color,scale] duration-150 hover:bg-soft-meadow-hover active:scale-[0.96]"
          >
            <LogIn className="size-3.5" strokeWidth={1.75} aria-hidden />
            Masuk / Daftar
          </button>
        )}
      </div>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <Sidebar />
      <div className="md:ps-64">
        <Topbar />
        <main id="main" className="mx-auto w-full max-w-[1360px] px-4 py-8 md:px-8 md:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}

export function Toast() {
  const { toast } = useStore();
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    if (toast) setShown(toast);
  }, [toast]);
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4 transition-[opacity,translate] duration-200 ease-out",
        toast ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
      )}
    >
      <p className="flex items-center gap-2 rounded-[22px] bg-deep-forest px-4 py-2.5 text-[13px] font-medium text-paper shadow-float">
        <Check className="size-4 text-soft-meadow" strokeWidth={2} aria-hidden />
        {shown}
      </p>
    </div>
  );
}
