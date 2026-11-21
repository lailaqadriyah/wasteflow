import { useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Check,
  Info,
  Pencil,
  Route,
  TriangleAlert,
} from "lucide-react";
import { useStore } from "../lib/store";
import {
  matName,
  routeName,
  type MatrixRow,
  type Period,
  type RouteCfg,
  type RouteKey,
} from "../lib/data";
import { fmtKg, fmtNum, parseId } from "../lib/format";
import {
  Btn,
  Card,
  CardTitle,
  cn,
  Field,
  InlineAlert,
  inputCls,
  NumInput,
  PageHeader,
  StatusPill,
  SubNav,
  Table,
  td,
  th,
} from "../ui";
import facilityPavilionImg from "../assets/facility-pavilion.jpg";

const ROUTE_DOT: Record<RouteKey, string> = {
  sorting: "#D97706",
  composting: "#58A65C",
  residual: "#14532D",
};

export const rowInvalid = (r: MatrixRow) => r.compatible && r.rec + r.res > 100;

function CompatToggle({
  row,
  name,
  onToggle,
}: {
  row: MatrixRow;
  name: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={row.compatible}
      aria-label={`${name}: ${row.compatible ? "Kompatibel" : "Tidak Kompatibel"}. Klik untuk mengubah.`}
      onClick={onToggle}
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-[22px] border px-3 text-[12px] font-medium transition-[background-color,scale,color,border-color] duration-150 active:scale-[0.96]",
        row.compatible
          ? "border-sage-leaf bg-soft-meadow text-deep-forest"
          : "border-line-strong bg-rail text-slate hover:border-mist",
      )}
    >
      {row.compatible ? (
        <Check className="size-3.5" strokeWidth={2} aria-hidden />
      ) : (
        <span aria-hidden className="size-1.5 rounded-full bg-mist" />
      )}
      {row.compatible ? "Kompatibel" : "Tidak Kompatibel"}
    </button>
  );
}

function YieldTotal({ r }: { r: MatrixRow }) {
  if (!r.compatible) return <span className="text-stone">—</span>;
  const bad = rowInvalid(r);
  return bad ? (
    <span role="alert" className="inline-flex items-center gap-1 font-medium text-danger">
      <TriangleAlert className="size-3.5" strokeWidth={1.75} aria-hidden />
      {fmtNum(r.rec + r.res, 1)}% — melebihi 100,0%
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-slate">
      <Check className="size-3.5 text-leaf" strokeWidth={2} aria-hidden />
      {fmtNum(r.rec + r.res, 1)}%
    </span>
  );
}

function ValidityPill({ count }: { count: number }) {
  return count ? (
    <StatusPill tone="danger" icon={<TriangleAlert className="size-3.5" strokeWidth={1.75} />}>
      {count} pasangan melebihi 100,0%
    </StatusPill>
  ) : (
    <StatusPill tone="green" icon={<Check className="size-3.5" strokeWidth={2} />}>
      Semua pasangan valid
    </StatusPill>
  );
}

function MatrixRows({
  rows,
  update,
  showMaterial = true,
}: {
  rows: MatrixRow[];
  update: (r: MatrixRow, p: Partial<MatrixRow>) => void;
  showMaterial?: boolean;
}) {
  return (
    <>
      {rows.map((r, i) => {
        const first = i % 3 === 0;
        const bad = rowInvalid(r);
        const name = `${matName(r.mat)} ke ${routeName(r.route)}`;
        return (
          <tr
            key={`${r.mat}-${r.route}`}
            className={cn(
              "border-b border-line",
              showMaterial && first && i !== 0 && "border-t-2 border-t-line",
              bad && "bg-danger-50",
            )}
          >
            <td className={`${td} font-medium`}>
              {!showMaterial || first ? (
                matName(r.mat)
              ) : (
                <span className="sr-only">{matName(r.mat)}</span>
              )}
            </td>
            {showMaterial && <td className={td}>{routeName(r.route)}</td>}
            <td className={td}>
              <CompatToggle
                row={r}
                name={name}
                onToggle={() =>
                  update(
                    r,
                    r.compatible
                      ? { compatible: false }
                      : { compatible: true, cost: r.cost || 1000 },
                  )
                }
              />
            </td>
            <td className={td}>
              <NumInput
                label={`Biaya ${name} (Rp/kg)`}
                suffix="Rp/kg"
                decimals={0}
                className="w-32"
                value={r.cost}
                disabled={!r.compatible}
                onChange={(n) => update(r, { cost: n })}
              />
            </td>
            <td className={td}>
              <NumInput
                label={`Recovery ${name} (%)`}
                suffix="%"
                value={r.rec}
                disabled={!r.compatible}
                invalid={bad}
                onChange={(n) => update(r, { rec: n })}
              />
            </td>
            <td className={td}>
              <NumInput
                label={`Residu ${name} (%)`}
                suffix="%"
                value={r.res}
                disabled={!r.compatible}
                invalid={bad}
                onChange={(n) => update(r, { res: n })}
              />
            </td>
            <td className={`${td} whitespace-nowrap text-end text-[13px]`}>
              <YieldTotal r={r} />
            </td>
          </tr>
        );
      })}
    </>
  );
}

const RuleNote = () => (
  <InlineAlert
    tone="info"
    title="Aturan validasi yield"
    icon={<Info className="size-4" strokeWidth={1.75} aria-hidden />}
  >
    Recovery (%) + Residu (%) ≤ 100,0% untuk setiap pasangan material-jalur yang kompatibel. Sisa
    persentase adalah susut proses. Yield berasal dari profil proses yang dimasukkan, bukan sensor
    otomatis.
  </InlineAlert>
);

function FacilityHero() {
  const { routes, matrix, editRoute } = useStore();
  const totalCap = routes.reduce((s, r) => s + r.capacity, 0) || 1;
  const invalidCount = matrix.filter(rowInvalid).length;

  return (
    <header className="relative mb-8 overflow-hidden rounded-[24px] border border-line bg-[#E8F5EE] shadow-card sm:h-[356px]">
      <div className="relative h-[208px] w-full sm:absolute sm:inset-0 sm:h-full">
        <img
          src={facilityPavilionImg}
          alt="Ilustrasi paviliun pemilahan, pengomposan, dan penanganan residu TPS3R WasteFlow"
          className="h-full w-full object-cover object-[center_72%]"
        />
      </div>

      {/* Top-right floating status pills */}
      <div className="absolute end-3 top-3 z-10 flex flex-wrap items-center justify-end gap-2 sm:end-5 sm:top-5">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-paper/95 px-3.5 py-1.5 text-[12px] font-medium text-ink shadow-float backdrop-blur-sm">
          <span aria-hidden className="flex -space-x-1">
            {routes.map((r) => (
              <span
                key={r.id}
                className="size-3.5 rounded-full ring-2 ring-paper"
                style={{ background: ROUTE_DOT[r.key] }}
              />
            ))}
          </span>
          {routes.length} Jalur Aktif
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border bg-paper/95 px-3 py-1.5 text-[12px] font-medium shadow-float backdrop-blur-sm",
            invalidCount > 0 ? "border-danger-200 text-danger" : "border-line text-deep-forest",
          )}
        >
          {invalidCount > 0 ? (
            <>
              <TriangleAlert className="size-3.5" strokeWidth={2} aria-hidden />
              {invalidCount} Perlu Perbaikan
            </>
          ) : (
            <>
              <Check className="size-3.5" strokeWidth={2.25} aria-hidden />
              Matriks Valid
            </>
          )}
        </span>
      </div>

      {/* Bottom-left floating white feature card */}
      <div className="relative z-10 mx-3 -mt-7 mb-3 rounded-[22px] border border-line/90 bg-paper p-4 shadow-float sm:absolute sm:bottom-5 sm:start-5 sm:m-0 sm:w-[356px] sm:p-5">
        <p className="eyebrow text-deep-forest">Konfigurasi Fasilitas</p>
        <h1 className="mt-1 text-[21px] font-medium leading-tight tracking-[-0.02em] text-ink">
          Facility Configuration
        </h1>
        <div className="tnum mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-slate">
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="size-3.5 text-stone" strokeWidth={1.5} aria-hidden />
            TPS3R Demo • Padang
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Route className="size-3.5 text-stone" strokeWidth={1.5} aria-hidden />
            {fmtKg(totalCap)}/hari
          </span>
        </div>

        <div className="relative mt-3.5 rounded-[14px] border border-line bg-rail p-3">
          <button
            type="button"
            onClick={() => editRoute("sorting")}
            aria-label="Edit kapasitas dan profil jalur pengolahan"
            title="Edit jalur pengolahan"
            className="absolute end-2.5 top-2.5 inline-flex size-8 items-center justify-center rounded-full bg-deep-forest text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-deep-forest-hover active:scale-[0.96]"
          >
            <ArrowUpRight className="size-4" strokeWidth={2} aria-hidden />
          </button>
          <p className="pe-9 text-[11px] font-medium text-slate">Peta Kapasitas Harian (kg/hari)</p>
          <div
            aria-hidden
            className="mt-2.5 flex h-2.5 overflow-hidden rounded-full border border-line bg-paper"
          >
            {routes.map((r) => (
              <span
                key={r.id}
                className="bar-grow-x h-full"
                style={{
                  width: `${(r.capacity / totalCap) * 100}%`,
                  background: ROUTE_DOT[r.key],
                }}
              />
            ))}
          </div>
          <ul className="tnum mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] text-ink">
            {routes.map((r) => (
              <li key={r.id} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="size-2 rounded-full"
                  style={{ background: ROUTE_DOT[r.key] }}
                />
                <span className="text-slate">{r.short}</span>
                <span className="font-medium">{fmtNum(r.capacity, 0)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
}

function Routes() {
  const { matrix, setMatrix, routes, editRoute } = useStore();
  const update = (row: MatrixRow, patch: Partial<MatrixRow>) =>
    setMatrix(
      matrix.map((r) => (r.mat === row.mat && r.route === row.route ? { ...r, ...patch } : r)),
    );
  const invalid = matrix.filter(rowInvalid);

  return (
    <>
      <Card className="mb-6">
        <CardTitle
          sub="Kapasitas dinyatakan per hari (kg/hari), sama dengan periode batch intake."
          action={<StatusPill tone="info">Periode kapasitas: kg/hari</StatusPill>}
        >
          Treatment Routes
        </CardTitle>
        <Table label="Jalur pengolahan aktif" className="min-w-[640px]">
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Jalur</th>
              <th className={`${th} text-end`}>Kapasitas / Periode</th>
              <th className={th}>Material Kompatibel</th>
              <th className={th}>Status</th>
              <th className={th}>
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {routes.map((r) => {
              const mats = matrix
                .filter((m) => m.route === r.key && m.compatible)
                .map((m) => matName(m.mat));
              return (
                <tr key={r.id}>
                  <td className={td}>
                    <p className="font-medium">{r.name}</p>
                    <p className="font-mono text-[12px] text-stone">{r.id}</p>
                  </td>
                  <td className={`${td} whitespace-nowrap text-end`}>
                    {fmtNum(r.capacity, 1)} kg/{r.period}
                    {r.period !== "hari" && (
                      <span className="mt-1 block">
                        <StatusPill tone="amber">Periode tidak sesuai</StatusPill>
                      </span>
                    )}
                  </td>
                  <td className={`${td} max-w-64 text-[13px] text-slate`}>
                    {mats.length ? mats.join(", ") : "—"}
                  </td>
                  <td className={td}>
                    <StatusPill tone="green" icon={<Check className="size-3.5" strokeWidth={2} />}>
                      Aktif
                    </StatusPill>
                  </td>
                  <td className={`${td} text-end`}>
                    <Btn
                      variant="secondary"
                      size="sm"
                      leading={<Pencil className="size-3.5" strokeWidth={1.5} />}
                      onClick={() => editRoute(r.key)}
                      aria-label={`Edit ${r.name}`}
                    >
                      Edit
                    </Btn>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
        <p className="mt-4 text-[12px] text-stone">
          Kapasitas total jalur: {fmtKg(routes.reduce((s, r) => s + r.capacity, 0))}/hari
        </p>
      </Card>

      <div className="mb-6">
        <RuleNote />
      </div>

      <Card>
        <CardTitle
          sub="Validasi berjalan saat Anda mengetik. Pasangan yang tidak kompatibel tidak dikirim ke solver."
          action={<ValidityPill count={invalid.length} />}
        >
          Route Profile Matrix
        </CardTitle>
        <Table label="Matriks profil material dan jalur" className="min-w-[820px]">
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Material</th>
              <th className={th}>Jalur</th>
              <th className={th}>Kompatibilitas</th>
              <th className={`${th} text-end`}>Biaya (Rp/kg)</th>
              <th className={`${th} text-end`}>Recovery (%)</th>
              <th className={`${th} text-end`}>Residu (%)</th>
              <th className={`${th} text-end`}>Recovery + Residu</th>
            </tr>
          </thead>
          <tbody>
            <MatrixRows rows={matrix} update={update} />
          </tbody>
        </Table>
        {invalid.length > 0 && (
          <p className="mt-4 text-[13px] text-danger">
            Kurangi Recovery atau Residu pada baris yang ditandai hingga totalnya 100,0% atau
            kurang. Optimasi tidak dapat dijalankan selama baris ini belum valid.
          </p>
        )}
        <p className="mt-3 text-[12px] text-stone">
          Perubahan tersimpan otomatis dan dipakai pada optimasi berikutnya. Riwayat run lama tidak
          berubah.
        </p>
      </Card>
    </>
  );
}

function EditRoute({ k }: { k: RouteKey }) {
  const { routes, setRoutes, matrix, setMatrix, editRoute, notify } = useStore();
  const route = routes.find((r) => r.key === k)!;
  const [draft, setDraft] = useState<RouteCfg>(route);
  const [capText, setCapText] = useState(fmtNum(route.capacity, 1));
  const [rows, setRows] = useState<MatrixRow[]>(matrix.filter((m) => m.route === k));
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  const cap = parseId(capText);
  const capErr =
    (touched.cap || submitted) && !(Number.isFinite(cap) && cap > 0)
      ? "Masukkan kapasitas lebih dari 0 kg, misalnya 600,0."
      : undefined;
  const nameErr =
    (touched.name || submitted) && !draft.name.trim() ? "Nama jalur wajib diisi." : undefined;
  const bad = rows.filter(rowInvalid);
  const canSave =
    !capErr &&
    !nameErr &&
    bad.length === 0 &&
    Number.isFinite(cap) &&
    cap > 0 &&
    !!draft.name.trim();

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!canSave) return;
    setRoutes(
      routes.map((r) => (r.key === k ? { ...draft, name: draft.name.trim(), capacity: cap } : r)),
    );
    setMatrix(matrix.map((m) => rows.find((x) => x.mat === m.mat && x.route === m.route) ?? m));
    notify(`${draft.name.trim()} tersimpan • ${fmtKg(cap)}/${draft.period}`);
    editRoute(null);
  };

  return (
    <form onSubmit={save} noValidate className="space-y-6 pb-24 md:pb-0">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="route-pick" className="eyebrow text-slate">
          Jalur yang diedit
        </label>
        <select
          id="route-pick"
          value={k}
          onChange={(e) => editRoute(e.target.value as RouteKey)}
          className={cn(inputCls, "w-auto min-w-56")}
        >
          {routes.map((r) => (
            <option key={r.key} value={r.key}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      <Card>
        <CardTitle sub="Kapasitas adalah batas atas alokasi solver per periode.">
          Informasi Jalur
        </CardTitle>
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Nama jalur" htmlFor="route-name" required error={nameErr}>
            <input
              id="route-name"
              value={draft.name}
              aria-invalid={!!nameErr || undefined}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              onBlur={() => setTouched((t) => ({ ...t, name: true }))}
              className={inputCls}
            />
          </Field>
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <Field label="Kapasitas" htmlFor="route-cap" required error={capErr}>
              <div className="relative">
                <input
                  id="route-cap"
                  inputMode="decimal"
                  autoComplete="off"
                  value={capText}
                  aria-invalid={!!capErr || undefined}
                  onChange={(e) => setCapText(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, cap: true }))}
                  className={cn(inputCls, "pe-12 text-end tnum")}
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 end-3.5 flex items-center text-[12px] text-stone"
                >
                  kg
                </span>
              </div>
            </Field>
            <Field label="Periode" htmlFor="route-period">
              <select
                id="route-period"
                value={draft.period}
                onChange={(e) => setDraft({ ...draft, period: e.target.value as Period })}
                className={cn(inputCls, "w-32")}
              >
                <option value="hari">/ hari</option>
                <option value="minggu">/ minggu</option>
              </select>
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Deskripsi" htmlFor="route-desc">
              <textarea
                id="route-desc"
                rows={2}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className={cn(inputCls, "py-2.5")}
              />
            </Field>
          </div>
        </div>
        {draft.period !== "hari" && (
          <div className="mt-5">
            <InlineAlert tone="amber" title="Periode kapasitas berbeda dari periode intake">
              Batch intake dicatat per hari. Jika kapasitas disimpan per minggu, checklist kesiapan
              optimasi akan menahan tombol Run sampai periode disamakan.
            </InlineAlert>
          </div>
        )}
      </Card>

      <Card>
        <CardTitle
          sub={`Profil setiap material pada ${draft.name || route.name}.`}
          action={<ValidityPill count={bad.length} />}
        >
          Profil Material
        </CardTitle>
        <Table label={`Profil material untuk ${route.name}`} className="min-w-[720px]">
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Material</th>
              <th className={th}>Kompatibilitas</th>
              <th className={`${th} text-end`}>Biaya (Rp/kg)</th>
              <th className={`${th} text-end`}>Recovery (%)</th>
              <th className={`${th} text-end`}>Residu (%)</th>
              <th className={`${th} text-end`}>Recovery + Residu</th>
            </tr>
          </thead>
          <tbody>
            <MatrixRows
              showMaterial={false}
              rows={rows}
              update={(row, p) =>
                setRows(rows.map((r) => (r.mat === row.mat ? { ...r, ...p } : r)))
              }
            />
          </tbody>
        </Table>
        <div className="mt-4">
          <RuleNote />
        </div>
      </Card>

      {submitted && !canSave && (
        <InlineAlert title="Perubahan belum dapat disimpan">
          {[
            nameErr,
            capErr,
            bad.length ? `${bad.length} pasangan material melebihi 100,0%.` : undefined,
          ]
            .filter(Boolean)
            .join(" ")}
        </InlineAlert>
      )}

      <div className="flex justify-end gap-3 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:border-t max-md:border-line max-md:bg-paper max-md:px-4 max-md:py-3 max-md:[&>button]:flex-1">
        <Btn variant="secondary" onClick={() => editRoute(null)}>
          Batal
        </Btn>
        <Btn type="submit" disabled={bad.length > 0 || (submitted && !canSave)}>
          Simpan perubahan
        </Btn>
      </div>
    </form>
  );
}

export default function Facility() {
  const { routeEdit, editRoute, routes } = useStore();
  const r = routes.find((x) => x.key === routeEdit);
  return (
    <div className="view-enter">
      {r ? (
        <PageHeader
          category="Konfigurasi Fasilitas"
          title={`Edit ${r.name}`}
          subtitle="Ubah kapasitas, periode, dan profil material jalur ini."
          back={
            <Btn
              variant="text"
              leading={<ArrowLeft className="size-4" strokeWidth={1.5} />}
              onClick={() => editRoute(null)}
            >
              Kembali ke Treatment Routes
            </Btn>
          }
          meta={<StatusPill tone="neutral">TPS3R Demo • Padang</StatusPill>}
        />
      ) : (
        <FacilityHero />
      )}
      <SubNav
        label="Sub-halaman Facility Configuration"
        value={routeEdit ? "edit" : "routes"}
        onChange={(v) => editRoute(v === "routes" ? null : (routeEdit ?? "sorting"))}
        options={[
          { id: "routes", label: "Treatment Routes" },
          { id: "edit", label: "Edit Treatment Route" },
        ]}
      />
      {routeEdit ? <EditRoute key={routeEdit} k={routeEdit} /> : <Routes />}
    </div>
  );
}
