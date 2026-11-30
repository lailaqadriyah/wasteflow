import { CalendarDays, Plus, Route } from "lucide-react";
import { useStore } from "../lib/store";
import { batchTotal, presetWeights, type Run } from "../lib/data";
import { fmtKg, fmtPct, fmtRp, fmtSigned } from "../lib/format";
import { diagnose, SNAPSHOT_ISSUE } from "../lib/diagnose";
import {
  AiFallback,
  BaselineChart,
  CompositionPanel,
  InfeasibleAlert,
  UtilizationPanel,
  snapshot,
} from "../shared";
import {
  AiTag,
  Btn,
  Card,
  CardTitle,
  CategoryPill,
  EmptyState,
  EvidenceChips,
  KpiCard,
  LinkBtn,
  SolverBadge,
  SourceBadge,
  Table,
  td,
  th,
} from "../ui";
import type { EvidenceContext } from "../lib/evidence";
import heroDashboardImg from "../assets/hero-dashboard.png";
import kpiIntakeImg from "../assets/kpi-intake-ledger.png";
import kpiCompostImg from "../assets/kpi-organic-composting.png";
import kpiSortingImg from "../assets/kpi-waste-sorting.png";
import kpiCostImg from "../assets/kpi-cost-efficiency.png";

const HALO_BG = "linear-gradient(135deg, #DCFCE7 0%, #E4F7F9 52%, #F0FDF4 100%)";
const HERO_SCRIM =
  "linear-gradient(90deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.75) 45%, rgba(255,255,255,0) 75%)";

export default function Dashboard() {
  const { go, openIntake, openResult, dataSource, setOptSub, batches, runs, routes, matrix, demo } =
    useStore();
  const batch = batches.find((b) => b.id === "WF-001") ?? batches[0];
  const isEmpty = !batch || runs.length === 0;
  const snap = snapshot(batch ? batchTotal(batch) : 0, routes);
  const { kpi, base } = snap;
  const infeasible = demo === "infeasible";
  const issues = diagnose(batch, matrix, routes);
  const open = (r: Run) =>
    openResult({
      runId: r.id,
      batchId: r.batchId,
      presetLabel: r.preset,
      forceInfeasible: r.status === "infeasible",
      weights: presetWeights(r.preset),
    });
  const sortUtil = snap.util.find((u) => u.route.key === "sorting")!;
  const dashEvidenceCtx: EvidenceContext = {
    routes: [
      {
        route_id: "route-1",
        route_name: sortUtil.route.name,
        allocated_kg: sortUtil.used,
        capacity_kg: sortUtil.cap,
        utilization_rate: sortUtil.cap > 0 ? sortUtil.used / sortUtil.cap : 0,
      },
      {
        route_id: "55555555-5555-4555-8555-555555555552",
        route_name: sortUtil.route.name,
        allocated_kg: sortUtil.used,
        capacity_kg: sortUtil.cap,
        utilization_rate: sortUtil.cap > 0 ? sortUtil.used / sortUtil.cap : 0,
      },
    ],
  };
  const dash = "—";

  return (
    <div className="view-enter">
      <header className="relative mb-6 flex min-h-[240px] items-center overflow-hidden rounded-[24px] border border-line bg-paper">
        <img
          src={heroDashboardImg}
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
        />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-paper/75 md:hidden" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: HERO_SCRIM }}
        />
        <div className="relative z-10 w-full max-w-[660px] px-5 py-6 sm:px-[32px] sm:py-[28px]">
          <CategoryPill tone="green">Ringkasan Operasional</CategoryPill>
          <h1 className="mt-2.5 text-[28px] font-medium leading-[1.12] tracking-[-0.02em] text-ink sm:text-[32px]">
            Dashboard
          </h1>
          <p className="mt-1.5 max-w-[54ch] text-[14px] font-normal leading-relaxed text-slate">
            Pemantauan penerimaan sampah, kapasitas jalur, dan hasil alokasi PuLP.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex min-h-9 items-center gap-2 whitespace-nowrap rounded-[22px] border border-line bg-paper/95 px-3 py-1 text-[12px] font-medium text-ink">
              <CalendarDays className="size-3.5 text-deep-forest" strokeWidth={1.5} aria-hidden />
              Harian • 18 Nov 2026
            </span>
            <SourceBadge source={dataSource} />
            <Btn
              size="sm"
              onClick={() => {
                setOptSub("config");
                go("optimization");
              }}
            >
              Jalankan Optimasi
            </Btn>
            <Btn
              variant="secondary"
              size="sm"
              leading={<Plus className="size-4" strokeWidth={1.5} />}
              onClick={openIntake}
            >
              Catat Intake
            </Btn>
          </div>
        </div>
      </header>

      <section
        aria-label="Indikator utama"
        className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          tone="mint"
          label="Total Intake"
          value={batch ? fmtKg(kpi.total) : "0,0 kg"}
          illustration={kpiIntakeImg}
          note={
            batch
              ? `Batch #${batch.id} • ${batch.materials.length} kategori material`
              : "Belum ada batch intake aktif"
          }
        />
        <KpiCard
          tone="green"
          label="Material Recovery"
          value={isEmpty || infeasible ? dash : fmtPct((kpi.rec / kpi.total) * 100)}
          illustration={kpiCompostImg}
          note={
            isEmpty
              ? "Menunggu run optimasi pertama"
              : infeasible
                ? "Tidak tersedia • run terakhir Infeasible"
                : `${fmtKg(kpi.rec)} pulih • ${fmtSigned(((kpi.rec - base.rec) / base.rec) * 100)}% vs Baseline Greedy`
          }
        />
        <KpiCard
          tone="violet"
          label="Residu Akhir"
          value={isEmpty || infeasible ? dash : fmtPct((kpi.res / kpi.total) * 100)}
          illustration={kpiSortingImg}
          note={
            isEmpty
              ? "Menunggu run optimasi pertama"
              : infeasible
                ? "Tidak tersedia • run terakhir Infeasible"
                : `${fmtKg(kpi.res)} residu • ${fmtSigned(((kpi.res - base.res) / base.res) * 100)}% vs Baseline Greedy`
          }
        />
        <KpiCard
          tone="cream"
          label="Biaya Pengolahan"
          value={isEmpty || infeasible ? dash : fmtRp(kpi.cost)}
          illustration={kpiCostImg}
          note={
            isEmpty
              ? "Menunggu run optimasi pertama"
              : infeasible
                ? "Tidak tersedia • run terakhir Infeasible"
                : `${fmtRp(kpi.cost / kpi.total)}/kg • ${fmtRp(base.cost - kpi.cost)} di bawah Baseline Greedy`
          }
        />
      </section>

      {isEmpty ? (
        <div className="mt-6">
          <EmptyState
            title="Belum Ada Data Operasional & Optimasi"
            description="Catat batch penerimaan sampah harian terlebih dahulu atau tinjau kapasitas jalur pengolahan sebelum menjalankan solver PuLP."
            action={
              <Btn leading={<Plus className="size-4" strokeWidth={1.5} />} onClick={openIntake}>
                Buat Batch Intake
              </Btn>
            }
            secondary={
              <Btn
                variant="secondary"
                leading={<Route className="size-4" strokeWidth={1.5} />}
                onClick={() => go("facility")}
              >
                Konfigurasi Jalur
              </Btn>
            }
          />
        </div>
      ) : (
        <>
          <section
            aria-label="Distribusi dan kapasitas"
            className="mt-6 grid gap-6 lg:grid-cols-12"
          >
            <CompositionPanel batch={batch} className="lg:col-span-5" />
            {infeasible ? (
              <div className="lg:col-span-7">
                <InfeasibleAlert issues={issues.length ? issues : [SNAPSHOT_ISSUE]} compact />
              </div>
            ) : (
              <UtilizationPanel snap={snap} className="lg:col-span-7" />
            )}
          </section>

          {!infeasible && (
            <div
              className="mt-6 rounded-[22px] border border-sage-leaf/25 p-[20px]"
              style={{ background: HALO_BG }}
            >
              <BaselineChart
                snap={snap}
                id="dash-cmp"
                sub={`Run #WF-OPT-014 • Batch #${batch.id} • bobot 33/33/34`}
              />
            </div>
          )}

          <section aria-label="Riwayat dan insight" className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card>
              <CardTitle action={<LinkBtn onClick={() => go("history")}>Semua riwayat</LinkBtn>}>
                Recent Optimization Runs
              </CardTitle>
              <Table label="Riwayat optimasi terbaru" className="min-w-[440px]">
                <thead>
                  <tr className="border-b border-line">
                    <th className={th}>Run</th>
                    <th className={th}>Tanggal</th>
                    <th className={th}>Status</th>
                    <th className={th}>Prioritas</th>
                    <th className={th}>
                      <span className="sr-only">Aksi</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {runs.slice(0, 4).map((r) => (
                    <tr key={r.id}>
                      <td className={`${td} whitespace-nowrap font-medium`}>#{r.id}</td>
                      <td className={`${td} whitespace-nowrap text-slate`}>{r.date}</td>
                      <td className={td}>
                        <SolverBadge status={r.status} />
                      </td>
                      <td className={`${td} whitespace-nowrap`}>{r.preset}</td>
                      <td className={`${td} text-end`}>
                        <LinkBtn onClick={() => open(r)} label={`Lihat detail ${r.id}`}>
                          Detail
                        </LinkBtn>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card>

            {demo === "offline" ? (
              <AiFallback compact />
            ) : infeasible ? (
              <Card tone="rail" className="flex flex-col">
                <AiTag>AI Operational Insight</AiTag>
                <h2 className="mt-4 text-[17px] leading-snug">Analisis AI dilewati</h2>
                <p className="mt-2 max-w-[56ch] text-[14px] text-slate">
                  Gemini hanya menafsirkan run berstatus Optimal. Perbaiki batasan yang gagal lalu
                  jalankan ulang optimasi.
                </p>
              </Card>
            ) : (
              <Card tone="lavender" className="flex flex-col">
                <AiTag>AI Operational Insight</AiTag>
                <h2 className="mt-4 text-[19px] leading-snug tracking-[-0.01em]">
                  Jalur Sorting mendekati batas kapasitas pada{" "}
                  {fmtPct((sortUtil.used / sortUtil.cap) * 100)}
                </h2>
                <p className="mt-2 max-w-[56ch] text-[14px] text-slate">
                  Beban {fmtKg(sortUtil.used)} dari {fmtKg(sortUtil.cap)} menyisakan{" "}
                  {fmtKg(sortUtil.cap - sortUtil.used)}. Lonjakan intake plastik atau kertas dapat
                  membuat alokasi tidak layak.
                </p>
                <div className="mt-4">
                  <EvidenceChips
                    keys={["route_utilization:55555555-5555-4555-8555-555555555552"]}
                    context={dashEvidenceCtx}
                  />
                </div>
                <p className="mt-6 text-[12px] text-slate">
                  Interpretasi AI berdasarkan hasil solver run #WF-OPT-014 dan bobot yang dipilih.
                </p>
                <div className="mt-auto pt-4">
                  <Btn variant="ai" onClick={() => go("ai")} trailing={<span aria-hidden>→</span>}>
                    Lihat analisis
                  </Btn>
                </div>
              </Card>
            )}
          </section>
        </>
      )}
    </div>
  );
}
