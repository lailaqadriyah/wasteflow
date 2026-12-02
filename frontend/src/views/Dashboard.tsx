import { CalendarDays, ChevronRight, Plus, Route } from "lucide-react";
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
  cn,
  EmptyState,
  EvidenceChip,
  KpiCard,
  LinkBtn,
  SolverBadge,
  SourceBadge,
  Table,
  td,
  th,
} from "../ui";
import heroDashboardImg from "../assets/hero-dashboard.png";
import kpiIntakeImg from "../assets/kpi-intake-ledger.png";
import kpiCompostImg from "../assets/kpi-organic-composting.png";
import kpiSortingImg from "../assets/kpi-waste-sorting.png";
import kpiCostImg from "../assets/kpi-cost-efficiency.png";

const HALO_BG = "linear-gradient(135deg, #DCFCE7 0%, #E4F7F9 52%, #F0FDF4 100%)";
const HERO_SCRIM =
  "linear-gradient(90deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.75) 45%, rgba(255,255,255,0) 75%)";

export default function Dashboard() {
  const {
    go,
    openIntake,
    openResult,
    openBatch,
    editRoute,
    dataSource,
    setOptSub,
    batches,
    runs,
    routes,
    matrix,
    demo,
    liveSnap,
  } = useStore();
  const batch = batches.find((b) => b.id === "WF-001") ?? batches[0];
  const isEmpty = !batch || runs.length === 0;
  const snap = liveSnap ?? snapshot(batch ? batchTotal(batch) : 0, routes);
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
  const dash = "—";
  const unavailable = "Tidak tersedia • perhitungan terakhir: Kapasitas Tidak Cukup";
  const waiting = "Menunggu perhitungan pertama";

  const calc = () => {
    setOptSub("config");
    go("optimization");
  };
  const steps = [
    { n: 1, label: "Catat Sampah", hint: "Isi berat sampah yang masuk", on: () => openBatch(null) },
    { n: 2, label: "Cek Jalur", hint: "Pastikan kapasitas jalur cukup", on: () => editRoute(null) },
    { n: 3, label: "Hitung Alokasi", hint: "Dapat pembagian sampah terbaik", on: calc },
    { n: 4, label: "Baca Penjelasan AI", hint: "Pahami hasilnya dengan mudah", on: () => go("ai") },
  ];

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
          <h1 className="text-[28px] font-medium leading-[1.12] tracking-[-0.02em] text-ink sm:text-[32px]">
            Beranda
          </h1>
          <p className="mt-1.5 max-w-[54ch] text-[14px] font-normal leading-relaxed text-slate">
            Pantau sampah masuk, kapasitas jalur, dan hasil pembagian sampah hari ini.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <span className="inline-flex min-h-9 items-center gap-2 whitespace-nowrap rounded-[22px] border border-line bg-paper/95 px-3 py-1 text-[12px] font-medium text-ink">
              <CalendarDays className="size-3.5 text-deep-forest" strokeWidth={1.5} aria-hidden />
              Harian • 18 Nov 2026
            </span>
            <SourceBadge source={dataSource} />
            <Btn size="sm" onClick={calc}>
              Hitung Alokasi
            </Btn>
            <Btn
              variant="secondary"
              size="sm"
              leading={<Plus className="size-4" strokeWidth={1.5} />}
              onClick={openIntake}
            >
              Catat Sampah Masuk
            </Btn>
          </div>
        </div>
      </header>

      <nav aria-label="Alur kerja harian" className="mb-6">
        <p className="eyebrow mb-2.5 text-slate">Alur kerja harian</p>
        <ol className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 xl:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.n} className="relative">
              <button
                type="button"
                onClick={s.on}
                className="group flex min-h-[68px] w-full items-center gap-3 rounded-2xl border border-line bg-paper px-4 py-3 text-start shadow-card transition-[border-color,background-color,scale] duration-150 hover:border-sage-leaf hover:bg-leaf-50 active:scale-[0.98]"
              >
                <span
                  aria-hidden
                  className={cn(
                    "inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] font-medium text-paper",
                    s.n === 4 ? "bg-violet" : "bg-deep-forest",
                  )}
                >
                  {s.n}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-medium text-ink">{s.label}</span>
                  <span className="block text-[12px] leading-snug text-slate">{s.hint}</span>
                </span>
                {i < steps.length - 1 && (
                  <ChevronRight
                    className="hidden size-4 shrink-0 text-stone xl:block"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                )}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <section
        aria-label="Ringkasan utama"
        className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4"
      >
        <KpiCard
          tone="mint"
          label="Total Sampah Masuk"
          value={batch ? fmtKg(kpi.total) : "0,0 kg"}
          illustration={kpiIntakeImg}
          note={
            batch
              ? `Data #${batch.id} • ${batch.materials.length} jenis sampah`
              : "Belum ada data sampah masuk"
          }
        />
        <KpiCard
          tone="green"
          label="Berhasil Didaur Ulang"
          value={isEmpty || infeasible ? dash : fmtPct((kpi.rec / kpi.total) * 100)}
          illustration={kpiCompostImg}
          note={
            isEmpty
              ? waiting
              : infeasible
                ? unavailable
                : `${fmtKg(kpi.rec)} • ${fmtSigned(((kpi.rec - base.rec) / base.rec) * 100)}% dibanding Cara Standar`
          }
        />
        <KpiCard
          tone="info"
          label="Sisa ke TPA"
          value={isEmpty || infeasible ? dash : fmtPct((kpi.res / kpi.total) * 100)}
          illustration={kpiSortingImg}
          note={
            isEmpty
              ? waiting
              : infeasible
                ? unavailable
                : `${fmtKg(kpi.res)} • ${fmtSigned(((kpi.res - base.res) / base.res) * 100)}% dibanding Cara Standar`
          }
        />
        <KpiCard
          tone="cream"
          label="Total Biaya Pengolahan"
          value={isEmpty || infeasible ? dash : fmtRp(kpi.cost)}
          illustration={kpiCostImg}
          note={
            isEmpty
              ? waiting
              : infeasible
                ? unavailable
                : `${fmtRp(kpi.cost / kpi.total)}/kg • ${fmtRp(base.cost - kpi.cost)} di bawah Cara Standar`
          }
        />
      </section>

      {isEmpty ? (
        <div className="mt-6">
          <EmptyState
            title="Belum Ada Data Sampah & Perhitungan"
            description="Catat sampah yang masuk hari ini, lalu cek jalur pengolahan sebelum menghitung pembagian sampah."
            action={
              <Btn leading={<Plus className="size-4" strokeWidth={1.5} />} onClick={openIntake}>
                Catat Sampah Masuk
              </Btn>
            }
            secondary={
              <Btn
                variant="secondary"
                leading={<Route className="size-4" strokeWidth={1.5} />}
                onClick={() => editRoute(null)}
              >
                Cek Jalur Pengolahan
              </Btn>
            }
          />
        </div>
      ) : (
        <>
          <section aria-label="Komposisi dan kapasitas" className="mt-6 grid gap-6 lg:grid-cols-12">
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
                sub={`Perhitungan #WF-OPT-014 • Data ${batch.id} • fokus Seimbang`}
              />
            </div>
          )}

          <section aria-label="Riwayat dan penjelasan" className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card>
              <CardTitle action={<LinkBtn onClick={() => go("history")}>Semua riwayat</LinkBtn>}>
                Perhitungan Terbaru
              </CardTitle>
              <Table label="Perhitungan terbaru" className="min-w-[440px]">
                <thead>
                  <tr className="border-b border-line">
                    <th className={th}>Perhitungan</th>
                    <th className={th}>Tanggal</th>
                    <th className={th}>Status</th>
                    <th className={th}>Fokus</th>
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
                          Lihat Detail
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
                <AiTag>Penjelasan AI</AiTag>
                <h2 className="mt-4 text-[17px] leading-snug">Penjelasan AI dilewati</h2>
                <p className="mt-2 max-w-[56ch] text-[14px] text-slate">
                  AI hanya menjelaskan hasil yang berstatus Alokasi Optimal. Perbaiki kapasitas atau
                  jalur yang bermasalah, lalu hitung ulang.
                </p>
              </Card>
            ) : (
              <Card tone="lavender" className="flex flex-col">
                <AiTag>Penjelasan AI</AiTag>
                <h2 className="mt-4 text-[19px] leading-snug tracking-[-0.01em]">
                  Jalur {sortUtil.route.short} hampir penuh:{" "}
                  {fmtPct((sortUtil.used / sortUtil.cap) * 100)} terisi
                </h2>
                <p className="mt-2 max-w-[56ch] text-[14px] text-slate">
                  Muatan {fmtKg(sortUtil.used)} dari kapasitas {fmtKg(sortUtil.cap)}, tersisa{" "}
                  {fmtKg(sortUtil.cap - sortUtil.used)}. Jika plastik atau kertas bertambah, sampah
                  bisa tidak muat.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <EvidenceChip>
                    Bukti Data: Jalur {sortUtil.route.short} (
                    {fmtPct((sortUtil.used / sortUtil.cap) * 100)} terisi)
                  </EvidenceChip>
                </div>
                <p className="mt-6 text-[12px] text-slate">
                  AI hanya membantu membaca hasil perhitungan #WF-OPT-014. Angkanya tidak diubah
                  oleh AI.
                </p>
                <div className="mt-auto pt-4">
                  <Btn variant="ai" onClick={() => go("ai")} trailing={<span aria-hidden>→</span>}>
                    Lihat Penjelasan Lengkap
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
