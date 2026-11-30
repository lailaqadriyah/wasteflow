import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  CircleDollarSign,
  Loader2,
  Percent,
  Plus,
  Recycle,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useStore } from "../lib/store";
import { PRESETS, batchTotal, presetLabel, type Weights } from "../lib/data";
import { fmtDate, fmtKg, fmtNum, fmtPct, fmtRp } from "../lib/format";
import { diagnose, SNAPSHOT_ISSUE } from "../lib/diagnose";
import { AiFallback, AllocationTable, BaselineChart, InfeasibleAlert, snapshot } from "../shared";
import {
  Btn,
  Card,
  CardTitle,
  EmptyState,
  FactTag,
  InlineAlert,
  KpiCard,
  LinkBtn,
  PageHeader,
  SolverBadge,
  SourceBadge,
  StatusPill,
  SubNav,
  cn,
  inputCls,
} from "../ui";

const fmtW = (w: Weights) =>
  `Biaya ${fmtNum(w.w1, 0)} / Recovery ${fmtNum(w.w2, 0)} / Residu ${fmtNum(w.w3, 0)}`;

/* ------------------------------------------------------------------ */
/* New Optimization                                                    */
/* ------------------------------------------------------------------ */
function Config() {
  const {
    batches,
    runs,
    addRun,
    openIntake,
    selectedBatchId,
    setSelectedBatchId,
    weights,
    setWeights,
    matrix,
    routes,
    go,
    editRoute,
    openResult,
    demo,
    notify,
  } = useStore();
  const [running, setRunning] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const batch = batches.find((b) => b.id === selectedBatchId) ?? batches[0];
  if (!batch) {
    return (
      <EmptyState
        title="Belum Ada Batch Intake untuk Dioptimasi"
        description="Solver PuLP membutuhkan minimal satu batch penerimaan sampah dengan berat lebih dari 0 kg sebelum optimasi alokasi dapat dijalankan."
        action={
          <Btn leading={<Plus className="size-4" strokeWidth={1.5} />} onClick={openIntake}>
            Buat Batch Intake
          </Btn>
        }
      />
    );
  }
  const total = weights.w1 + weights.w2 + weights.w3;
  const valid = Math.abs(total - 100) < 1e-9;
  const issues = diagnose(batch, matrix, routes);
  const has = (k: string) => issues.filter((i) => i.kind === k);

  const checks = [
    {
      label: "Data intake tersedia",
      bad: has("intake"),
      fix: () => go("waste"),
      cta: "Buka Waste Management",
    },
    {
      label: "Profil rute lengkap (yield ≤ 100,0%)",
      bad: has("yield"),
      fix: () => editRoute(null),
      cta: "Perbaiki matriks profil",
    },
    {
      label: "Setiap material punya rute kompatibel",
      bad: has("compat"),
      fix: () => editRoute(null),
      cta: "Atur kompatibilitas",
    },
    {
      label: "Periode kapasitas sesuai (kg/hari)",
      bad: has("period"),
      fix: () => editRoute(null),
      cta: "Samakan periode",
    },
    {
      label: "Kapasitas jalur mencukupi",
      bad: has("capacity"),
      fix: () => editRoute(null),
      cta: "Tinjau kapasitas",
    },
  ];
  const ready = issues.length === 0;
  const reasons = [
    !ready && `${issues.length} syarat kesiapan data belum terpenuhi.`,
    !valid && `Total bobot ${fmtNum(total, 1)}%, harus tepat 100,0%.`,
    !confirmed && "Centang konfirmasi bobot dan data input.",
  ].filter(Boolean) as string[];
  const canRun = reasons.length === 0 && !running;

  const setW = (k: keyof Weights, v: number) =>
    setWeights({ ...weights, [k]: Math.max(0, Math.min(100, v)) });
  const normalize = () => {
    const sum = total || 1;
    const w1 = Math.round((weights.w1 / sum) * 100);
    const w2 = Math.round((weights.w2 / sum) * 100);
    setWeights({ w1, w2, w3: 100 - w1 - w2 });
  };

  const run = () => {
    if (!canRun) return;
    setRunning(true);
    timer.current = window.setTimeout(() => {
      setRunning(false);
      const infeasible = demo === "infeasible";
      const runId = `WF-OPT-${String(runs.length + 12).padStart(3, "0")}`;
      addRun({
        id: runId,
        date: fmtDate(batch.date, false),
        status: infeasible ? "infeasible" : "optimal",
        preset: presetLabel(weights),
        source: batch.source,
        batchId: batch.id,
      });
      openResult({
        runId,
        batchId: batch.id,
        presetLabel: presetLabel(weights),
        forceInfeasible: infeasible,
        weights,
      });
      notify(
        infeasible
          ? "Optimasi selesai dengan status Infeasible."
          : "Optimasi selesai dengan status Optimal.",
      );
    }, 1000);
  };

  const sliders = [
    {
      k: "w1" as const,
      label: "Minimasi biaya",
      tag: "w1",
      help: "Semakin besar, solver lebih memilih jalur dengan biaya Rp/kg lebih rendah.",
    },
    {
      k: "w2" as const,
      label: "Maksimasi recovery",
      tag: "w2",
      help: "Semakin besar, solver lebih memilih jalur yang memulihkan lebih banyak material.",
    },
    {
      k: "w3" as const,
      label: "Minimasi residu",
      tag: "w3",
      help: "Semakin besar, solver menekan sisa akhir yang dikirim ke TPA.",
    },
  ];

  return (
    <>
      <div className="grid gap-6 max-md:pb-64 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardTitle>Batch Intake</CardTitle>
            <label htmlFor="opt-batch" className="eyebrow mb-1.5 block text-slate">
              Batch yang dioptimasi
            </label>
            <select
              id="opt-batch"
              value={batch.id}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className={inputCls}
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.id} • {fmtDate(b.date)} • {fmtKg(batchTotal(b))}
                </option>
              ))}
            </select>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px] text-slate">
              <SourceBadge source={batch.source} />
              <span className="tnum">
                Total {fmtKg(batchTotal(batch))} • {batch.materials.length} material
              </span>
            </div>
          </Card>

          <Card>
            <CardTitle
              sub="Semua syarat harus terpenuhi sebelum solver dapat dijalankan."
              action={
                ready ? (
                  <StatusPill tone="green" icon={<Check className="size-3.5" strokeWidth={2} />}>
                    Siap
                  </StatusPill>
                ) : (
                  <StatusPill tone="danger">{issues.length} belum terpenuhi</StatusPill>
                )
              }
            >
              Readiness Checklist
            </CardTitle>
            <ul className="space-y-1">
              {checks.map((c) => {
                const ok = c.bad.length === 0;
                return (
                  <li key={c.label} className="flex items-start gap-3 py-1.5">
                    <span
                      aria-hidden
                      className={cn(
                        "mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full",
                        ok ? "bg-leaf text-paper" : "bg-danger text-paper",
                      )}
                    >
                      {ok ? (
                        <Check className="size-3" strokeWidth={2.5} />
                      ) : (
                        <X className="size-3" strokeWidth={2.5} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px]">
                        {c.label}
                        <span className="sr-only">
                          {ok ? " — terpenuhi" : " — belum terpenuhi"}
                        </span>
                      </p>
                      {!ok && (
                        <>
                          {c.bad.map((b) => (
                            <p key={b.title} className="text-[12px] text-danger">
                              {b.detail}
                            </p>
                          ))}
                          <LinkBtn onClick={c.fix}>{c.cta}</LinkBtn>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>

        <Card className="lg:col-span-7">
          <CardTitle
            sub="Bobot menentukan seberapa penting tiap tujuan bagi solver. Ketiganya harus berjumlah 100,0%."
            action={
              <Btn
                variant="text"
                size="sm"
                leading={<RotateCcw className="size-3.5" strokeWidth={1.5} />}
                onClick={() => setWeights(PRESETS[0].w)}
              >
                Reset bobot
              </Btn>
            }
          >
            Objective Priorities
          </CardTitle>

          <p id="preset-label" className="eyebrow mb-2 text-slate">
            Preset
          </p>
          <div
            role="radiogroup"
            aria-labelledby="preset-label"
            className="mb-7 flex flex-wrap gap-2"
          >
            {PRESETS.map((p) => {
              const active = presetLabel(weights) === p.label;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setWeights(p.w)}
                  className={cn(
                    "inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-[22px] border px-3.5 text-[13px] font-medium transition-[background-color,border-color,scale] duration-150 active:scale-[0.96]",
                    active
                      ? "border-sage-leaf bg-soft-meadow text-deep-forest"
                      : "border-line-strong bg-paper hover:border-mist",
                  )}
                >
                  {active && (
                    <Check className="size-3.5 text-deep-forest" strokeWidth={2} aria-hidden />
                  )}
                  {p.label}
                  <span className="tnum font-normal text-slate">
                    {p.w.w1}/{p.w.w2}/{p.w.w3}
                  </span>
                </button>
              );
            })}
            {presetLabel(weights) === "Kustom" && <StatusPill tone="neutral">Kustom</StatusPill>}
          </div>

          <div className="space-y-6">
            {sliders.map((s) => (
              <div key={s.k}>
                <div className="mb-1 flex items-baseline justify-between gap-3">
                  <label htmlFor={`slider-${s.k}`} className="text-[14px] font-medium">
                    {s.label}{" "}
                    <span className="font-mono text-[12px] font-normal text-stone">{s.tag}</span>
                  </label>
                  <div className="flex items-center gap-1">
                    <label htmlFor={`num-${s.k}`} className="sr-only">
                      Bobot {s.label} dalam persen
                    </label>
                    <input
                      id={`num-${s.k}`}
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={weights[s.k]}
                      onChange={(e) => setW(s.k, Number(e.target.value) || 0)}
                      className="tnum min-h-10 w-16 rounded-lg border border-line-strong bg-paper px-2 text-end text-[16px] font-medium"
                    />
                    <span className="text-[14px] text-slate">%</span>
                  </div>
                </div>
                <p id={`help-${s.k}`} className="mb-1 text-[12px] text-slate">
                  {s.help}
                </p>
                <input
                  id={`slider-${s.k}`}
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={weights[s.k]}
                  aria-describedby={`help-${s.k}`}
                  onChange={(e) => setW(s.k, Number(e.target.value))}
                  aria-valuetext={`${fmtNum(weights[s.k], 1)} persen`}
                  className="h-8 w-full cursor-pointer"
                />
              </div>
            ))}
          </div>

          <div
            role="status"
            className={cn(
              "mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3",
              valid ? "border-leaf-200 bg-leaf-50" : "border-danger-200 bg-danger-50",
            )}
          >
            <p
              className={cn(
                "tnum flex items-center gap-2 text-[14px] font-medium",
                valid ? "text-leaf" : "text-danger",
              )}
            >
              {valid ? (
                <Check className="size-4" strokeWidth={2} aria-hidden />
              ) : (
                <X className="size-4" strokeWidth={2} aria-hidden />
              )}
              w1 + w2 + w3 = {fmtNum(total, 1)}%
              <span className="font-normal text-ink/80">
                {valid
                  ? "• Valid"
                  : `• ${total > 100 ? "Lebih" : "Kurang"} ${fmtNum(Math.abs(100 - total), 1)}% dari 100,0%`}
              </span>
            </p>
            {!valid && (
              <Btn variant="secondary" size="sm" onClick={normalize}>
                Normalisasi ke 100,0%
              </Btn>
            )}
          </div>

          <details className="group mt-6 rounded-xl border border-line">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-[14px] font-medium [&::-webkit-details-marker]:hidden">
              Tampilkan asumsi model
              <ChevronDown
                className="size-4 transition-transform duration-200 group-open:rotate-180"
                strokeWidth={1.5}
                aria-hidden
              />
            </summary>
            <ul className="list-disc space-y-1.5 border-t border-line px-4 py-3 ps-8 text-[13px] text-slate">
              <li>Model: weighted-sum linear programming, diselesaikan oleh PuLP (CBC).</li>
              <li>
                Batasan: neraca massa per material, kapasitas jalur per hari, dan kompatibilitas
                material-jalur.
              </li>
              <li>Tiap tujuan dinormalisasi ke skala 0–1 sebelum diberi bobot.</li>
              <li>
                Yield recovery dan residu diambil dari Route Profile Matrix, bukan pengukuran
                sensor.
              </li>
            </ul>
          </details>
        </Card>
      </div>

      <div className="mt-8 flex flex-col items-stretch gap-4 rounded-2xl border border-line bg-paper p-4 shadow-float max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:rounded-none max-md:border-x-0 max-md:border-b-0 md:flex-row md:items-center md:justify-between md:p-5 md:shadow-card">
        <label className="flex cursor-pointer items-start gap-3 text-[14px]">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="mt-0.5 size-5 shrink-0"
          />
          <span>
            Saya memahami run ini memakai bobot{" "}
            <span className="tnum font-medium">{fmtW(weights)}</span> dan data batch {batch.id}.
            <span className="mt-0.5 block text-[12px] text-slate">
              Hasil biaya, recovery, dan residu baru diketahui setelah solver selesai.
            </span>
          </span>
        </label>
        <div className="flex shrink-0 flex-col items-stretch gap-2 md:items-end">
          <Btn
            onClick={run}
            disabled={!canRun}
            aria-describedby={reasons.length ? "run-reasons" : undefined}
            trailing={
              running ? (
                <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
              ) : (
                <span aria-hidden>→</span>
              )
            }
          >
            {running ? "Menjalankan solver PuLP" : "Run Optimization"}
          </Btn>
          {reasons.length > 0 && !running && (
            <p id="run-reasons" className="text-[12px] text-slate md:text-end">
              Tombol nonaktif: {reasons.join(" ")}
            </p>
          )}
        </div>
      </div>
      {demo === "infeasible" && (
        <p className="mt-3 text-[12px] text-stone max-md:hidden">
          Status demo Infeasible aktif: solver akan mengembalikan status Infeasible untuk run ini.
        </p>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Run Detail                                                          */
/* ------------------------------------------------------------------ */
function Result() {
  const { result, batches, runs, demo, go, setOptSub, matrix, routes, generateAiAnalysis } = useStore();
  if (runs.length === 0 || batches.length === 0) {
    return (
      <EmptyState
        title="Belum Ada Run Optimasi"
        description="Jalankan solver PuLP pada batch intake yang tersedia untuk meninjau status solver, tabel alokasi per jalur, serta perbandingan terhadap Baseline Greedy."
        action={
          <Btn
            leading={<SlidersHorizontal className="size-4" strokeWidth={1.5} />}
            onClick={() => setOptSub("config")}
          >
            Jalankan Optimasi Baru
          </Btn>
        }
      />
    );
  }
  const run = runs.find((r) => r.id === result.runId);
  const batch = batches.find((b) => b.id === result.batchId) ?? batches[0];
  const infeasible = demo === "infeasible" || result.forceInfeasible;
  const src = run && run.batchId === batch.id ? run.source : batch.source;
  const snap = snapshot(batchTotal(batch), routes);
  const { kpi } = snap;

  const strip = (
    <div className="sticky top-16 z-10 -mx-4 mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur-sm md:-mx-8 md:px-8">
      <SolverBadge status={infeasible ? "infeasible" : "optimal"} size="lg" />
      <span className="text-[13px] text-slate">
        Run #{result.runId} • Batch {batch.id} • {fmtDate(batch.date)}
      </span>
      <span className="tnum text-[13px] text-slate">Bobot: {fmtW(result.weights)}</span>
      <SourceBadge source={src} />
    </div>
  );

  if (infeasible) {
    const live = diagnose(batch, matrix, routes);
    return (
      <>
        {strip}
        <InfeasibleAlert issues={live.length ? live : [SNAPSHOT_ISSUE]} />
      </>
    );
  }

  return (
    <>
      {strip}
      <section
        aria-label="Indikator hasil"
        className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          tone="cream"
          label="Total Biaya"
          value={fmtRp(kpi.cost)}
          icon={<CircleDollarSign className="size-4" strokeWidth={1.5} />}
          note={`${fmtRp(kpi.cost / kpi.total)}/kg dari ${fmtKg(kpi.total)}`}
        />
        <KpiCard
          tone="green"
          label="Recovered"
          value={fmtKg(kpi.rec)}
          icon={<Recycle className="size-4" strokeWidth={1.5} />}
          note={`${fmtPct((kpi.rec / kpi.total) * 100)} dari input`}
        />
        <KpiCard
          tone="mint"
          label="Residual"
          value={fmtKg(kpi.res)}
          icon={<Trash2 className="size-4" strokeWidth={1.5} />}
          note={`${fmtPct((kpi.res / kpi.total) * 100)} dari input`}
        />
        <KpiCard
          tone="violet"
          label="Recovery Rate"
          value={fmtPct((kpi.rec / kpi.total) * 100)}
          icon={<Percent className="size-4" strokeWidth={1.5} />}
          note="Recovered ÷ total input × 100%"
        />
      </section>

      <Card className="mt-6 py-4 sm:py-4" aria-label="Validasi batasan">
        <ul className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <li className="eyebrow flex items-center gap-2 text-slate">
            <ShieldCheck className="size-4" strokeWidth={1.5} aria-hidden /> Validasi batasan
          </li>
          {["Neraca massa", "Kapasitas", "Kompatibilitas"].map((c) => (
            <li key={c} className="flex items-center gap-2 text-[14px] font-medium">
              <span
                aria-hidden
                className="inline-flex size-5 items-center justify-center rounded-full bg-leaf text-paper"
              >
                <Check className="size-3" strokeWidth={2.5} />
              </span>
              {c}
              <span className="text-[13px] font-normal text-leaf">terpenuhi</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mt-6">
        <CardTitle
          sub="Alokasi per material dan jalur hasil solver PuLP. Angka tidak dihitung oleh AI."
          action={<FactTag />}
        >
          Allocation Result
        </CardTitle>
        <AllocationTable snap={snap} />
      </Card>

      <BaselineChart
        snap={snap}
        id="run-cmp"
        className="mt-6"
        sub="Nilai absolut dan selisih terhadap Baseline Greedy pada batch yang sama."
      />

      <div className="mt-6">
        {demo === "offline" ? (
          <AiFallback />
        ) : (
          <Card
            tone="lavender"
            className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <span className="eyebrow inline-flex items-center gap-1.5 text-violet">
                <Sparkles className="size-3.5" strokeWidth={1.5} aria-hidden /> AI Interpretation
              </span>
              <p className="mt-1 max-w-[60ch] text-[14px] text-slate">
                Gemini dapat menafsirkan hasil run ini. AI tidak mengubah alokasi dan tidak
                dijalankan otomatis.
              </p>
            </div>
            <Btn
              variant="ai"
              onClick={() => {
                go("ai");
                generateAiAnalysis();
              }}
              leading={<Sparkles className="size-4" strokeWidth={1.5} />}
            >
              Generate AI Interpretation
            </Btn>
          </Card>
        )}
      </div>
      <div className="mt-6">
        <Btn
          variant="text"
          leading={<ArrowLeft className="size-4" strokeWidth={1.5} />}
          onClick={() => setOptSub("config")}
        >
          Buat run baru
        </Btn>
      </div>
    </>
  );
}

export default function Optimization() {
  const { optSub, setOptSub, result, demo } = useStore();
  const isConfig = optSub === "config";
  return (
    <div className="view-enter">
      <PageHeader
        category={isConfig ? "Run Setup" : "Run Detail"}
        categoryTone={
          !isConfig && (demo === "infeasible" || result.forceInfeasible) ? "danger" : "green"
        }
        title={isConfig ? "New Optimization Run" : `Optimization Run #${result.runId}`}
        subtitle={
          isConfig
            ? "Pilih batch intake dan prioritas tujuan. PuLP menyelesaikan model linear programming dan menentukan status solver."
            : "Status solver, KPI, alokasi, dan perbandingan baseline untuk snapshot run ini."
        }
        actions={
          !isConfig ? (
            <Btn
              variant="secondary"
              leading={<ArrowLeft className="size-4" strokeWidth={1.5} />}
              onClick={() => setOptSub("config")}
            >
              Konfigurasi baru
            </Btn>
          ) : demo === "infeasible" ? (
            <InlineAlert tone="amber" title="Demo: run akan Infeasible" />
          ) : undefined
        }
      />
      <SubNav
        label="Sub-halaman Optimization"
        value={optSub}
        onChange={setOptSub}
        options={[
          { id: "config", label: "New Optimization" },
          { id: "result", label: "Run Detail" },
        ]}
      />
      {isConfig ? <Config /> : <Result />}
    </div>
  );
}
