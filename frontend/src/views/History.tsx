import { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { useStore } from "../lib/store";
import { presetWeights, type Source } from "../lib/data";
import {
  Btn,
  Card,
  cn,
  EmptyState,
  inputCls,
  LinkBtn,
  PageHeader,
  SolverBadge,
  SourceBadge,
  StatusPill,
  SubNav,
  Table,
  td,
  th,
} from "../ui";

export default function History() {
  const {
    openResult,
    go,
    setOptSub,
    histTab,
    setHistTab,
    runs: allRuns,
    analyses: allAnalyses,
  } = useStore();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"all" | "optimal" | "infeasible">("all");
  const [src, setSrc] = useState<"all" | Source>("all");

  const runs = useMemo(
    () =>
      allRuns.filter(
        (r) =>
          (status === "all" || r.status === status) &&
          (src === "all" || r.source === src) &&
          `${r.id} ${r.batchId}`.toLowerCase().includes(q.trim().toLowerCase()),
      ),
    [allRuns, q, status, src],
  );
  const analyses = useMemo(
    () =>
      allAnalyses.filter((a) =>
        `${a.id} ${a.runId}`.toLowerCase().includes(q.trim().toLowerCase()),
      ),
    [allAnalyses, q],
  );
  const filtered = q || status !== "all" || src !== "all";
  const reset = () => {
    setQ("");
    setStatus("all");
    setSrc("all");
  };
  const totalForTab = histTab === "runs" ? allRuns.length : allAnalyses.length;
  const visibleCount = histTab === "runs" ? runs.length : analyses.length;
  const sourceOfRun = (runId: string) => allRuns.find((r) => r.id === runId)?.source;

  return (
    <div className="view-enter">
      <PageHeader
        category="Arsip"
        title="Riwayat"
        subtitle="Hasil lama disimpan apa adanya. Mengubah pengaturan tidak mengubah angka yang sudah tercatat."
      />
      <SubNav
        label="Jenis riwayat"
        value={histTab}
        onChange={setHistTab}
        options={[
          { id: "runs", label: "Riwayat Perhitungan" },
          { id: "ai", label: "Riwayat Penjelasan AI" },
        ]}
      />

      {totalForTab > 0 && (
        <Card className="mb-5 py-4 sm:py-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-full sm:w-64">
              <label htmlFor="hist-q" className="eyebrow mb-1.5 block text-slate">
                Cari perhitungan atau data
              </label>
              <div className="relative">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-stone"
                  strokeWidth={1.5}
                />
                <input
                  id="hist-q"
                  type="search"
                  placeholder="Contoh: WF-001"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className={cn(inputCls, "ps-10")}
                />
              </div>
            </div>
            {histTab === "runs" && (
              <>
                <div className="w-[calc(50%-8px)] sm:w-48">
                  <label htmlFor="hist-status" className="eyebrow mb-1.5 block text-slate">
                    Status
                  </label>
                  <select
                    id="hist-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as typeof status)}
                    className={inputCls}
                  >
                    <option value="all">Semua</option>
                    <option value="optimal">Alokasi Optimal</option>
                    <option value="infeasible">Kapasitas Tidak Cukup</option>
                  </select>
                </div>
                <div className="w-[calc(50%-8px)] sm:w-44">
                  <label htmlFor="hist-src" className="eyebrow mb-1.5 block text-slate">
                    Sumber data
                  </label>
                  <select
                    id="hist-src"
                    value={src}
                    onChange={(e) => setSrc(e.target.value as typeof src)}
                    className={inputCls}
                  >
                    <option value="all">Semua</option>
                    <option value="field">Data Lapangan</option>
                    <option value="synthetic">Data Simulasi</option>
                  </select>
                </div>
              </>
            )}
            {filtered && (
              <Btn variant="text" className="mb-2.5" onClick={reset}>
                Hapus filter
              </Btn>
            )}
          </div>
        </Card>
      )}

      {visibleCount === 0 ? (
        <EmptyState
          title={
            totalForTab === 0
              ? histTab === "runs"
                ? "Belum Ada Riwayat Perhitungan"
                : "Belum Ada Riwayat Penjelasan AI"
              : "Tidak Ada Riwayat yang Cocok"
          }
          description={
            totalForTab === 0
              ? "Setiap hasil perhitungan dan penjelasan AI yang tersimpan akan muncul di sini setelah Anda menghitung alokasi."
              : "Ubah kata kunci, status, atau sumber data untuk menelusuri arsip."
          }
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
          secondary={
            filtered && totalForTab > 0 ? (
              <Btn variant="secondary" onClick={reset}>
                Hapus filter
              </Btn>
            ) : undefined
          }
        />
      ) : (
        <Card id={`hist-${histTab}`} key={histTab} className="view-enter">
          {histTab === "runs" ? (
            <Table label="Riwayat perhitungan" className="min-w-[700px]">
              <thead>
                <tr className="border-b border-line">
                  <th className={th}>Perhitungan</th>
                  <th className={th}>Data Sampah</th>
                  <th className={th}>Tanggal</th>
                  <th className={th}>Status</th>
                  <th className={th}>Fokus</th>
                  <th className={th}>Sumber Data</th>
                  <th className={th}>
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td className={`${td} whitespace-nowrap font-medium`}>#{r.id}</td>
                    <td className={td}>{r.batchId}</td>
                    <td className={`${td} whitespace-nowrap text-slate`}>{r.date} 2026</td>
                    <td className={td}>
                      <SolverBadge status={r.status} />
                    </td>
                    <td className={`${td} whitespace-nowrap`}>{r.preset}</td>
                    <td className={td}>
                      <SourceBadge source={r.source} />
                    </td>
                    <td className={`${td} text-end`}>
                      <LinkBtn
                        label={`Lihat detail ${r.id}`}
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
                        Lihat Detail
                      </LinkBtn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <Table label="Riwayat penjelasan AI" className="min-w-[700px]">
              <thead>
                <tr className="border-b border-line">
                  <th className={th}>Penjelasan</th>
                  <th className={th}>Perhitungan</th>
                  <th className={th}>Tanggal</th>
                  <th className={th}>Dibuat Oleh</th>
                  <th className={th}>Sumber Data</th>
                  <th className={th}>Status</th>
                  <th className={th}>
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {analyses.map((a) => {
                  const source = sourceOfRun(a.runId);
                  return (
                    <tr key={a.id}>
                      <td className={`${td} whitespace-nowrap font-medium`}>#{a.id}</td>
                      <td className={td}>#{a.runId}</td>
                      <td className={`${td} whitespace-nowrap text-slate`}>{a.date} 2026</td>
                      <td className={`${td} text-slate`}>{a.model}</td>
                      <td className={td}>{source && <SourceBadge source={source} />}</td>
                      <td className={td}>
                        <StatusPill tone={a.status === "ok" ? "violet" : "neutral"}>
                          {a.status === "ok" ? "Tersimpan" : "Dilewati"}
                        </StatusPill>
                      </td>
                      <td className={`${td} text-end`}>
                        {a.status === "ok" ? (
                          <LinkBtn label={`Lihat detail ${a.id}`} onClick={() => go("ai")}>
                            Lihat Detail
                          </LinkBtn>
                        ) : (
                          <span className="text-[13px] text-stone">Tidak ada penjelasan</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card>
      )}
    </div>
  );
}
