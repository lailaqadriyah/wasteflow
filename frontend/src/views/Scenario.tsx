import { Lock } from "lucide-react";
import { useStore } from "../lib/store";
import { PRESETS, SCENARIOS } from "../lib/data";
import { fmtKg, fmtNum, fmtRp, fmtSigned } from "../lib/format";
import {
  Btn,
  Card,
  CardTitle,
  ChartPanel,
  LinkBtn,
  PageHeader,
  SolverBadge,
  SourceBadge,
  StatusPill,
  Table,
  td,
  th,
  type Tone,
} from "../ui";

const COLORS: Record<string, string> = {
  balanced: "#14532D",
  cost: "#D97706",
  recovery: "#58A65C",
  residual: "#2563EB",
};
const TONES: Record<string, Tone> = {
  balanced: "green",
  cost: "cream",
  recovery: "mint",
  residual: "rail",
};
type S = (typeof SCENARIOS)[number];

const minCost = Math.min(...SCENARIOS.map((s) => s.cost));
const maxRec = Math.max(...SCENARIOS.map((s) => s.rec));
const minRes = Math.min(...SCENARIOS.map((s) => s.res));

const METRICS = [
  {
    key: "cost",
    label: "Biaya",
    unit: "Rp",
    get: (s: S) => s.cost,
    fmt: (n: number) => fmtNum(n, 0),
  },
  {
    key: "rec",
    label: "Recovery",
    unit: "kg",
    get: (s: S) => s.rec,
    fmt: (n: number) => fmtNum(n, 1),
  },
  {
    key: "res",
    label: "Residu",
    unit: "kg",
    get: (s: S) => s.res,
    fmt: (n: number) => fmtNum(n, 1),
  },
] as const;

export default function Scenario() {
  const { setWeights, go, setOptSub, notify, openResult } = useStore();
  const preset = (key: string) => PRESETS.find((p) => p.scenarioKey === key)!;
  const use = (key: string) => {
    const p = preset(key);
    setWeights(p.w);
    setOptSub("config");
    go("optimization");
    notify(`Bobot ${p.label} (${p.w.w1}/${p.w.w2}/${p.w.w3}) diterapkan`);
  };
  const view = (key: string) => {
    const p = preset(key);
    openResult({
      runId: `WF-SCN-${p.id.toUpperCase()}`,
      batchId: "WF-001",
      presetLabel: p.label,
      forceInfeasible: false,
      weights: p.w,
    });
  };
  const base = SCENARIOS[0];

  return (
    <div className="view-enter">
      <PageHeader
        category="Analisis Skenario"
        title="Scenario Analysis"
        subtitle="Bandingkan trade-off biaya, recovery, dan residu dari empat prioritas bobot pada batch dan konfigurasi yang sama."
        meta={
          <>
            <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-[22px] border border-line bg-paper px-3 py-1 text-[13px] font-medium">
              <Lock className="size-3.5" strokeWidth={1.5} aria-hidden />
              Snapshot terkunci • Batch #WF-001
            </span>
            <SourceBadge source="field" />
          </>
        }
      />

      <section
        aria-label="Empat skenario"
        className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-4"
      >
        {SCENARIOS.map((s) => (
          <Card
            key={s.key}
            tone={TONES[s.key]}
            className="flex w-[78vw] max-w-80 shrink-0 snap-start flex-col sm:w-auto sm:max-w-none"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-[16px] leading-snug">
                {s.label}
                <span className="tnum mt-0.5 block text-[13px] font-normal text-slate">
                  Bobot {s.w}
                </span>
              </h2>
              <SolverBadge status="optimal" />
            </div>
            <dl className="mt-6 space-y-4">
              <div>
                <dt className="eyebrow flex items-center justify-between gap-2 text-slate">
                  Biaya {s.cost === minCost && <StatusPill tone="green">Terendah</StatusPill>}
                </dt>
                <dd className="tnum mt-1 text-[24px] font-medium leading-none tracking-[-0.024em]">
                  {fmtRp(s.cost)}
                </dd>
              </div>
              <div>
                <dt className="eyebrow flex items-center justify-between gap-2 text-slate">
                  Recovery {s.rec === maxRec && <StatusPill tone="green">Tertinggi</StatusPill>}
                </dt>
                <dd className="tnum mt-1 text-[18px] font-medium">{fmtKg(s.rec)}</dd>
              </div>
              <div>
                <dt className="eyebrow flex items-center justify-between gap-2 text-slate">
                  Residu {s.res === minRes && <StatusPill tone="green">Terendah</StatusPill>}
                </dt>
                <dd className="tnum mt-1 text-[18px] font-medium">{fmtKg(s.res)}</dd>
              </div>
            </dl>
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
              <Btn variant="secondary" size="sm" onClick={() => use(s.key)}>
                Gunakan bobot ini
              </Btn>
              <LinkBtn onClick={() => view(s.key)} label={`Lihat run ${s.label}`}>
                Lihat run
              </LinkBtn>
            </div>
          </Card>
        ))}
      </section>

      <ChartPanel
        id="scn"
        className="mt-6"
        title="Scenario Comparison"
        unit="Rp dan kg"
        sub="Tiap metrik memakai skala sendiri mulai dari nol. Bandingkan batang dalam satu metrik."
        legend={SCENARIOS.map((s) => ({ label: s.label, color: COLORS[s.key] }))}
        summary={METRICS.map(
          (m) =>
            `${m.label}: ${SCENARIOS.map((s) => `${s.label} ${m.fmt(m.get(s))} ${m.unit}`).join(", ")}`,
        ).join(". ")}
        chart={
          <div className="grid gap-8 md:grid-cols-3">
            {METRICS.map((m) => {
              const max = Math.max(...SCENARIOS.map(m.get));
              return (
                <div key={m.key}>
                  <div
                    aria-hidden
                    className="flex h-[220px] items-end gap-2 border-b border-line-strong pt-8"
                  >
                    {SCENARIOS.map((s) => (
                      <div
                        key={s.key}
                        className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
                      >
                        <span className="tnum text-[11px] font-medium">{m.fmt(m.get(s))}</span>
                        <div
                          className="bar-grow w-full max-w-10 rounded-t-md"
                          style={{
                            height: `${(m.get(s) / max) * 100}%`,
                            background: COLORS[s.key],
                          }}
                        />
                      </div>
                    ))}
                  </div>
                  <p className="eyebrow mt-3 text-center text-slate">
                    {m.label} ({m.unit})
                  </p>
                </div>
              );
            })}
          </div>
        }
        table={
          <Table label="Perbandingan skenario" className="min-w-[640px]">
            <thead>
              <tr className="border-b border-line">
                <th className={th}>Skenario</th>
                <th className={`${th} text-end`}>Biaya (Rp)</th>
                <th className={`${th} text-end`}>Recovered (kg)</th>
                <th className={`${th} text-end`}>Residu (kg)</th>
                <th className={th}>Status kapasitas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {SCENARIOS.map((s) => (
                <tr key={s.key}>
                  <td className={`${td} whitespace-nowrap font-medium`}>
                    {s.label} <span className="font-normal text-slate">({s.w})</span>
                  </td>
                  <td className={`${td} text-end`}>{fmtNum(s.cost, 0)}</td>
                  <td className={`${td} text-end`}>{fmtNum(s.rec, 1)}</td>
                  <td className={`${td} text-end`}>{fmtNum(s.res, 1)}</td>
                  <td className={td}>
                    <SolverBadge status="optimal" />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        }
      />

      <Card className="mt-6">
        <CardTitle sub="Selisih terhadap skenario Balanced (33/33/34). Nilai absolut, bukan hanya arah.">
          Tabel Selisih Skenario
        </CardTitle>
        <Table label="Selisih skenario terhadap Balanced" className="min-w-[640px]">
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Skenario</th>
              <th className={`${th} text-end`}>Δ Biaya (Rp)</th>
              <th className={`${th} text-end`}>Δ Recovery (kg)</th>
              <th className={`${th} text-end`}>Δ Residu (kg)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {SCENARIOS.map((s) => {
              const cell = (d: number, lowerBetter: boolean, dec: number) => {
                if (s.key === "balanced") return <span className="text-stone">Acuan</span>;
                const good = lowerBetter ? d < 0 : d > 0;
                return (
                  <span className={good ? "font-medium text-leaf" : "text-danger"}>
                    {fmtSigned(d, dec)}
                    <span className="ms-1 text-[12px]">
                      {good ? "(lebih baik)" : "(lebih buruk)"}
                    </span>
                  </span>
                );
              };
              return (
                <tr key={s.key}>
                  <td className={`${td} whitespace-nowrap font-medium`}>
                    <span className="inline-flex items-center gap-2">
                      <span
                        aria-hidden
                        className="size-2.5 rounded-full"
                        style={{ background: COLORS[s.key] }}
                      />
                      {s.label} <span className="font-normal text-slate">({s.w})</span>
                    </span>
                  </td>
                  <td className={`${td} whitespace-nowrap text-end`}>
                    {cell(s.cost - base.cost, true, 0)}
                  </td>
                  <td className={`${td} whitespace-nowrap text-end`}>
                    {cell(s.rec - base.rec, false, 1)}
                  </td>
                  <td className={`${td} whitespace-nowrap text-end`}>
                    {cell(s.res - base.res, true, 1)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>
    </div>
  );
}
