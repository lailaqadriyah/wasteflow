import {
  CircleDollarSign,
  Info,
  Loader2,
  Recycle,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useStore } from "../lib/store";
import { BASE_ALLOC, batchTotal, matName, routeName } from "../lib/data";
import { cleanAiText, type EvidenceContext } from "../lib/evidence";
import { fmtKg, fmtRp } from "../lib/format";
import { AiFallback, AllocationTable, snapshot } from "../shared";
import {
  AiTag,
  Btn,
  Card,
  CardTitle,
  CategoryPill,
  EmptyState,
  EvidenceChips,
  FactTag,
  KpiCard,
  StatusPill,
} from "../ui";
import heroAiInsightsImg from "../assets/hero-ai-insights.png";

const AI_HERO_SCRIM =
  "linear-gradient(90deg, rgba(245,243,255,0.95) 0%, rgba(245,243,255,0.80) 48%, rgba(255,255,255,0) 78%)";

const SEED_ROUTE_UUID: Record<string, string> = {
  sorting: "55555555-5555-4555-8555-555555555552",
  composting: "55555555-5555-4555-8555-555555555551",
  residual: "55555555-5555-4555-8555-555555555553",
};

const SEED_MAT_UUID: Record<string, string> = {
  organik: "44444444-4444-4444-8444-444444444441",
  plastik: "44444444-4444-4444-8444-444444444442",
  kertas: "44444444-4444-4444-8444-444444444443",
  residu: "44444444-4444-4444-8444-444444444444",
};

export default function AiInsights() {
  const {
    demo,
    dataSource,
    openResult,
    editRoute,
    go,
    setOptSub,
    batches,
    runs,
    routes,
    weights,
    aiResult,
    runSnapshot,
    aiLoading,
    generateAiAnalysis,
  } = useStore();

  const loading = aiLoading;
  const stamp = aiResult?.created_at
    ? new Date(aiResult.created_at).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "18 Nov 2026, 09.42";
  const batch = batches.find((b) => b.id === "WF-001") ?? batches[0];
  const isEmpty = !batch || runs.length === 0;
  const snap = snapshot(batch ? batchTotal(batch) : 0, routes);

  const demoEvidenceCtx: EvidenceContext = {
    solver: { status: demo === "infeasible" ? "Infeasible" : "Optimal" },
    weights: {
      cost: weights.w1 / 100,
      recovery: weights.w2 / 100,
      residual: weights.w3 / 100,
    },
    metrics: {
      total_input_kg: snap.kpi.total,
      total_cost_rp: snap.kpi.cost,
      recovered_kg: snap.kpi.rec,
      recovery_rate: snap.kpi.total > 0 ? snap.kpi.rec / snap.kpi.total : 0,
      residual_kg: snap.kpi.res,
      residual_rate: snap.kpi.total > 0 ? snap.kpi.res / snap.kpi.total : 0,
    },
    baseline_metrics: {
      status: "feasible",
      total_cost_rp: snap.base.cost,
      recovered_kg: snap.base.rec,
      residual_kg: snap.base.res,
    },
    validation: {
      mass_balance_error_kg: 0,
      capacity_violations: 0,
      compatibility_violations: 0,
    },
    routes: [
      ...snap.util.map((u) => ({
        route_id: u.route.id,
        route_name: u.route.name,
        allocated_kg: u.used,
        capacity_kg: u.cap,
        utilization_rate: u.cap > 0 ? u.used / u.cap : 0,
      })),
      ...snap.util.map((u) => ({
        route_id: SEED_ROUTE_UUID[u.route.key] || u.route.id,
        route_name: u.route.name,
        allocated_kg: u.used,
        capacity_kg: u.cap,
        utilization_rate: u.cap > 0 ? u.used / u.cap : 0,
      })),
    ],
    allocations: BASE_ALLOC.map((a) => ({
      material_id: SEED_MAT_UUID[a.mat] || a.mat,
      material_name: matName(a.mat),
      route_id: SEED_ROUTE_UUID[a.route] || a.route,
      allocated_kg: a.kg,
    })),
    materials: Object.fromEntries(
      Object.entries(SEED_MAT_UUID).map(([k, uuid]) => [uuid, matName(k as any)]),
    ),
  };

  const evidenceCtx = runSnapshot || demoEvidenceCtx;

  const regenerate = () => {
    if (demo === "offline") return;
    generateAiAnalysis();
  };

  const live = aiResult?.result;
  const sevTone = (s: string) => (s === "high" ? "amber" : s === "medium" ? "info" : "neutral");
  const sevLabel = (s: string) =>
    s === "high" ? "Severity: Tinggi" : s === "medium" ? "Severity: Sedang" : "Severity: Rendah";
  const prioLabel = (p: string) =>
    p === "high" ? "Prioritas: Tinggi" : p === "medium" ? "Prioritas: Sedang" : "Prioritas: Rendah";

  const isSynthetic = dataSource === "synthetic";
  const syntheticNote =
    "Analisis ini menggunakan data simulasi (Synthetic Data) dan belum merepresentasikan kondisi operasional lapangan TPS3R sebenarnya.";

  const liveLimitations = live?.limitations || [];
  const hasSyntheticNote = liveLimitations.some((l) => /synthetic|simulasi/i.test(l));
  const displayLimitations =
    isSynthetic && !hasSyntheticNote ? [syntheticNote, ...liveLimitations] : liveLimitations;

  return (
    <div className="view-enter">
      <header className="relative mb-6 flex min-h-[220px] items-center overflow-hidden rounded-[24px] border border-line bg-violet-50">
        <img
          src={heroAiInsightsImg}
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-violet-50/80 md:hidden"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: AI_HERO_SCRIM }}
        />
        <div className="relative z-10 w-full max-w-[620px] px-5 py-5 sm:px-[32px] sm:py-[24px]">
          <CategoryPill tone="violet">AI-Generated Interpretation</CategoryPill>
          <h1 className="mt-2 text-[28px] font-medium leading-[1.12] tracking-[-0.02em] text-ink sm:text-[32px]">
            AI Insights
          </h1>
          <p className="mt-1 max-w-[54ch] text-[14px] font-normal leading-relaxed text-slate">
            Interpretasi pasca-optimasi atas snapshot hasil PuLP.
          </p>
          <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
            {demo !== "infeasible" && !isEmpty && (
              <Btn
                variant="ai-solid"
                size="sm"
                onClick={regenerate}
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
                {loading ? "Memproses analisis" : "Regenerate Analysis"}
              </Btn>
            )}
            <span className="inline-flex min-h-9 items-center rounded-[22px] border border-violet-200 bg-paper/90 px-3 py-1 text-[12px] text-slate">
              Run #{aiResult ? aiResult.run_id.slice(0, 8).toUpperCase() : "WF-OPT-014"} • Provider:{" "}
              {aiResult?.model || "Gemini API"} • {aiResult?.prompt_version || "Prompt v1"}
            </span>
          </div>
        </div>
      </header>

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-line bg-rail px-4 py-3 text-[14px] text-slate">
        <ShieldAlert className="mt-0.5 size-5 shrink-0 text-ink" strokeWidth={1.5} aria-hidden />
        <p className="max-w-[80ch]">
          <span className="font-medium text-ink">Batas peran AI.</span> PuLP menghitung seluruh
          alokasi dan backend menghitung semua KPI. Gemini hanya menafsirkan snapshot run yang sudah
          terverifikasi. Rekomendasi bukan instruksi otomatis atau keputusan final.
        </p>
      </div>

      {isEmpty ? (
        <EmptyState
          title="Belum Ada Snapshot Run untuk Dianalisis AI"
          description="Gemini hanya menafsirkan snapshot hasil optimasi PuLP yang berstatus Optimal. Jalankan optimasi terlebih dahulu."
          action={
            <Btn
              leading={<SlidersHorizontal className="size-4" strokeWidth={1.5} />}
              onClick={() => {
                setOptSub("config");
                go("optimization");
              }}
            >
              Jalankan Optimasi
            </Btn>
          }
        />
      ) : demo === "infeasible" ? (
        <Card tone="rail" className="text-center sm:py-12">
          <span
            aria-hidden
            className="mx-auto inline-flex size-12 items-center justify-center rounded-full border border-danger-200 bg-danger-50"
          >
            <TriangleAlert className="size-6 text-danger" strokeWidth={1.5} />
          </span>
          <h2 className="mt-4 text-[20px] tracking-[-0.015em]">
            Analisis AI dilewati karena solver Infeasible
          </h2>
          <p className="mx-auto mt-2 max-w-[52ch] text-[14px] text-slate">
            Tidak ada alokasi valid untuk ditafsirkan. Perbaiki batasan kapasitas atau
            kompatibilitas, lalu jalankan ulang optimasi.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Btn onClick={() => editRoute(null)} trailing={<span aria-hidden>→</span>}>
              Buka Facility Configuration
            </Btn>
          </div>
        </Card>
      ) : demo === "offline" ? (
        <>
          <section
            aria-label="KPI backend"
            className="mb-6 grid grid-cols-1 gap-4 min-[480px]:grid-cols-3"
          >
            <KpiCard
              tone="cream"
              label="Total Biaya"
              value={fmtRp(snap.kpi.cost)}
              icon={<CircleDollarSign className="size-4" strokeWidth={1.5} />}
              note="Dihitung backend"
            />
            <KpiCard
              tone="green"
              label="Recovered"
              value={fmtKg(snap.kpi.rec)}
              icon={<Recycle className="size-4" strokeWidth={1.5} />}
              note="Dihitung backend"
            />
            <KpiCard
              tone="mint"
              label="Residual"
              value={fmtKg(snap.kpi.res)}
              icon={<Trash2 className="size-4" strokeWidth={1.5} />}
              note="Dihitung backend"
            />
          </section>
          <div className="mb-6">
            <AiFallback />
          </div>
          <Card>
            <CardTitle sub="Tetap tersedia tanpa AI." action={<FactTag />}>
              Allocation Result • Run #WF-OPT-014
            </CardTitle>
            <AllocationTable snap={snap} />
          </Card>
        </>
      ) : (
        <div
          className={
            loading
              ? "opacity-60 transition-opacity duration-200"
              : "transition-opacity duration-200"
          }
          aria-busy={loading}
        >
          <Card tone="lavender">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <AiTag>Ringkasan</AiTag>
              <span className="text-[12px] text-slate">Dianalisis {stamp}</span>
            </div>
            <p className="mt-4 max-w-[68ch] text-[17px] leading-relaxed tracking-[-0.005em] text-pretty">
              {live
                ? cleanAiText(live.summary)
                : "Run #WF-OPT-014 menghasilkan solusi optimal dengan biaya Rp 850.000, recovery 720,0 kg (60,0% dari input), dan residu 180,0 kg (15,0% dari input). Titik tekan utama ada pada jalur Sorting yang berjalan pada 83,3% kapasitas."}
            </p>
          </Card>

          <h2 className="eyebrow mb-3 mt-8 text-slate">Operational Insights</h2>
          {live ? (
            <div className="grid gap-6 md:grid-cols-2">
              {(live.operational_insights || []).map((item, idx) => (
                <Card key={idx}>
                  <div className="flex flex-wrap items-center gap-2">
                    <AiTag>Finding</AiTag>
                    <StatusPill
                      tone={sevTone(item.severity)}
                      icon={
                        item.severity === "high" ? (
                          <TriangleAlert className="size-3.5" strokeWidth={1.75} />
                        ) : (
                          <Info className="size-3.5" strokeWidth={1.75} />
                        )
                      }
                    >
                      {sevLabel(item.severity)}
                    </StatusPill>
                  </div>
                  <h3 className="mt-4 text-[18px] leading-snug tracking-[-0.01em]">
                    {cleanAiText(item.title)}
                  </h3>
                  <p className="mt-2 text-[14px] text-slate">{cleanAiText(item.finding)}</p>
                  {(item.evidence || []).length > 0 && (
                    <>
                      <p className="eyebrow mt-4 text-slate">Evidence</p>
                      <div className="mt-2">
                        <EvidenceChips keys={item.evidence} context={evidenceCtx} />
                      </div>
                    </>
                  )}
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <div className="flex flex-wrap items-center gap-2">
                  <AiTag>Finding</AiTag>
                  <StatusPill
                    tone="amber"
                    icon={<TriangleAlert className="size-3.5" strokeWidth={1.75} />}
                  >
                    Severity: Tinggi
                  </StatusPill>
                </div>
                <h3 className="mt-4 text-[18px] leading-snug tracking-[-0.01em]">
                  Jalur {routeName("sorting")} mendekati batas kapasitas
                </h3>
                <p className="mt-2 text-[14px] text-slate">
                  {routeName("sorting")} memproses 500,0 kg dari kapasitas 600,0 kg (83,3%).
                  Kapasitas sisa 100,0 kg membuat jalur ini menjadi hambatan pertama jika volume
                  plastik atau kertas naik.
                </p>
                <p className="eyebrow mt-4 text-slate">Evidence</p>
                <div className="mt-2">
                  <EvidenceChips
                    keys={[SEED_ROUTE_UUID.sorting].map((id) => `route_utilization:${id}`)}
                    context={evidenceCtx}
                  />
                </div>
              </Card>
              <Card>
                <div className="flex flex-wrap items-center gap-2">
                  <AiTag>Finding</AiTag>
                  <StatusPill tone="info" icon={<Info className="size-3.5" strokeWidth={1.75} />}>
                    Severity: Info
                  </StatusPill>
                </div>
                <h3 className="mt-4 text-[18px] leading-snug tracking-[-0.01em]">
                  Biaya dan residu di bawah baseline
                </h3>
                <p className="mt-2 text-[14px] text-slate">
                  Biaya run ini Rp 850.000 (Rp 708/kg), Rp 70.000 di bawah Baseline Greedy pada batch
                  yang sama. Residu 180,0 kg, sedangkan baseline 210,0 kg.
                </p>
                <p className="eyebrow mt-4 text-slate">Evidence</p>
                <div className="mt-2">
                  <EvidenceChips
                    keys={["metric:total_cost_rp", "metric:residual_kg", "baseline:total_cost_rp"]}
                    context={evidenceCtx}
                  />
                </div>
              </Card>
            </div>
          )}

          <Card className="mt-6">
            <AiTag>Optimization Interpretation</AiTag>
            {live ? (
              <ul className="mt-3 space-y-2 text-[15px] text-slate">
                {(live.optimization_interpretation?.tradeoffs || []).map((t, idx) => (
                  <li key={idx}>
                    <p>{cleanAiText(t.statement)}</p>
                    {(t.evidence || []).length > 0 && (
                      <div className="mt-1.5">
                        <EvidenceChips keys={t.evidence!} context={evidenceCtx} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <p className="mt-3 max-w-[72ch] text-[15px] text-slate">
                  Dengan bobot Balanced 33/33/34, solver menghasilkan solusi optimal dengan mengirim
                  seluruh sampah organik ke Composting dan sebagian besar plastik ke Sorting.
                  Sebanyak 50,0 kg plastik dialihkan ke Residual Handling karena kapasitas Sorting
                  dipakai lebih dulu untuk kertas yang memiliki recovery lebih tinggi (85,0%).
                </p>
                <div className="mt-3">
                  <EvidenceChips
                    keys={["solver:status", "weight:cost", "weight:recovery", "weight:residual"]}
                    context={evidenceCtx}
                  />
                </div>
              </>
            )}
          </Card>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {live ? (
              <div className="space-y-4">
                {(live.recommendations || []).map((rec, idx) => (
                  <Card key={idx} tone="lavender">
                    <div className="flex flex-wrap items-center gap-2">
                      <AiTag>Rekomendasi</AiTag>
                      <StatusPill tone="neutral">{prioLabel(rec.priority)}</StatusPill>
                    </div>
                    <p className="mt-3 text-[16px] leading-snug">{cleanAiText(rec.action)}</p>
                    <p className="mt-2 text-[13px] text-slate">{cleanAiText(rec.rationale)}</p>
                    {(rec.evidence || []).length > 0 && (
                      <div className="mt-4">
                        <EvidenceChips keys={rec.evidence} context={evidenceCtx} />
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            ) : (
              <Card tone="lavender">
                <div className="flex flex-wrap items-center gap-2">
                  <AiTag>Rekomendasi</AiTag>
                  <StatusPill tone="neutral">Prioritas: Sedang</StatusPill>
                </div>
                <p className="mt-3 text-[16px] leading-snug">
                  Pertimbangkan menambah kapasitas Sorting atau menjadwalkan sebagian intake plastik
                  ke shift berikutnya agar utilisasi tetap di bawah 80,0%.
                </p>
                <p className="mt-2 text-[13px] text-slate">
                  Alasan: utilisasi Sorting 83,3% dan seluruh plastik berlebih dialihkan ke{" "}
                  {routeName("residual")}.
                </p>
                <div className="mt-4">
                  <EvidenceChips
                    keys={[
                      `capacity:${SEED_ROUTE_UUID.sorting}`,
                      `route_utilization:${SEED_ROUTE_UUID.residual}`,
                    ]}
                    context={evidenceCtx}
                  />
                </div>
                <div className="mt-5">
                  <Btn variant="secondary" size="sm" onClick={() => editRoute("sorting")}>
                    Tinjau kapasitas Sorting
                  </Btn>
                </div>
              </Card>
            )}
            <Card tone="rail">
              <p className="eyebrow text-slate">Limitations</p>
              <ul className="mt-3 space-y-3 text-[14px] text-slate">
                {live ? (
                  displayLimitations.map((lim, idx) => (
                    <li key={idx}>
                      {cleanAiText(lim)}
                      {idx === 0 && isSynthetic && (
                        <div className="mt-2">
                          <EvidenceChips
                            keys={["data_quality:synthetic_data"]}
                            context={evidenceCtx}
                          />
                        </div>
                      )}
                    </li>
                  ))
                ) : (
                  <>
                    {isSynthetic && (
                      <li>
                        {syntheticNote}
                        <div className="mt-2">
                          <EvidenceChips
                            keys={["data_quality:synthetic_data"]}
                            context={evidenceCtx}
                          />
                        </div>
                      </li>
                    )}
                    <li>
                      Persentase recovery dan residu memakai asumsi yield per material yang bersifat
                      tetap, bukan hasil pengukuran harian.
                      <div className="mt-2">
                        <EvidenceChips
                          keys={["data_quality:yield_assumption"]}
                          context={evidenceCtx}
                        />
                      </div>
                    </li>
                    <li>
                      Interpretasi hanya mencakup satu snapshot run dan tidak memprediksi intake hari
                      berikutnya.
                    </li>
                  </>
                )}
              </ul>
              <div className="mt-4">
                <Btn
                  variant="text"
                  onClick={() =>
                    openResult({
                      runId: "WF-OPT-014",
                      batchId: "WF-001",
                      presetLabel: "Balanced",
                      forceInfeasible: false,
                      weights: { w1: 33, w2: 33, w3: 34 },
                    })
                  }
                >
                  Lihat hasil solver
                </Btn>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
