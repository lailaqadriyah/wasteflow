import { useEffect, useRef, useState } from "react";
import { CloudOff, Loader2, RefreshCw, TriangleAlert } from "lucide-react";
import { useStore } from "./lib/store";
import {
  BASELINE_KPI,
  BASE_ALLOC,
  BASE_KPI,
  matName,
  routeName,
  type Batch,
  type RouteCfg,
} from "./lib/data";
import { fmtKg, fmtNum, fmtPct, fmtRp, fmtSigned } from "./lib/format";
import type { Issue } from "./lib/diagnose";
import { Btn, Card, ChartPanel, StatusPill, Table, cn, td, th } from "./ui";

export const SERIES = { baseline: "#2563EB", optimizer: "#14532D", accent: "#58A65C" };

/* ---------- Run snapshot (scaled from the PuLP reference solution) ---------- */
export function snapshot(total: number, routes: RouteCfg[]) {
  const f = total / BASE_KPI.total;
  const kpi = { cost: BASE_KPI.cost * f, rec: BASE_KPI.rec * f, res: BASE_KPI.res * f, total };
  const base = {
    cost: BASELINE_KPI.cost * f,
    rec: BASELINE_KPI.rec * f,
    res: BASELINE_KPI.res * f,
  };
  const alloc = BASE_ALLOC.map((a) => ({
    ...a,
    kg: a.kg * f,
    rec: a.rec * f,
    res: a.res * f,
    cost: a.cost * f,
  }));
  const util = routes.map((r) => ({
    route: r,
    used: alloc.filter((a) => a.route === r.key).reduce((s, a) => s + a.kg, 0),
    cap: r.capacity,
  }));
  return { kpi, base, alloc, util };
}
export type Snapshot = ReturnType<typeof snapshot>;

export function buildLiveSnapshot(runDetail: any, routes: RouteCfg[]): Snapshot | null {
  if (!runDetail?.metrics) return null;
  const m = runDetail.metrics;
  const b = runDetail.baseline_metrics || m;
  const kpi = {
    cost: Number(m.total_cost_rp || 0),
    rec: Number(m.recovered_kg || 0),
    res: Number(m.residual_kg || 0),
    total: Number(m.total_input_kg || 0),
  };
  const base = {
    cost: Number(b.total_cost_rp || 0),
    rec: Number(b.recovered_kg || 0),
    res: Number(b.residual_kg || 0),
  };

  const routeKeyById = new Map<string, RouteCfg["key"]>();
  for (const r of routes) routeKeyById.set(r.id, r.key);

  const alloc = (runDetail.allocations || []).map((a: any) => {
    const kg = Number(a.allocated_kg || 0);
    const ps = a.parameter_snapshot || {};
    const matNameStr = (a.material?.name || "").toLowerCase();
    const matKey = matNameStr.includes("organik")
      ? "organik"
      : matNameStr.includes("plastik")
        ? "plastik"
        : matNameStr.includes("kertas") || matNameStr.includes("kardus")
          ? "kertas"
          : "residu";
    const rNameStr = (a.route?.name || "").toLowerCase();
    const rKey =
      routeKeyById.get(a.route_id) ||
      (rNameStr.includes("kompos") || rNameStr.includes("compost")
        ? "composting"
        : rNameStr.includes("pilah") || rNameStr.includes("sort")
          ? "sorting"
          : "residual");
    return {
      mat: matKey,
      route: rKey,
      kg,
      rec: kg * Number(ps.recovery_yield || 0),
      res: kg * Number(ps.residual_yield || 0),
      cost: kg * Number(ps.cost_per_kg || 0),
    };
  });

  const util = routes.map((r) => ({
    route: r,
    used: alloc.filter((a: any) => a.route === r.key).reduce((s: number, a: any) => s + a.kg, 0),
    cap: r.capacity,
  }));

  return { kpi, base, alloc, util };
}

/* ---------- Allocation table ---------- */
export function AllocationTable({ snap }: { snap: Snapshot }) {
  const { alloc, kpi } = snap;
  return (
    <>
      <Table label="Tabel alokasi per material dan jalur" className="min-w-[600px]">
        <thead>
          <tr className="border-b border-line">
            <th className={th}>Jenis Sampah</th>
            <th className={th}>Jalur Tujuan</th>
            <th className={`${th} text-end`}>Berat (kg)</th>
            <th className={`${th} text-end`}>Hasil Daur Ulang (kg)</th>
            <th className={`${th} text-end`}>Sisa (kg)</th>
            <th className={`${th} text-end`}>Biaya (Rp)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {alloc.map((a, i) => (
            <tr key={i}>
              <td className={td}>{matName(a.mat)}</td>
              <td className={`${td} text-slate`}>{routeName(a.route)}</td>
              <td className={`${td} whitespace-nowrap text-end font-medium`}>{fmtNum(a.kg, 1)}</td>
              <td className={`${td} whitespace-nowrap text-end`}>{fmtNum(a.rec, 1)}</td>
              <td className={`${td} whitespace-nowrap text-end`}>{fmtNum(a.res, 1)}</td>
              <td className={`${td} whitespace-nowrap text-end`}>{fmtRp(a.cost)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-line">
            <td className={`${td} font-medium`} colSpan={2}>
              Total
            </td>
            <td className={`${td} whitespace-nowrap text-end text-[15px] font-medium`}>
              {fmtKg(alloc.reduce((s, a) => s + a.kg, 0))}
            </td>
            <td className={`${td} whitespace-nowrap text-end font-medium`}>{fmtKg(kpi.rec)}</td>
            <td className={`${td} whitespace-nowrap text-end font-medium`}>{fmtKg(kpi.res)}</td>
            <td className={`${td} whitespace-nowrap text-end font-medium`}>{fmtRp(kpi.cost)}</td>
          </tr>
        </tfoot>
      </Table>
      <p className="mt-3 text-[12px] text-stone">
        Selisih {fmtKg(kpi.total - kpi.rec - kpi.res)} adalah susut proses (kadar air dan penyusutan
        massa) sesuai aturan hasil per jalur.
      </p>
    </>
  );
}

/* ---------- Infeasible diagnostic ---------- */
export function InfeasibleAlert({ issues, compact }: { issues: Issue[]; compact?: boolean }) {
  const { go, editRoute, setOptSub } = useStore();
  const main = issues[0];
  return (
    <section
      role="alert"
      aria-labelledby="infeasible-title"
      className="rounded-2xl border border-danger-200 bg-danger-50 p-5 sm:p-6"
    >
      <div className="flex items-start gap-4">
        <span
          aria-hidden
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-danger text-paper"
        >
          <TriangleAlert className="size-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <p className="eyebrow text-danger">Status: Kapasitas Tidak Cukup</p>
          <h2
            id="infeasible-title"
            className="mt-1 text-[19px] leading-snug tracking-[-0.015em] text-ink"
          >
            Rekomendasi belum bisa dibuat. Periksa kapasitas dan kecocokan jalur.
          </h2>
          <p className="mt-2 max-w-[68ch] text-[14px] text-ink/80">
            WasteFlow tidak menemukan cara membagi sampah yang memenuhi semua batas, sehingga tabel
            pembagian tidak ditampilkan.
          </p>
        </div>
      </div>

      <ul className="mt-5 space-y-3">
        {issues.map((i) => (
          <li key={i.title} className="rounded-xl border border-danger-200 bg-paper p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[15px] font-medium">{i.title}</p>
              <code className="rounded-md bg-danger-50 px-2 py-0.5 font-mono text-[12px] text-danger">
                {i.constraint}
              </code>
            </div>
            <p className="mt-1.5 text-[14px] text-slate">{i.detail}</p>
            {i.metrics && !compact && (
              <dl className="mt-3 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
                {i.metrics.map(([k, v]) => (
                  <div key={k} className="bg-paper px-3 py-2.5">
                    <dt className="eyebrow text-slate">{k}</dt>
                    <dd
                      className={cn(
                        "tnum mt-0.5 text-[18px] font-medium tracking-[-0.02em]",
                        k.startsWith("Kelebihan") && "text-danger",
                      )}
                    >
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-5 flex flex-wrap items-center gap-3 max-sm:[&>button]:flex-1">
        <Btn
          onClick={() =>
            main?.kind === "capacity" || main?.kind === "period" ? editRoute(null) : go("facility")
          }
          trailing={<span aria-hidden>→</span>}
        >
          Buka Jalur Pengolahan
        </Btn>
        <Btn
          variant="secondary"
          onClick={() => {
            setOptSub("config");
            go("optimization");
          }}
        >
          Ubah Pengaturan Hitung
        </Btn>
      </div>
    </section>
  );
}

/* ---------- AI offline fallback ---------- */
export function AiFallback({ compact }: { compact?: boolean }) {
  const { demo, go, setOptSub, notify } = useStore();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const retry = () => {
    setLoading(true);
    timer.current = window.setTimeout(() => {
      setLoading(false);
      if (demo === "offline") setFailed(true);
      else notify("Penjelasan AI kembali tersedia");
    }, 1100);
  };
  return (
    <Card
      tone="rail"
      role="status"
      aria-live="polite"
      className={cn("flex flex-col gap-4", !compact && "sm:flex-row sm:items-center")}
    >
      <span
        aria-hidden
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-violet-200 bg-paper"
      >
        <CloudOff className="size-5 text-violet" strokeWidth={1.5} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-[16px] tracking-[-0.01em]">Penjelasan AI sementara tidak tersedia</h2>
        <p className="mt-1 max-w-[60ch] text-[13px] text-slate">
          {failed ? "Layanan AI masih belum merespons. " : "Layanan AI tidak merespons. "}
          Hasil hitungan dan tabel pembagian tetap berlaku karena dihitung oleh WasteFlow, bukan
          oleh AI.
        </p>
      </div>
      <div className="flex flex-wrap gap-2 max-sm:[&>button]:flex-1">
        <Btn
          size="sm"
          onClick={retry}
          disabled={loading}
          aria-busy={loading}
          leading={
            loading ? (
              <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
            ) : (
              <RefreshCw className="size-4" strokeWidth={1.5} aria-hidden />
            )
          }
        >
          {loading ? "Mencoba lagi" : "Coba Lagi"}
        </Btn>
        {compact && (
          <Btn
            size="sm"
            variant="secondary"
            onClick={() => {
              setOptSub("result");
              go("optimization");
            }}
          >
            Lanjut tanpa AI
          </Btn>
        )}
      </div>
    </Card>
  );
}

/* ---------- Baseline vs Optimizer ---------- */
export function BaselineChart({
  snap,
  id,
  sub,
  className,
}: {
  snap: Snapshot;
  id: string;
  sub?: string;
  className?: string;
}) {
  const { kpi, base } = snap;
  const metrics = [
    {
      key: "cost",
      label: "Biaya",
      unit: "Rp",
      base: base.cost,
      opt: kpi.cost,
      fmt: fmtRp,
      lowerBetter: true,
    },
    {
      key: "rec",
      label: "Daur Ulang",
      unit: "kg",
      base: base.rec,
      opt: kpi.rec,
      fmt: fmtKg,
      lowerBetter: false,
    },
    {
      key: "res",
      label: "Sisa ke TPA",
      unit: "kg",
      base: base.res,
      opt: kpi.res,
      fmt: fmtKg,
      lowerBetter: true,
    },
  ];
  return (
    <ChartPanel
      id={id}
      className={className}
      title="Cara Standar vs Rekomendasi WasteFlow"
      unit="Rp dan kg"
      sub={sub}
      legend={[
        { label: "Cara Standar (Biaya Termurah)", color: SERIES.baseline },
        { label: "Rekomendasi WasteFlow", color: SERIES.optimizer },
      ]}
      summary={metrics
        .map(
          (m) => `${m.label}: Cara Standar ${m.fmt(m.base)}, Rekomendasi WasteFlow ${m.fmt(m.opt)}`,
        )
        .join(". ")}
      chart={
        <div className="grid grid-cols-3 gap-3 sm:gap-6">
          {metrics.map((m) => {
            const max = Math.max(m.base, m.opt);
            const d = ((m.opt - m.base) / m.base) * 100;
            return (
              <div key={m.key}>
                <div
                  className="flex h-[200px] items-end gap-2 border-b border-line-strong pt-6"
                  aria-hidden
                >
                  {[
                    [m.base, SERIES.baseline],
                    [m.opt, SERIES.optimizer],
                  ].map(([v, c], i) => (
                    <div
                      key={i}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                    >
                      <span className="tnum whitespace-nowrap text-[11px] font-medium sm:text-[12px]">
                        {fmtNum(v as number, m.unit === "Rp" ? 0 : 1)}
                      </span>
                      <div
                        className="bar-grow w-full max-w-14 rounded-t-md"
                        style={{
                          height: `${((v as number) / max) * 100}%`,
                          background: c as string,
                        }}
                      />
                    </div>
                  ))}
                </div>
                <p className="eyebrow mt-3 text-center text-slate">
                  {m.label} ({m.unit})
                </p>
                <p className="mt-1 text-center text-[12px] text-slate tnum">Δ {fmtSigned(d, 1)}%</p>
              </div>
            );
          })}
        </div>
      }
      table={
        <Table
          label="Perbandingan Cara Standar dan Rekomendasi WasteFlow"
          className="min-w-[520px]"
        >
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Metrik</th>
              <th className={`${th} text-end`}>Cara Standar</th>
              <th className={`${th} text-end`}>Rekomendasi WasteFlow</th>
              <th className={`${th} text-end`}>Selisih</th>
              <th className={`${th} text-end`}>Selisih (%)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {metrics.map((m) => {
              const diff = m.opt - m.base;
              const better = m.lowerBetter ? diff < 0 : diff > 0;
              return (
                <tr key={m.key}>
                  <td className={td}>
                    {m.label} <span className="text-slate">({m.unit})</span>
                  </td>
                  <td className={`${td} whitespace-nowrap text-end`}>{m.fmt(m.base)}</td>
                  <td className={`${td} whitespace-nowrap text-end font-medium`}>{m.fmt(m.opt)}</td>
                  <td className={`${td} whitespace-nowrap text-end`}>
                    {m.unit === "Rp"
                      ? `${diff < 0 ? "-" : "+"}${fmtRp(Math.abs(diff))}`
                      : `${fmtSigned(diff, 1)} kg`}
                  </td>
                  <td className={`${td} whitespace-nowrap text-end`}>
                    <StatusPill tone={better ? "green" : "amber"}>
                      {fmtSigned((diff / m.base) * 100, 1)}%{" "}
                      {better ? "• lebih baik" : "• lebih buruk"}
                    </StatusPill>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      }
    />
  );
}

/* ---------- Route utilization ---------- */
export const utilStatus = (pct: number) =>
  pct > 100
    ? { label: "Melebihi Kapasitas", tone: "danger" as const, color: "#DC2626" }
    : pct >= 80
      ? { label: "Mendekati Batas", tone: "amber" as const, color: "#D97706" }
      : { label: "Normal", tone: "green" as const, color: "#58A65C" };

export function UtilizationPanel({ snap, className }: { snap: Snapshot; className?: string }) {
  return (
    <ChartPanel
      id="util"
      className={className}
      title="Kapasitas Jalur Terpakai"
      unit="kg/hari dan %"
      sub="Muatan hasil rekomendasi dibanding kapasitas harian."
      legend={[
        { label: "Normal (< 80%)", color: "#58A65C" },
        { label: "Mendekati batas (≥ 80%)", color: "#D97706" },
      ]}
      summary={snap.util
        .map(
          (u) =>
            `${u.route.short} ${fmtKg(u.used)} dari ${fmtKg(u.cap)}, ${fmtPct((u.used / u.cap) * 100)}`,
        )
        .join(". ")}
      chart={
        <ul className="space-y-6">
          {snap.util.map((u) => {
            const pct = (u.used / u.cap) * 100;
            const s = utilStatus(pct);
            return (
              <li key={u.route.key}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="text-[15px] font-medium">{u.route.name}</span>
                  <span className="tnum text-[20px] font-medium tracking-[-0.02em]">
                    {fmtPct(pct)}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`Terisi ${u.route.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(pct * 10) / 10}
                  aria-valuetext={`${fmtPct(pct)}, ${s.label}`}
                  className="mt-2.5 h-2.5 overflow-hidden rounded-full border border-line bg-rail"
                >
                  <div
                    className="bar-grow-x h-full rounded-full"
                    style={{ width: `${Math.min(pct, 100)}%`, background: s.color }}
                  />
                </div>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="tnum text-[13px] text-slate">
                    {fmtKg(u.used)} / {fmtKg(u.cap)}
                  </span>
                  <StatusPill tone={s.tone}>{s.label}</StatusPill>
                </div>
              </li>
            );
          })}
        </ul>
      }
      table={
        <Table label="Kapasitas jalur terpakai" className="min-w-[520px]">
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Jalur</th>
              <th className={`${th} text-end`}>Beban (kg)</th>
              <th className={`${th} text-end`}>Kapasitas (kg/hari)</th>
              <th className={`${th} text-end`}>Terisi (%)</th>
              <th className={th}>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {snap.util.map((u) => {
              const pct = (u.used / u.cap) * 100;
              return (
                <tr key={u.route.key}>
                  <td className={td}>{u.route.short}</td>
                  <td className={`${td} text-end`}>{fmtNum(u.used, 1)}</td>
                  <td className={`${td} text-end`}>{fmtNum(u.cap, 1)}</td>
                  <td className={`${td} text-end font-medium`}>{fmtNum(pct, 1)}</td>
                  <td className={td}>
                    <StatusPill tone={utilStatus(pct).tone}>{utilStatus(pct).label}</StatusPill>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      }
    />
  );
}

/* ---------- Waste composition ---------- */
const MAT_COLORS: Record<string, string> = {
  organik: "#58A65C",
  plastik: "#2563EB",
  kertas: "#D97706",
  residu: "#64748B",
};
const EXTRA_COLORS = ["#0F766E", "#0284C7", "#65A30D", "#B45309", "#4F46E5"];
const matColor = (key: string, idx: number) =>
  MAT_COLORS[key] ?? EXTRA_COLORS[idx % EXTRA_COLORS.length];

export function CompositionPanel({
  batch,
  className,
  id = "comp",
}: {
  batch: Batch;
  className?: string;
  id?: string;
}) {
  const { materials } = useStore();
  const total = batch.materials.reduce((s, m) => s + m.kg, 0) || 1;
  const rows = materials
    .map((m, i) => ({
      ...m,
      color: matColor(m.key, i),
      kg: batch.materials.find((x) => x.key === m.key)?.kg ?? 0,
    }))
    .filter((r) => r.kg > 0);
  const max = Math.max(...rows.map((r) => r.kg), 1);
  return (
    <ChartPanel
      id={id}
      className={className}
      title="Komposisi Sampah"
      unit="kg dan %"
      sub={`Data ${batch.id} • total ${fmtKg(total)}`}
      summary={rows
        .map((r) => `${r.name} ${fmtKg(r.kg)} (${fmtPct((r.kg / total) * 100)})`)
        .join(". ")}
      chart={
        <>
          <div
            aria-hidden
            className="mb-6 flex h-3 overflow-hidden rounded-full border border-line"
          >
            {rows.map((r) => (
              <span
                key={r.key}
                className="bar-grow-x h-full"
                style={{ width: `${(r.kg / total) * 100}%`, background: r.color }}
              />
            ))}
          </div>
          <ul className="space-y-4">
            {rows.map((r) => (
              <li key={r.key}>
                <div className="flex items-baseline justify-between gap-3 text-[14px]">
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="size-2.5 rounded-full"
                      style={{ background: r.color }}
                    />
                    {r.name}
                  </span>
                  <span className="tnum whitespace-nowrap">
                    <span className="font-medium">{fmtKg(r.kg)}</span>{" "}
                    <span className="text-slate">• {fmtPct((r.kg / total) * 100)}</span>
                  </span>
                </div>
                <div aria-hidden className="mt-2 h-2 rounded-full bg-rail">
                  <div
                    className="bar-grow-x h-full rounded-full"
                    style={{ width: `${(r.kg / max) * 100}%`, background: r.color }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </>
      }
      table={
        <Table label={`Komposisi sampah data ${batch.id}`}>
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Jenis Sampah</th>
              <th className={`${th} text-end`}>Berat (kg)</th>
              <th className={`${th} text-end`}>Porsi (%)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.key}>
                <td className={td}>{r.name}</td>
                <td className={`${td} text-end font-medium`}>{fmtNum(r.kg, 1)}</td>
                <td className={`${td} text-end`}>{fmtNum((r.kg / total) * 100, 1)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-line">
              <td className={`${td} font-medium`}>Total</td>
              <td className={`${td} text-end font-medium`}>{fmtNum(total, 1)}</td>
              <td className={`${td} text-end font-medium`}>100,0</td>
            </tr>
          </tfoot>
        </Table>
      }
    />
  );
}
