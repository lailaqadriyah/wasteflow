import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Layers,
  PackageOpen,
  Plus,
  Search,
} from "lucide-react";
import { useStore } from "../lib/store";
import { batchTotal, presetWeights, type Source } from "../lib/data";
import { fmtDate, fmtKg, fmtNum } from "../lib/format";
import { CompositionPanel } from "../shared";
import {
  Btn,
  Card,
  CardTitle,
  cn,
  EmptyState,
  inputCls,
  KpiCard,
  LinkBtn,
  PageHeader,
  Segmented,
  SolverBadge,
  SourceBadge,
  Table,
  td,
  th,
} from "../ui";
import wasteSummaryBinsImg from "../assets/waste-summary-bins.png";

const SUMMARY_BG = "linear-gradient(90deg, #FBFDFB 0%, #E8F5EE 100%)";
const SUMMARY_MASK = "linear-gradient(90deg, transparent 0px, rgba(0,0,0,0.5) 10px, #000 24px)";

function List() {
  const { batches, openIntake, openBatch, setOptSub, go } = useStore();
  const [q, setQ] = useState("");
  const [date, setDate] = useState("");
  const [src, setSrc] = useState<"all" | Source>("all");

  const totalReadyKg = useMemo(() => batches.reduce((sum, b) => sum + batchTotal(b), 0), [batches]);
  const rows = useMemo(
    () =>
      batches.filter(
        (b) =>
          (src === "all" || b.source === src) &&
          (!date || b.date === date) &&
          b.id.toLowerCase().includes(q.trim().toLowerCase()),
      ),
    [batches, q, src, date],
  );
  const filtered = q || date || src !== "all";
  const clear = () => {
    setQ("");
    setDate("");
    setSrc("all");
  };

  if (batches.length === 0) {
    return (
      <EmptyState
        title="Belum Ada Catatan Sampah Masuk"
        description="Catat sampah yang masuk dari lapangan atau data simulasi untuk mulai melihat komposisinya dan menghitung pembagian ke jalur pengolahan."
        action={
          <Btn leading={<Plus className="size-4" strokeWidth={1.5} />} onClick={openIntake}>
            Catat Sampah Masuk
          </Btn>
        }
      />
    );
  }

  return (
    <>
      <section
        aria-label="Ringkasan kesiapan sampah masuk"
        style={{ background: SUMMARY_BG }}
        className="mb-5 flex min-h-[148px] items-stretch justify-between overflow-hidden rounded-[20px] border border-[#BCE5D1] shadow-card"
      >
        <div className="flex min-w-0 flex-1 flex-col justify-center px-5 py-5 sm:px-[28px] sm:py-[24px]">
          <p className="tnum text-[20px] font-medium leading-snug tracking-[-0.015em] text-ink sm:text-[22px]">
            {fmtKg(totalReadyKg)} Siap Dihitung
          </p>
          <p className="mt-1.5 text-[14px] font-normal leading-snug text-[#304040]">
            {batches.length} catatan sampah masuk sudah terverifikasi dan siap dihitung
            pembagiannya.
          </p>
          <button
            type="button"
            onClick={() => {
              setOptSub("config");
              go("optimization");
            }}
            className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-deep-forest px-3 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-paper transition-colors duration-150 hover:bg-deep-forest-hover"
          >
            Lanjut Hitung Alokasi
            <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden />
          </button>
        </div>
        <div
          aria-hidden
          className="relative w-36 shrink-0 self-stretch sm:w-[240px]"
          style={{ WebkitMaskImage: SUMMARY_MASK, maskImage: SUMMARY_MASK }}
        >
          <img
            src={wasteSummaryBinsImg}
            alt=""
            className="absolute inset-0 h-full w-full p-0 object-cover object-center"
          />
        </div>
      </section>

      <Card className="mb-5 py-4 sm:py-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-full sm:w-64">
            <label htmlFor="batch-search" className="eyebrow mb-1.5 block text-slate">
              Cari kode catatan
            </label>
            <div className="relative">
              <Search
                aria-hidden
                className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-stone"
                strokeWidth={1.5}
              />
              <input
                id="batch-search"
                type="search"
                autoComplete="off"
                placeholder="Contoh: WF-001"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className={cn(inputCls, "ps-10")}
              />
            </div>
          </div>
          <div className="w-full sm:w-48">
            <label htmlFor="batch-date" className="eyebrow mb-1.5 block text-slate">
              Tanggal masuk
            </label>
            <input
              id="batch-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <span id="src-label" className="eyebrow mb-1.5 block text-slate">
              Sumber data
            </span>
            <Segmented
              label="Filter sumber data"
              value={src}
              onChange={setSrc}
              options={[
                { id: "all", label: "Semua" },
                { id: "field", label: "Data Lapangan" },
                { id: "synthetic", label: "Data Simulasi" },
              ]}
            />
          </div>
          {filtered && (
            <Btn variant="text" onClick={clear} className="mb-2.5">
              Hapus filter
            </Btn>
          )}
        </div>
      </Card>

      {rows.length === 0 ? (
        <EmptyState
          title="Tidak Ada Catatan yang Cocok"
          description="Ubah kata kunci, tanggal, atau sumber data, atau catat sampah masuk yang baru."
          action={
            <Btn leading={<Plus className="size-4" strokeWidth={1.5} />} onClick={openIntake}>
              Catat Sampah Masuk
            </Btn>
          }
          secondary={
            filtered ? (
              <Btn variant="secondary" onClick={clear}>
                Hapus filter
              </Btn>
            ) : undefined
          }
        />
      ) : (
        <Card className="p-0 sm:p-0">
          <div className="px-5 pt-2 sm:px-6">
            <Table label="Daftar catatan sampah masuk" className="min-w-[640px]">
              <thead>
                <tr className="border-b border-line">
                  <th className={th}>Kode</th>
                  <th className={th}>Tanggal Masuk</th>
                  <th className={`${th} text-end`}>Total Berat (kg)</th>
                  <th className={th}>Sumber Data</th>
                  <th className={`${th} text-end`}>Jenis Sampah</th>
                  <th className={th}>Status</th>
                  <th className={th}>
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((b) => (
                  <tr key={b.id} className="transition-colors duration-150 hover:bg-rail">
                    <td className={`${td} whitespace-nowrap font-medium`}>{b.id}</td>
                    <td className={`${td} whitespace-nowrap text-slate`}>{fmtDate(b.date)}</td>
                    <td className={`${td} whitespace-nowrap text-end text-[15px] font-medium`}>
                      {fmtNum(batchTotal(b), 1)}
                    </td>
                    <td className={td}>
                      <SourceBadge source={b.source} />
                    </td>
                    <td className={`${td} text-end text-slate`}>{b.materials.length}</td>
                    <td className={`${td} text-[13px] text-slate`}>Siap dihitung</td>
                    <td className={`${td} text-end`}>
                      <LinkBtn onClick={() => openBatch(b.id)} label={`Lihat detail ${b.id}`}>
                        Lihat Detail
                      </LinkBtn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          <p className="border-t border-line px-6 py-3 text-[12px] text-stone">
            {rows.length} dari {batches.length} catatan ditampilkan
          </p>
        </Card>
      )}
    </>
  );
}

function Detail({ id }: { id: string }) {
  const {
    batches,
    materials,
    runs: allRuns,
    openBatch,
    setSelectedBatchId,
    setOptSub,
    go,
    openResult,
  } = useStore();
  const b = batches.find((x) => x.id === id) ?? batches[0];
  if (!b) return null;
  const total = batchTotal(b);
  const runs = allRuns.filter((r) => r.batchId === b.id);
  const next = () => {
    setSelectedBatchId(b.id);
    setOptSub("config");
    go("optimization");
  };
  return (
    <>
      <Card
        tone="green"
        className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <p className="eyebrow text-deep-forest">Langkah berikutnya</p>
          <p className="mt-1 text-[16px] font-medium text-ink">
            Data {b.id} siap dihitung pembagiannya.
          </p>
          <p className="mt-0.5 text-[13px] text-slate">
            WasteFlow akan membagi {fmtKg(total)} sampah ke jalur pengolahan.
          </p>
        </div>
        <Btn
          className="min-h-12 px-6 text-[15px] max-sm:w-full"
          onClick={next}
          trailing={<ArrowRight className="size-4" strokeWidth={2} aria-hidden />}
        >
          Lanjut Hitung Alokasi
        </Btn>
      </Card>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <label htmlFor="detail-batch" className="eyebrow text-slate">
          Catatan
        </label>
        <select
          id="detail-batch"
          value={b.id}
          onChange={(e) => openBatch(e.target.value)}
          className={cn(inputCls, "w-auto min-w-48")}
        >
          {batches.map((x) => (
            <option key={x.id} value={x.id}>
              {x.id} • {fmtDate(x.date)}
            </option>
          ))}
        </select>
        <SourceBadge source={b.source} />
      </div>

      <section aria-label="Ringkasan catatan" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          tone="mint"
          label="Total Berat"
          value={fmtKg(total)}
          icon={<PackageOpen className="size-4" strokeWidth={1.5} />}
          note="Dihitung ulang oleh sistem saat disimpan"
        />
        <KpiCard
          tone="green"
          label="Jenis Sampah"
          value={`${b.materials.length} jenis`}
          icon={<Layers className="size-4" strokeWidth={1.5} />}
          note={`dari ${materials.length} jenis yang tersedia`}
        />
        <Card className="flex flex-col justify-between gap-3 sm:col-span-2 xl:col-span-1">
          <span className="eyebrow text-slate">Keterangan</span>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[14px]">
            <dt className="text-slate">Tanggal</dt>
            <dd>{fmtDate(b.date)}</dd>
            <dt className="text-slate">Sumber</dt>
            <dd>{b.source === "field" ? "Data Lapangan" : "Data Simulasi"}</dd>
            <dt className="text-slate">Catatan</dt>
            <dd className="text-pretty">{b.notes ?? "—"}</dd>
          </dl>
        </Card>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <CompositionPanel batch={b} id="batch-comp" className="lg:col-span-7" />
        <Card className="lg:col-span-5">
          <CardTitle sub="Perhitungan yang memakai data sampah ini.">
            Riwayat Perhitungan Data Ini
          </CardTitle>
          {runs.length ? (
            <ul className="divide-y divide-line">
              {runs.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0"
                >
                  <div>
                    <p className="font-medium">#{r.id}</p>
                    <p className="text-[13px] text-slate">
                      {r.date} • {r.preset}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <SolverBadge status={r.status} />
                    <LinkBtn
                      label={`Buka ${r.id}`}
                      onClick={() =>
                        openResult({
                          runId: r.id,
                          batchId: r.batchId,
                          presetLabel: r.preset,
                          forceInfeasible: r.status === "infeasible",
                          weights: presetWeights(r.preset),
                        })
                      }
                    >
                      Buka
                    </LinkBtn>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-slate">
              Data ini belum pernah dihitung.
            </p>
          )}
        </Card>
      </div>
    </>
  );
}

export default function Waste() {
  const { openIntake, batchDetail, openBatch, batches } = useStore();
  const activeDetail = batches.length > 0 ? batchDetail : null;
  return (
    <div className="view-enter">
      <PageHeader
        category="Penerimaan Sampah"
        title={activeDetail ? `Detail Catatan ${activeDetail}` : "Sampah Masuk"}
        subtitle={
          activeDetail
            ? "Rincian jenis sampah dan sumber data catatan ini."
            : "Catat sampah yang masuk setiap hari, lalu lanjutkan ke perhitungan."
        }
        back={
          activeDetail ? (
            <Btn
              variant="text"
              leading={<ArrowLeft className="size-4" strokeWidth={1.5} />}
              onClick={() => openBatch(null)}
            >
              Kembali ke daftar sampah masuk
            </Btn>
          ) : undefined
        }
        actions={
          <Btn
            variant={activeDetail ? "secondary" : "primary"}
            onClick={openIntake}
            leading={<Plus className="size-4" strokeWidth={1.5} />}
          >
            Catat Sampah Masuk
          </Btn>
        }
      />
      {activeDetail ? <Detail id={activeDetail} /> : <List />}
    </div>
  );
}
