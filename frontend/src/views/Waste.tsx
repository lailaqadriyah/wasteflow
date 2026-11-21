import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Layers,
  PackageOpen,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { useStore } from "../lib/store";
import { MATERIALS, batchTotal, presetWeights, type Source } from "../lib/data";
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
  SubNav,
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
        title="Belum Ada Batch Intake Sampah"
        description="Catat penerimaan sampah harian dari lapangan atau data simulasi untuk mulai memeriksa komposisi material dan menjalankan optimasi alokasi di TPS3R."
        action={
          <Btn leading={<Plus className="size-4" strokeWidth={1.5} />} onClick={openIntake}>
            Buat Batch Intake
          </Btn>
        }
      />
    );
  }

  return (
    <>
      <section
        aria-label="Ringkasan kesiapan intake"
        style={{ background: SUMMARY_BG }}
        className="mb-5 flex min-h-[148px] items-stretch justify-between overflow-hidden rounded-[20px] border border-[#BCE5D1] shadow-card"
      >
        <div className="flex min-w-0 flex-1 flex-col justify-center px-5 py-5 sm:px-[28px] sm:py-[24px]">
          <p className="tnum text-[20px] font-medium leading-snug tracking-[-0.015em] text-ink sm:text-[22px]">
            {fmtKg(totalReadyKg)} Siap Dioptimasi
          </p>
          <p className="mt-1.5 text-[14px] font-normal leading-snug text-[#304040]">
            {batches.length} batch intake aktif terverifikasi dan siap dijalankan pada solver PuLP.
          </p>
          <button
            type="button"
            onClick={() => {
              setOptSub("config");
              go("optimization");
            }}
            className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-deep-forest px-3 py-1 text-[11px] font-medium uppercase tracking-[0.06em] text-paper transition-colors duration-150 hover:bg-deep-forest-hover"
          >
            Status Batch: Aktif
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
              Cari ID batch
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
              Tanggal intake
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
                { id: "field", label: "Field Data" },
                { id: "synthetic", label: "Synthetic Data" },
              ]}
            />
          </div>
          {filtered && (
            <Btn variant="text" onClick={clear} className="mb-2.5">
              Reset filter
            </Btn>
          )}
        </div>
      </Card>

      {rows.length === 0 ? (
        <EmptyState
          title="Tidak Ada Batch yang Cocok dengan Filter"
          description="Ubah kata kunci pencarian, tanggal penerimaan, atau filter sumber data, atau catat batch intake baru."
          action={
            <Btn leading={<Plus className="size-4" strokeWidth={1.5} />} onClick={openIntake}>
              Buat Batch Intake
            </Btn>
          }
          secondary={
            filtered ? (
              <Btn variant="secondary" onClick={clear}>
                Reset filter
              </Btn>
            ) : undefined
          }
        />
      ) : (
        <Card className="p-0 sm:p-0">
          <div className="px-5 pt-2 sm:px-6">
            <Table label="Daftar batch intake" className="min-w-[640px]">
              <thead>
                <tr className="border-b border-line">
                  <th className={th}>ID Batch</th>
                  <th className={th}>Tanggal Intake</th>
                  <th className={`${th} text-end`}>Total Berat (kg)</th>
                  <th className={th}>Sumber</th>
                  <th className={`${th} text-end`}>Item</th>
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
                    <td className={`${td} text-[13px] text-slate`}>Siap dioptimasi</td>
                    <td className={`${td} text-end`}>
                      <LinkBtn onClick={() => openBatch(b.id)} label={`Lihat detail ${b.id}`}>
                        Lihat detail
                      </LinkBtn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          <p className="border-t border-line px-6 py-3 text-[12px] text-stone">
            {rows.length} dari {batches.length} batch ditampilkan
          </p>
        </Card>
      )}
    </>
  );
}

function Detail({ id }: { id: string }) {
  const {
    batches,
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
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="detail-batch" className="eyebrow text-slate">
            Batch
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
        <Btn
          className="max-sm:w-full"
          leading={<SlidersHorizontal className="size-4" strokeWidth={1.5} />}
          onClick={() => {
            setSelectedBatchId(b.id);
            setOptSub("config");
            go("optimization");
          }}
        >
          Optimasi batch ini
        </Btn>
      </div>

      <section aria-label="Ringkasan batch" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          tone="mint"
          label="Total Berat"
          value={fmtKg(total)}
          icon={<PackageOpen className="size-4" strokeWidth={1.5} />}
          note="Diverifikasi backend saat disimpan"
        />
        <KpiCard
          tone="green"
          label="Item Material"
          value={`${b.materials.length} kategori`}
          icon={<Layers className="size-4" strokeWidth={1.5} />}
          note={`dari ${MATERIALS.length} kategori terdaftar`}
        />
        <Card className="flex flex-col justify-between gap-3 sm:col-span-2 xl:col-span-1">
          <span className="eyebrow text-slate">Informasi batch</span>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[14px]">
            <dt className="text-slate">Tanggal</dt>
            <dd>{fmtDate(b.date)}</dd>
            <dt className="text-slate">Sumber</dt>
            <dd>{b.source === "field" ? "Field Data" : "Synthetic Data"}</dd>
            <dt className="text-slate">Catatan</dt>
            <dd className="text-pretty">{b.notes ?? "—"}</dd>
          </dl>
        </Card>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <CompositionPanel batch={b} id="batch-comp" className="lg:col-span-7" />
        <Card className="lg:col-span-5">
          <CardTitle sub="Run yang memakai snapshot batch ini.">Riwayat Optimasi Batch</CardTitle>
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
              Batch ini belum pernah dioptimasi.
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
        title={activeDetail ? `Detail Batch ${activeDetail}` : "Waste Management"}
        subtitle={
          activeDetail
            ? "Rincian material dan sumber data batch intake."
            : "Catat batch intake harian dan tinjau komposisi material sebelum optimasi."
        }
        back={
          activeDetail ? (
            <Btn
              variant="text"
              leading={<ArrowLeft className="size-4" strokeWidth={1.5} />}
              onClick={() => openBatch(null)}
            >
              Kembali ke daftar batch
            </Btn>
          ) : undefined
        }
        actions={
          <Btn
            variant={activeDetail ? "secondary" : "primary"}
            onClick={openIntake}
            leading={<Plus className="size-4" strokeWidth={1.5} />}
          >
            Buat Batch Intake
          </Btn>
        }
      />
      <SubNav
        label="Sub-halaman Waste Management"
        value={activeDetail ? "detail" : "list"}
        onChange={(v) => openBatch(v === "list" ? null : (activeDetail ?? batches[0]?.id ?? null))}
        options={[
          { id: "list", label: "Intake Batches" },
          { id: "detail", label: "Batch Detail", disabled: batches.length === 0 },
        ]}
      />
      {activeDetail ? <Detail id={activeDetail} /> : <List />}
    </div>
  );
}
