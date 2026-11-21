import { useEffect, useRef, useState } from "react";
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
import { batchTotal } from "../lib/data";
import { fmtKg, fmtRp } from "../lib/format";
import { AiFallback, AllocationTable, snapshot } from "../shared";
import {
  AiTag,
  Btn,
  Card,
  CardTitle,
  CategoryPill,
  EmptyState,
  EvidenceChip,
  FactTag,
  KpiCard,
  StatusPill,
} from "../ui";
import heroAiInsightsImg from "../assets/hero-ai-insights.png";

const AI_HERO_SCRIM =
  "linear-gradient(90deg, rgba(245,243,255,0.95) 0%, rgba(245,243,255,0.80) 48%, rgba(255,255,255,0) 78%)";

export default function AiInsights() {
  const { demo, notify, openResult, editRoute, go, setOptSub, batches, runs, routes } = useStore();
  const [loading, setLoading] = useState(false);
  const [stamp, setStamp] = useState("18 Nov 2026, 09.42");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const batch = batches.find((b) => b.id === "WF-001") ?? batches[0];
  const isEmpty = !batch || runs.length === 0;
  const snap = snapshot(batch ? batchTotal(batch) : 0, routes);

  const regenerate = () => {
    setLoading(true);
    timer.current = window.setTimeout(() => {
      setLoading(false);
      if (demo === "offline") return;
      const d = new Date();
      setStamp(
        `${d.getDate()} Nov 2026, ${String(d.getHours()).padStart(2, "0")}.${String(d.getMinutes()).padStart(2, "0")}`,
      );
      notify("Analisis AI dibuat ulang dari snapshot run #WF-OPT-014");
    }, 1100);
  };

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
              Run #WF-OPT-014 • Provider: Gemini API • Prompt v1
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
              Run #WF-OPT-014 berstatus Optimal dengan biaya Rp 850.000, recovery 720,0 kg (60,0%
              dari input), dan residu 180,0 kg (15,0% dari input). Titik tekan utama ada pada jalur
              Sorting yang berjalan pada 83,3% kapasitas.
            </p>
          </Card>

          <h2 className="eyebrow mb-3 mt-8 text-slate">Operational Insights</h2>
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
                Jalur Sorting mendekati batas kapasitas
              </h3>
              <p className="mt-2 text-[14px] text-slate">
                Sorting memproses 500,0 kg dari kapasitas 600,0 kg (83,3%). Sisa ruang 100,0 kg
                membuat jalur ini menjadi hambatan pertama jika volume plastik atau kertas naik.
              </p>
              <p className="eyebrow mt-4 text-slate">Evidence</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <EvidenceChip>route_utilization:route-1 = 83,3%</EvidenceChip>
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
              <div className="mt-2 flex flex-wrap gap-2">
                <EvidenceChip>metric:total_cost_rp</EvidenceChip>
                <EvidenceChip>metric:residual_kg</EvidenceChip>
              </div>
            </Card>
          </div>

          <Card className="mt-6">
            <AiTag>Optimization Interpretation</AiTag>
            <p className="mt-3 max-w-[72ch] text-[15px] text-slate">
              Dengan bobot Balanced 33/33/34, solver mengirim seluruh sampah organik ke Composting
              dan sebagian besar plastik ke Sorting. Sebanyak 50,0 kg plastik dialihkan ke Residual
              Handling karena kapasitas Sorting dipakai lebih dulu untuk kertas yang memiliki
              recovery lebih tinggi (85,0%).
            </p>
          </Card>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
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
                Alasan: utilisasi Sorting 83,3% dan seluruh plastik berlebih dialihkan ke residu.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <EvidenceChip>capacity:route-1</EvidenceChip>
              </div>
              <div className="mt-5">
                <Btn variant="secondary" size="sm" onClick={() => editRoute("sorting")}>
                  Tinjau kapasitas Sorting
                </Btn>
              </div>
            </Card>
            <Card tone="rail">
              <p className="eyebrow text-slate">Limitations</p>
              <ul className="mt-3 space-y-3 text-[14px] text-slate">
                <li>
                  Persentase recovery dan residu memakai asumsi yield per material yang bersifat
                  tetap, bukan hasil pengukuran harian.
                  <span className="mt-2 block">
                    <EvidenceChip>limitation:yield_assumption</EvidenceChip>
                  </span>
                </li>
                <li>
                  Interpretasi hanya mencakup satu snapshot run dan tidak memprediksi intake hari
                  berikutnya.
                </li>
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
