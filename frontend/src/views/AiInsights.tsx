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
import { cleanAiText } from "../lib/evidence";
import { fmtKg, fmtRp } from "../lib/format";
import { AiFallback, AllocationTable, snapshot } from "../shared";
import {
  AiTag,
  Btn,
  Card,
  CardTitle,
  EmptyState,
  EvidenceChip,
  EvidenceChips,
  FactTag,
  KpiCard,
  StatusPill,
} from "../ui";
import heroAiInsightsImg from "../assets/hero-ai-insights.png";

const AI_HERO_SCRIM =
  "linear-gradient(90deg, rgba(245,243,255,0.95) 0%, rgba(245,243,255,0.80) 48%, rgba(255,255,255,0) 78%)";

const Section = ({ children }: { children: string }) => (
  <h2 className="eyebrow mb-3 mt-8 text-slate">{children}</h2>
);

export default function AiInsights() {
  const {
    demo,
    openResult,
    editRoute,
    go,
    setOptSub,
    batches,
    runs,
    routes,
    dataSource,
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
  const live = aiResult?.result;

  const regenerate = () => {
    if (demo === "offline") return;
    generateAiAnalysis();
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
          <h1 className="text-[28px] font-medium leading-[1.12] tracking-[-0.02em] text-ink sm:text-[32px]">
            Penjelasan AI
          </h1>
          <p className="mt-1 max-w-[54ch] text-[14px] font-normal leading-relaxed text-slate">
            Hasil perhitungan dijelaskan dengan bahasa sederhana.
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
                {loading ? "Sedang membuat" : "Buat Ulang Penjelasan"}
              </Btn>
            )}
            <span className="inline-flex min-h-9 items-center rounded-[22px] border border-violet-200 bg-paper/90 px-3 py-1 text-[12px] text-slate">
              Dari Perhitungan #WF-OPT-014 • Dibuat oleh Gemini AI
            </span>
          </div>
        </div>
      </header>

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-line bg-rail px-4 py-3 text-[14px] text-slate">
        <ShieldAlert className="mt-0.5 size-5 shrink-0 text-ink" strokeWidth={1.5} aria-hidden />
        <p className="max-w-[80ch]">
          <span className="font-medium text-ink">Peran AI.</span> Semua angka dihitung oleh
          WasteFlow. AI hanya membantu membaca hasilnya dan tidak mengubah angka. Saran dari AI
          bukan perintah dan bukan keputusan akhir.
        </p>
      </div>

      {isEmpty ? (
        <EmptyState
          title="Belum Ada Hasil Perhitungan untuk Dijelaskan"
          description="AI hanya menjelaskan hasil perhitungan yang sudah selesai dengan status Alokasi Optimal. Hitung alokasi terlebih dahulu."
          action={
            <Btn
              leading={<SlidersHorizontal className="size-4" strokeWidth={1.5} />}
              onClick={() => {
                setOptSub("config");
                go("optimization");
              }}
            >
              Hitung Alokasi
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
            Penjelasan AI dilewati karena Kapasitas Tidak Cukup
          </h2>
          <p className="mx-auto mt-2 max-w-[52ch] text-[14px] text-slate">
            Belum ada pembagian sampah yang bisa dijelaskan. Perbaiki kapasitas atau jalur yang
            bermasalah, lalu hitung ulang.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Btn onClick={() => editRoute(null)} trailing={<span aria-hidden>→</span>}>
              Buka Jalur Pengolahan
            </Btn>
          </div>
        </Card>
      ) : demo === "offline" ? (
        <>
          <section
            aria-label="Hasil hitungan"
            className="mb-6 grid grid-cols-1 gap-4 min-[480px]:grid-cols-3"
          >
            <KpiCard
              tone="cream"
              label="Total Biaya"
              value={fmtRp(snap.kpi.cost)}
              icon={<CircleDollarSign className="size-4" strokeWidth={1.5} />}
              note="Dihitung WasteFlow"
            />
            <KpiCard
              tone="green"
              label="Sampah Didaur Ulang"
              value={fmtKg(snap.kpi.rec)}
              icon={<Recycle className="size-4" strokeWidth={1.5} />}
              note="Dihitung WasteFlow"
            />
            <KpiCard
              tone="info"
              label="Sisa ke TPA"
              value={fmtKg(snap.kpi.res)}
              icon={<Trash2 className="size-4" strokeWidth={1.5} />}
              note="Dihitung WasteFlow"
            />
          </section>
          <div className="mb-6">
            <AiFallback />
          </div>
          <Card>
            <CardTitle sub="Tetap bisa dibaca tanpa AI." action={<FactTag />}>
              Rincian Pembagian Sampah • Perhitungan #WF-OPT-014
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
          <h2 className="eyebrow mb-3 text-slate">Ringkasan Kondisi</h2>
          <Card tone="lavender">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <AiTag>Ringkasan</AiTag>
              <span className="text-[12px] text-slate">Dibuat {stamp}</span>
            </div>
            <p className="mt-4 max-w-[68ch] text-[17px] leading-relaxed tracking-[-0.005em] text-pretty">
              {live
                ? cleanAiText(live.summary)
                : "Perhitungan #WF-OPT-014 berstatus Alokasi Optimal. Biaya pengolahan Rp 850.000, sampah yang berhasil didaur ulang 720,0 kg (60,0%), dan sisa ke TPA 180,0 kg (15,0%). Titik yang perlu diperhatikan adalah jalur Pemilahan yang sudah terisi 83,3%."}
            </p>
            {!live && (
              <p className="mt-3 max-w-[68ch] text-[14px] text-slate">
                Semua sampah organik masuk ke Pengomposan. Sebanyak 50,0 kg plastik dialihkan ke
                Penanganan Residu karena kapasitas Pemilahan dipakai lebih dulu untuk kertas yang
                hasil daur ulangnya lebih tinggi (85,0%).
              </p>
            )}
          </Card>

          <Section>Temuan Penting</Section>
          {live ? (
            <div className="grid gap-6 md:grid-cols-2">
              {(live.operational_insights || []).map((item, idx) => (
                <Card key={idx}>
                  <div className="flex flex-wrap items-center gap-2">
                    <AiTag>Temuan</AiTag>
                    <StatusPill
                      tone={item.severity === "high" ? "amber" : item.severity === "medium" ? "info" : "neutral"}
                      icon={
                        item.severity === "high" ? (
                          <TriangleAlert className="size-3.5" strokeWidth={1.75} />
                        ) : (
                          <Info className="size-3.5" strokeWidth={1.75} />
                        )
                      }
                    >
                      {item.severity === "high" ? "Perlu Perhatian" : item.severity === "medium" ? "Informasi" : "Catatan"}
                    </StatusPill>
                  </div>
                  <h3 className="mt-4 text-[18px] leading-snug tracking-[-0.01em]">
                    {cleanAiText(item.title)}
                  </h3>
                  <p className="mt-2 text-[14px] text-slate">{cleanAiText(item.finding)}</p>
                  {(item.evidence || []).length > 0 && (
                    <>
                      <p className="eyebrow mt-4 text-slate">Bukti data</p>
                      <div className="mt-2">
                        <EvidenceChips keys={item.evidence} context={runSnapshot} />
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
                <AiTag>Temuan</AiTag>
                <StatusPill
                  tone="amber"
                  icon={<TriangleAlert className="size-3.5" strokeWidth={1.75} />}
                >
                  Perlu Perhatian
                </StatusPill>
              </div>
              <h3 className="mt-4 text-[18px] leading-snug tracking-[-0.01em]">
                Jalur Pemilahan hampir penuh
              </h3>
              <p className="mt-2 text-[14px] text-slate">
                Pemilahan memproses 500,0 kg dari kapasitas 600,0 kg (83,3%). Sisa ruang hanya 100,0
                kg, sehingga jalur ini jadi yang pertama penuh jika plastik atau kertas bertambah.
              </p>
              <p className="eyebrow mt-4 text-slate">Bukti data</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <EvidenceChip>Bukti Data: Jalur Pemilahan (83,3% terisi)</EvidenceChip>
              </div>
            </Card>
            <Card>
              <div className="flex flex-wrap items-center gap-2">
                <AiTag>Temuan</AiTag>
                <StatusPill tone="info" icon={<Info className="size-3.5" strokeWidth={1.75} />}>
                  Informasi
                </StatusPill>
              </div>
              <h3 className="mt-4 text-[18px] leading-snug tracking-[-0.01em]">
                Biaya dan sisa lebih rendah dari Cara Standar
              </h3>
              <p className="mt-2 text-[14px] text-slate">
                Biaya Rp 850.000 (Rp 708/kg), Rp 70.000 di bawah Cara Standar pada data yang sama.
                Sisa ke TPA 180,0 kg, sedangkan Cara Standar 210,0 kg.
              </p>
              <p className="eyebrow mt-4 text-slate">Bukti data</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <EvidenceChip>Bukti Data: Total biaya Rp 850.000</EvidenceChip>
                <EvidenceChip>Bukti Data: Sisa ke TPA 180,0 kg</EvidenceChip>
              </div>
            </Card>
          </div>
          )}

          <Section>Saran Tindakan</Section>
          {live ? (
            <div className="space-y-4">
              {(live.recommendations || []).map((rec, idx) => (
                <Card key={idx} tone="lavender">
                  <div className="flex flex-wrap items-center gap-2">
                    <AiTag>Saran</AiTag>
                    <StatusPill tone="neutral">
                      Prioritas: {rec.priority === "high" ? "Tinggi" : rec.priority === "medium" ? "Sedang" : "Rendah"}
                    </StatusPill>
                  </div>
                  <p className="mt-3 max-w-[68ch] text-[16px] leading-snug">{cleanAiText(rec.action)}</p>
                  <p className="mt-2 text-[13px] text-slate">{cleanAiText(rec.rationale)}</p>
                  {(rec.evidence || []).length > 0 && (
                    <div className="mt-4">
                      <EvidenceChips keys={rec.evidence} context={runSnapshot} />
                    </div>
                  )}
                </Card>
              ))}
            </div>
          ) : (
            <Card tone="lavender">
            <div className="flex flex-wrap items-center gap-2">
              <AiTag>Saran</AiTag>
              <StatusPill tone="neutral">Prioritas: Sedang</StatusPill>
            </div>
            <p className="mt-3 max-w-[68ch] text-[16px] leading-snug">
              Pertimbangkan menambah kapasitas Pemilahan, atau jadwalkan sebagian plastik ke shift
              berikutnya agar jalur terisi di bawah 80%.
            </p>
            <p className="mt-2 text-[13px] text-slate">
              Alasan: jalur Pemilahan sudah 83,3% terisi dan kelebihan plastik dialihkan menjadi
              sisa ke TPA.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <EvidenceChip>Bukti Data: Kapasitas Pemilahan 600,0 kg/hari</EvidenceChip>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Btn variant="secondary" size="sm" onClick={() => editRoute("sorting")}>
                Tinjau Kapasitas Pemilahan
              </Btn>
              <Btn
                variant="text"
                onClick={() =>
                  openResult({
                    runId: "WF-OPT-014",
                    batchId: "WF-001",
                    presetLabel: "Seimbang",
                    forceInfeasible: false,
                    weights: { w1: 33, w2: 33, w3: 34 },
                  })
                }
              >
                Lihat hasil perhitungan
              </Btn>
            </div>
          </Card>
          )}

          <Section>Catatan Keterbatasan</Section>
          <Card tone="rail">
            <ul className="space-y-3 text-[14px] text-slate">
              {dataSource === "synthetic" && (
                <li>
                  Perhitungan ini masih memakai{" "}
                  <span className="font-medium text-ink">Data Simulasi</span>, jadi angkanya belum
                  mencerminkan kondisi lapangan sebenarnya.
                </li>
              )}
              {live ? (
                (live.limitations || []).map((lim, idx) => <li key={idx}>{cleanAiText(lim)}</li>)
              ) : (
                <>
                  <li>
                    Persentase daur ulang dan sisa memakai aturan hasil yang tetap per jenis sampah,
                    bukan hasil timbang harian.
                  </li>
                  <li>
                    Penjelasan ini hanya untuk satu perhitungan dan tidak memprediksi sampah masuk hari
                    berikutnya.
                  </li>
                </>
              )}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}
