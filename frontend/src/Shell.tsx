import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Building2,
  Check,
  History,
  LayoutDashboard,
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
import type { View } from "./lib/data";
import { cn, SourceBadge } from "./ui";
import wasteflowMark from "./assets/wasteflow-mark.png";

// Seven menus in the order of the daily workflow.
export const NAV: { id: View; label: string; icon: typeof History }[] = [
  { id: "dashboard", label: "Beranda", icon: LayoutDashboard },
  { id: "waste", label: "Sampah Masuk", icon: PackageOpen },
  { id: "facility", label: "Jalur Pengolahan", icon: Route },
  { id: "optimization", label: "Hitung Alokasi", icon: SlidersHorizontal },
  { id: "scenario", label: "Bandingkan Skenario", icon: GitCompareArrows },
  { id: "ai", label: "Penjelasan AI", icon: Sparkles },
  { id: "history", label: "Riwayat", icon: History },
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

function Sidebar() {
  const { view, go, navOpen, setNavOpen, openBatch, editRoute, setOptSub, logout } = useStore();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!navOpen) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setNavOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen, setNavOpen]);

  const open = (id: View) => {
    if (id === "waste") openBatch(null);
    else if (id === "facility") editRoute(null);
    else if (id === "optimization") {
      setOptSub("config");
      go(id);
    } else go(id);
  };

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

        <nav aria-label="Menu utama" className="flex flex-col gap-1">
          {NAV.map(({ id, label, icon: Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => open(id)}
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
            );
          })}
        </nav>

        <div className="mt-auto pt-4">
          <button
            type="button"
            onClick={logout}
            className="flex min-h-11 w-full items-center gap-3 rounded-[22px] border border-line bg-paper px-3.5 text-start text-[14px] text-slate transition-[background-color,color,scale] duration-150 hover:bg-danger-50 hover:text-danger active:scale-[0.96]"
          >
            <LogOut className="size-[18px] shrink-0" strokeWidth={1.5} aria-hidden />
            Keluar
          </button>
        </div>
      </aside>
    </>
  );
}

function Topbar() {
  const { view, dataSource, setDataSource, setNavOpen, navOpen, user, logout } = useStore();
  const label = NAV.find((n) => n.id === view)!.label;
  return (
    <div className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-paper/95 px-4 backdrop-blur-sm md:px-8">
      <button
        type="button"
        aria-label="Buka menu"
        aria-expanded={navOpen}
        aria-controls="sidebar"
        onClick={() => setNavOpen(true)}
        className="-ms-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-[scale] duration-150 active:scale-[0.96] md:hidden"
      >
        <Menu className="size-5" strokeWidth={1.5} />
      </button>
      <span className="min-w-0 truncate text-[14px] font-medium sm:hidden">{label}</span>
      <nav
        aria-label="Posisi halaman"
        className="eyebrow hidden min-w-0 truncate text-slate sm:block"
      >
        WasteFlow{" "}
        <span aria-hidden className="mx-1.5 text-stone">
          /
        </span>
        <span aria-current="page" className="text-ink">
          {label}
        </span>
      </nav>
      <div className="ms-auto flex items-center gap-2">
        <span className="hidden items-center gap-2 whitespace-nowrap rounded-[22px] border border-line bg-paper px-3 py-1.5 text-[13px] lg:inline-flex">
          <Building2 className="size-4" strokeWidth={1.5} aria-hidden />
          TPS3R Demo • Padang
        </span>
        <button
          type="button"
          onClick={() => setDataSource(dataSource === "field" ? "synthetic" : "field")}
          title="Klik untuk mengganti sumber data yang ditampilkan"
          aria-label={`Sumber data: ${dataSource === "field" ? "Data Lapangan" : "Data Simulasi"}. Klik untuk mengganti.`}
          className="rounded-[22px] transition-[scale] duration-150 active:scale-[0.96]"
        >
          <SourceBadge source={dataSource} />
        </button>
        <span className="hidden items-center gap-2 whitespace-nowrap rounded-[22px] border border-line bg-rail px-3 py-1.5 text-[13px] md:inline-flex">
          <UserRound className="size-4" strokeWidth={1.5} aria-hidden />
          {user?.name ?? "Pengelola TPS3R"}
        </span>
        <button
          type="button"
          onClick={logout}
          title="Keluar ke halaman masuk"
          aria-label="Keluar"
          className="hidden items-center gap-1.5 whitespace-nowrap rounded-[22px] border border-line bg-paper px-3 py-1.5 text-[13px] text-slate transition-[background-color,color,scale] duration-150 hover:border-danger-200 hover:bg-danger-50 hover:text-danger active:scale-[0.96] md:inline-flex"
        >
          <LogOut className="size-3.5" strokeWidth={1.75} aria-hidden />
          Keluar
        </button>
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
