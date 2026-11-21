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

  return (
    <div className="view-enter">
      <PageHeader
        category="Arsip Snapshot"
        title="History"
        subtitle="Riwayat merepresentasikan snapshot saat run dibuat. Perubahan konfigurasi tidak mengubah hasil lama."
      />
      <SubNav
        label="Jenis riwayat"
        value={histTab}
        onChange={setHistTab}
        options={[
          { id: "runs", label: "Optimization Runs" },
          { id: "ai", label: "AI Analyses" },
        ]}
      />

      {totalForTab > 0 && (
        <Card className="mb-5 py-4 sm:py-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-full sm:w-64">
              <label htmlFor="hist-q" className="eyebrow mb-1.5 block text-slate">
                Cari run atau batch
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
                <div className="w-[calc(50%-8px)] sm:w-44">
                  <label htmlFor="hist-status" className="eyebrow mb-1.5 block text-slate">
                    Status solver
                  </label>
                  <select
                    id="hist-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as typeof status)}
                    className={inputCls}
                  >
                    <option value="all">Semua</option>
                    <option value="optimal">Optimal</option>
                    <option value="infeasible">Infeasible</option>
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
                    <option value="field">Field Data</option>
                    <option value="synthetic">Synthetic Data</option>
                  </select>
                </div>
              </>
            )}
            {filtered && (
              <Btn variant="text" className="mb-2.5" onClick={reset}>
                Reset filter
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
                ? "Belum Ada Riwayat Optimasi"
                : "Belum Ada Riwayat Analisis AI"
              : "Tidak Ada Riwayat yang Cocok dengan Filter"
          }
          description={
            totalForTab === 0
              ? "Snapshot setiap run PuLP dan interpretasi AI yang tersimpan akan muncul di sini setelah optimasi dijalankan."
              : "Ubah kata kunci pencarian, status solver, atau sumber data untuk menelusuri arsip run terdahulu."
          }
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
          secondary={
            filtered && totalForTab > 0 ? (
              <Btn variant="secondary" onClick={reset}>
                Reset filter
              </Btn>
            ) : undefined
          }
        />
      ) : (
        <Card id={`hist-${histTab}`} key={histTab} className="view-enter">
          {histTab === "runs" ? (
            <Table label="Riwayat optimasi" className="min-w-[700px]">
              <thead>
                <tr className="border-b border-line">
                  <th className={th}>Run ID</th>
                  <th className={th}>Batch</th>
                  <th className={th}>Tanggal</th>
                  <th className={th}>Status Solver</th>
                  <th className={th}>Prioritas</th>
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
                        label={`Buka snapshot ${r.id}`}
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
                        Detail
                      </LinkBtn>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <Table label="Riwayat analisis AI" className="min-w-[640px]">
              <thead>
                <tr className="border-b border-line">
                  <th className={th}>Analisis</th>
                  <th className={th}>Run</th>
                  <th className={th}>Tanggal</th>
                  <th className={th}>Model</th>
                  <th className={th}>Status</th>
                  <th className={th}>
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {analyses.map((a) => (
                  <tr key={a.id}>
                    <td className={`${td} whitespace-nowrap font-medium`}>#{a.id}</td>
                    <td className={td}>#{a.runId}</td>
                    <td className={`${td} whitespace-nowrap text-slate`}>{a.date} 2026</td>
                    <td className={`${td} text-slate`}>{a.model}</td>
                    <td className={td}>
                      <StatusPill tone={a.status === "ok" ? "violet" : "neutral"}>
                        {a.status === "ok" ? "Tersimpan" : "Dilewati"}
                      </StatusPill>
                    </td>
                    <td className={`${td} text-end`}>
                      {a.status === "ok" ? (
                        <LinkBtn label={`Buka analisis ${a.id}`} onClick={() => go("ai")}>
                          Detail
                        </LinkBtn>
                      ) : (
                        <span className="text-[13px] text-stone">Tidak ada analisis</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      )}
    </div>
  );
}
