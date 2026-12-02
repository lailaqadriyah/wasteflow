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
  residual: "info",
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
    label: "Daur Ulang",
    unit: "kg",
    get: (s: S) => s.rec,
    fmt: (n: number) => fmtNum(n, 1),
  },
  {
    key: "res",
    label: "Sisa ke TPA",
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
    notify(`Fokus "${p.label}" dipakai di pengaturan hitung`);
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
        category="Bandingkan Skenario"
        title="Bandingkan Skenario"
        subtitle="Lihat untung-rugi empat fokus prioritas pada data sampah yang sama, lalu pilih yang paling cocok."
        meta={
          <>
            <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-[22px] border border-line bg-paper px-3 py-1 text-[13px] font-medium">
              <Lock className="size-3.5" strokeWidth={1.5} aria-hidden />
              Data sampah sama • #WF-001
            </span>
            <SourceBadge source="field" />
          </>
        }
      />

      <section
        aria-label="Empat skenario"
        className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 xl:grid-cols-4"
      >
        {SCENARIOS.map((s) => {
          const badges = [
            s.cost === minCost && "Biaya Termurah",
            s.rec === maxRec && "Daur Ulang Tertinggi",
            s.res === minRes && "Sisa Paling Sedikit",
          ].filter(Boolean) as string[];
          return (
            <Card
              key={s.key}
              tone={TONES[s.key]}
              className="flex w-[78vw] max-w-80 shrink-0 snap-start flex-col sm:w-auto sm:max-w-none"
            >
              <div className="flex items-start gap-2">
                <span
                  aria-hidden
                  className="mt-1.5 size-3 shrink-0 rounded-full"
                  style={{ background: COLORS[s.key] }}
                />
                <h2 className="text-[17px] leading-snug">{s.label}</h2>
              </div>
              <div className="mt-3 flex min-h-[28px] flex-wrap gap-1.5">
                {badges.map((b) => (
                  <StatusPill key={b} tone="green">
                    {b}
                  </StatusPill>
                ))}
              </div>
              <dl className="mt-5 space-y-4">
                <div>
                  <dt className="eyebrow text-slate">Biaya</dt>
                  <dd className="tnum mt-1 text-[24px] font-medium leading-none tracking-[-0.024em]">
                    {fmtRp(s.cost)}
                  </dd>
                </div>
                <div>
                  <dt className="eyebrow text-slate">Daur Ulang</dt>
                  <dd className="tnum mt-1 text-[18px] font-medium">{fmtKg(s.rec)}</dd>
                </div>
                <div>
                  <dt className="eyebrow text-slate">Sisa ke TPA</dt>
                  <dd className="tnum mt-1 text-[18px] font-medium">{fmtKg(s.res)}</dd>
                </div>
              </dl>
              <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
                <Btn variant="secondary" size="sm" onClick={() => use(s.key)}>
                  Pakai Fokus Ini
                </Btn>
                <LinkBtn onClick={() => view(s.key)} label={`Lihat hasil ${s.label}`}>
                  Lihat Hasil
                </LinkBtn>
              </div>
            </Card>
          );
        })}
      </section>

      <ChartPanel
        id="scn"
        className="mt-6"
        title="Perbandingan Skenario"
        unit="Rp dan kg"
        sub="Tiap grafik punya skala sendiri mulai dari nol. Bandingkan batang dalam satu grafik."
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
          <Table label="Perbandingan skenario" className="min-w-[560px]">
            <thead>
              <tr className="border-b border-line">
                <th className={th}>Skenario</th>
                <th className={`${th} text-end`}>Biaya (Rp)</th>
                <th className={`${th} text-end`}>Daur Ulang (kg)</th>
                <th className={`${th} text-end`}>Sisa ke TPA (kg)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {SCENARIOS.map((s) => (
                <tr key={s.key}>
                  <td className={`${td} whitespace-nowrap font-medium`}>{s.label}</td>
                  <td className={`${td} text-end`}>{fmtNum(s.cost, 0)}</td>
                  <td className={`${td} text-end`}>{fmtNum(s.rec, 1)}</td>
                  <td className={`${td} text-end`}>{fmtNum(s.res, 1)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        }
      />

      <Card className="mt-6">
        <CardTitle sub="Selisih dibanding skenario Seimbang. Nilai asli ditampilkan, bukan hanya panah.">
          Selisih Antar Skenario
        </CardTitle>
        <Table label="Selisih skenario dibanding Seimbang" className="min-w-[640px]">
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Skenario</th>
              <th className={`${th} text-end`}>Selisih Biaya (Rp)</th>
              <th className={`${th} text-end`}>Selisih Daur Ulang (kg)</th>
              <th className={`${th} text-end`}>Selisih Sisa ke TPA (kg)</th>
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
                      {s.label}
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
