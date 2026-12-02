import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Check,
  Pencil,
  Plus,
  Route,
  TriangleAlert,
  X,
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
      aria-label={`${name}: ${row.compatible ? "Cocok" : "Tidak cocok"}. Klik untuk mengubah.`}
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
      {row.compatible ? "Cocok" : "Tidak cocok"}
    </button>
  );
}

function ValidityPill({ count }: { count: number }) {
  return count ? (
    <StatusPill tone="danger" icon={<TriangleAlert className="size-3.5" strokeWidth={1.75} />}>
      {count} aturan melebihi 100%
    </StatusPill>
  ) : (
    <StatusPill tone="green" icon={<Check className="size-3.5" strokeWidth={2} />}>
      Semua aturan valid
    </StatusPill>
  );
}

function MatrixRows({
  rows,
  update,
  showRoute,
  showCompat,
}: {
  rows: MatrixRow[];
  update: (r: MatrixRow, p: Partial<MatrixRow>) => void;
  showRoute: boolean;
  showCompat: boolean;
}) {
  return (
    <>
      {rows.map((r, i) => {
        const first = i === 0 || rows[i - 1].mat !== r.mat;
        const bad = rowInvalid(r);
        const name = `${matName(r.mat)} ke jalur ${routeName(r.route)}`;
        return (
          <tr
            key={`${r.mat}-${r.route}`}
            className={cn(
              "border-b border-line align-top",
              showRoute && first && i !== 0 && "border-t-2 border-t-line",
              bad && "bg-danger-50",
            )}
          >
            <td className={`${td} font-medium`}>
              {first ? matName(r.mat) : <span className="sr-only">{matName(r.mat)}</span>}
            </td>
            {showRoute && <td className={td}>{routeName(r.route)}</td>}
            {showCompat && (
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
            )}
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
                label={`Hasil daur ulang ${name} (%)`}
                suffix="%"
                value={r.rec}
                disabled={!r.compatible}
                invalid={bad}
                onChange={(n) => update(r, { rec: n })}
              />
            </td>
            <td className={td}>
              <NumInput
                label={`Sisa ke TPA ${name} (%)`}
                suffix="%"
                value={r.res}
                disabled={!r.compatible}
                invalid={bad}
                onChange={(n) => update(r, { res: n })}
              />
              {bad && (
                <p role="alert" className="mt-1 text-end text-[12px] font-medium text-danger">
                  Total {fmtNum(r.rec + r.res, 1)}% — maksimal 100%
                </p>
              )}
            </td>
          </tr>
        );
      })}
    </>
  );
}

const RuleNote = () => (
  <InlineAlert tone="info" title="Catatan: Persentase Daur Ulang + Sisa ke TPA maksimal 100%." />
);

function AddMaterialPanel({ onClose }: { onClose: () => void }) {
  const { materials, routes, addMaterial, notify } = useStore();
  const uid = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [touchedName, setTouchedName] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [draftRows, setDraftRows] = useState<MatrixRow[]>(() =>
    routes.map((r) => ({
      mat: "__draft__",
      route: r.key,
      compatible: r.key === "sorting" || r.key === "residual",
      cost: r.key === "sorting" ? 800 : r.key === "residual" ? 1200 : 0,
      rec: r.key === "sorting" ? 80 : 0,
      res: r.key === "sorting" ? 10 : r.key === "residual" ? 100 : 0,
    })),
  );

  useEffect(() => {
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(t);
  }, []);

  const trimmed = name.trim();
  const isDup =
    trimmed.length > 0 && materials.some((m) => m.name.toLowerCase() === trimmed.toLowerCase());
  const nameErr = isDup
    ? `Jenis sampah "${trimmed}" sudah ada di daftar.`
    : (touchedName || submitted) && !trimmed
      ? "Isi nama jenis sampah terlebih dahulu."
      : undefined;
  const hasCompat = draftRows.some((r) => r.compatible);
  const badRows = draftRows.filter(rowInvalid);
  const canSubmit = !!trimmed && !isDup && hasCompat && badRows.length === 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!canSubmit) {
      if (!trimmed || isDup) inputRef.current?.focus();
      return;
    }
    const added = addMaterial(
      trimmed,
      draftRows.map(({ route, compatible, cost, rec, res }) => ({
        route,
        compatible,
        cost: compatible ? cost : 0,
        rec: compatible ? rec : 0,
        res: compatible ? res : 0,
      })),
    );
    notify(`Jenis sampah "${added.name}" ditambahkan ke Jalur Pengolahan`);
    onClose();
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby={`${uid}-title`}
      className="mb-6 rounded-2xl border border-sage-leaf bg-leaf-50/60 p-4 sm:p-5"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 id={`${uid}-title`} className="text-[16px] font-medium text-ink">
            Tambah Jenis Sampah Baru
          </h3>
          <p className="mt-0.5 text-[13px] text-slate">
            Isi nama jenis sampah lalu pilih minimal satu jalur pengolahan yang cocok beserta biaya
            dan hasilnya.
          </p>
        </div>
        <button
          type="button"
          aria-label="Tutup form tambah jenis sampah"
          onClick={onClose}
          className="-me-1 -mt-1 inline-flex size-9 items-center justify-center rounded-full text-slate transition-colors hover:bg-paper hover:text-ink"
        >
          <X className="size-4" strokeWidth={1.75} />
        </button>
      </div>

      <div className="max-w-md">
        <Field label="Nama jenis sampah" htmlFor={`${uid}-name`} required error={nameErr}>
          <input
            ref={inputRef}
            id={`${uid}-name`}
            type="text"
            autoComplete="off"
            placeholder="Contoh: Botol Kaca, Logam & Kaleng"
            value={name}
            aria-invalid={!!nameErr || undefined}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouchedName(true)}
            className={inputCls}
          />
        </Field>
      </div>

      <div className="mt-4 rounded-xl border border-line bg-paper p-3 sm:p-4">
        <p className="eyebrow mb-2 text-slate">Aturan per jalur untuk jenis sampah ini</p>
        <Table label="Aturan jalur untuk jenis sampah baru" className="min-w-[580px]">
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Jalur</th>
              <th className={th}>Kecocokan</th>
              <th className={`${th} text-end`}>Biaya (Rp/kg)</th>
              <th className={`${th} text-end`}>Hasil Daur Ulang (%)</th>
              <th className={`${th} text-end`}>Sisa ke TPA (%)</th>
            </tr>
          </thead>
          <tbody>
            {draftRows.map((r) => {
              const bad = rowInvalid(r);
              const rLabel = `${trimmed || "Jenis sampah baru"} di jalur ${routeName(r.route)}`;
              const patch = (p: Partial<MatrixRow>) =>
                setDraftRows((prev) => prev.map((x) => (x.route === r.route ? { ...x, ...p } : x)));
              return (
                <tr
                  key={r.route}
                  className={cn("border-b border-line last:border-b-0", bad && "bg-danger-50")}
                >
                  <td className={`${td} font-medium`}>{routeName(r.route)}</td>
                  <td className={td}>
                    <CompatToggle
                      row={r}
                      name={rLabel}
                      onToggle={() =>
                        patch(
                          r.compatible
                            ? { compatible: false }
                            : { compatible: true, cost: r.cost || 800 },
                        )
                      }
                    />
                  </td>
                  <td className={td}>
                    <NumInput
                      label={`Biaya ${rLabel} (Rp/kg)`}
                      suffix="Rp/kg"
                      decimals={0}
                      className="w-32"
                      value={r.cost}
                      disabled={!r.compatible}
                      onChange={(n) => patch({ cost: n })}
                    />
                  </td>
                  <td className={td}>
                    <NumInput
                      label={`Hasil daur ulang ${rLabel} (%)`}
                      suffix="%"
                      value={r.rec}
                      disabled={!r.compatible}
                      invalid={bad}
                      onChange={(n) => patch({ rec: n })}
                    />
                  </td>
                  <td className={td}>
                    <NumInput
                      label={`Sisa ke TPA ${rLabel} (%)`}
                      suffix="%"
                      value={r.res}
                      disabled={!r.compatible}
                      invalid={bad}
                      onChange={(n) => patch({ res: n })}
                    />
                    {bad && (
                      <p role="alert" className="mt-1 text-end text-[12px] font-medium text-danger">
                        Total {fmtNum(r.rec + r.res, 1)}% — maksimal 100%
                      </p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
        {!hasCompat && (
          <p role="alert" className="mt-2 text-[12px] text-danger">
            Pilih minimal satu jalur yang cocok agar jenis sampah ini bisa diolah.
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
        <Btn variant="secondary" size="sm" onClick={onClose}>
          Batal
        </Btn>
        <Btn type="submit" size="sm" disabled={badRows.length > 0 || !hasCompat || isDup}>
          Simpan Jenis Sampah
        </Btn>
      </div>
    </form>
  );
}

function FacilityHero() {
  const { routes, matrix, editRoute } = useStore();
  const totalCap = routes.reduce((s, r) => s + r.capacity, 0) || 1;
  const invalidCount = matrix.filter(rowInvalid).length;

  return (
    <header className="relative mb-8 overflow-hidden rounded-[24px] border border-line bg-[#E8F5EE] shadow-card sm:h-[372px]">
      <div className="relative h-[208px] w-full sm:absolute sm:inset-0 sm:h-full">
        <img
          src={facilityPavilionImg}
          alt="Ilustrasi paviliun pemilahan, pengomposan, dan penanganan residu TPS3R WasteFlow"
          className="h-full w-full object-cover object-[center_72%]"
        />
      </div>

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
              {invalidCount} Perlu Diperbaiki
            </>
          ) : (
            <>
              <Check className="size-3.5" strokeWidth={2.25} aria-hidden />
              Aturan Valid
            </>
          )}
        </span>
      </div>

      <div className="relative z-10 mx-3 -mt-7 mb-3 rounded-[22px] border border-line/90 bg-paper p-4 shadow-float sm:absolute sm:bottom-5 sm:start-5 sm:m-0 sm:w-[372px] sm:p-5">
        <h1 className="text-[21px] font-medium leading-tight tracking-[-0.02em] text-ink">
          Jalur Pengolahan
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

        <div className="mt-4 rounded-2xl border border-line bg-rail p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[12px] font-medium text-slate">Kapasitas Harian (kg/hari)</p>
            <button
              type="button"
              onClick={() => editRoute("sorting")}
              aria-label="Ubah kapasitas dan aturan jalur pengolahan"
              title="Ubah jalur pengolahan"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-deep-forest text-paper shadow-card transition-[background-color,scale] duration-150 hover:bg-deep-forest-hover active:scale-[0.96]"
            >
              <ArrowUpRight className="size-4" strokeWidth={2} aria-hidden />
            </button>
          </div>
          <div
            aria-hidden
            className="mt-3 flex h-2.5 overflow-hidden rounded-full border border-line bg-paper"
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
          <ul className="tnum mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-ink">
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
  const { matrix, setMatrix, routes, editRoute, addMatOpen, setAddMatOpen } = useStore();
  const [showAll, setShowAll] = useState(false);
  const matrixSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (addMatOpen) {
      matrixSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [addMatOpen]);

  const update = (row: MatrixRow, patch: Partial<MatrixRow>) =>
    setMatrix(
      matrix.map((r) => (r.mat === row.mat && r.route === row.route ? { ...r, ...patch } : r)),
    );
  const invalid = matrix.filter(rowInvalid);
  const rows = showAll ? matrix : matrix.filter((r) => r.compatible);

  return (
    <>
      <section aria-label="Tiga jalur pengolahan aktif" className="mb-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[18px] tracking-[-0.01em]">Jalur Aktif</h2>
          <StatusPill tone="info">Kapasitas dihitung per hari (kg/hari)</StatusPill>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {routes.map((r) => {
            const mats = matrix
              .filter((m) => m.route === r.key && m.compatible)
              .map((m) => matName(m.mat));
            return (
              <Card key={r.id} className="flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="size-3 rounded-full"
                      style={{ background: ROUTE_DOT[r.key] }}
                    />
                    <h3 className="text-[16px] font-medium">{r.name}</h3>
                  </div>
                  <StatusPill tone="green" icon={<Check className="size-3.5" strokeWidth={2} />}>
                    Aktif
                  </StatusPill>
                </div>
                <p className="tnum mt-4 text-[26px] font-medium leading-none tracking-[-0.024em]">
                  {fmtNum(r.capacity, 1)}{" "}
                  <span className="text-[14px] font-normal text-slate">kg/{r.period}</span>
                </p>
                {r.period !== "hari" && (
                  <span className="mt-2 block">
                    <StatusPill tone="amber">Periode belum per hari</StatusPill>
                  </span>
                )}
                <p className="mt-3 text-[13px] text-slate">{r.description}</p>
                <p className="mt-2 text-[12px] text-stone">
                  Menerima: {mats.length ? mats.join(", ") : "belum ada jenis sampah"}
                </p>
                <div className="mt-auto pt-4">
                  <Btn
                    variant="secondary"
                    size="sm"
                    leading={<Pencil className="size-3.5" strokeWidth={1.5} />}
                    onClick={() => editRoute(r.key)}
                    aria-label={`Ubah jalur ${r.name}`}
                  >
                    Ubah
                  </Btn>
                </div>
              </Card>
            );
          })}
        </div>
        <p className="mt-3 text-[12px] text-stone">
          Total kapasitas semua jalur: {fmtKg(routes.reduce((s, r) => s + r.capacity, 0))}/hari
        </p>
      </section>

      <div className="mb-6">
        <RuleNote />
      </div>

      <div ref={matrixSectionRef} className="scroll-mt-20">
        <Card>
          <CardTitle
            sub="Biaya dan hasil setiap jenis sampah di tiap jalur. Perubahan langsung dicek saat Anda mengetik."
            action={
              <div className="flex flex-wrap items-center gap-2.5">
                <ValidityPill count={invalid.length} />
                <Btn
                  size="sm"
                  leading={<Plus className="size-4" strokeWidth={1.75} />}
                  onClick={() => setAddMatOpen(true)}
                >
                  Tambah Jenis Sampah
                </Btn>
              </div>
            }
          >
            Aturan Biaya & Hasil per Jalur
          </CardTitle>
          {addMatOpen && <AddMaterialPanel onClose={() => setAddMatOpen(false)} />}
          <label className="mb-4 inline-flex min-h-10 cursor-pointer items-center gap-2.5 text-[13px] text-slate">
            <input
              type="checkbox"
              checked={showAll}
              onChange={(e) => setShowAll(e.target.checked)}
              className="size-4"
            />
            Tampilkan yang tidak cocok
          </label>
          <Table label="Aturan biaya dan hasil per jalur" className="min-w-[640px]">
            <thead>
              <tr className="border-b border-line">
                <th className={th}>Jenis Sampah</th>
                <th className={th}>Jalur</th>
                {showAll && <th className={th}>Kecocokan</th>}
                <th className={`${th} text-end`}>Biaya (Rp/kg)</th>
                <th className={`${th} text-end`}>Hasil Daur Ulang (%)</th>
                <th className={`${th} text-end`}>Sisa ke TPA (%)</th>
              </tr>
            </thead>
            <tbody>
              <MatrixRows rows={rows} update={update} showRoute showCompat={showAll} />
            </tbody>
          </Table>
          {invalid.length > 0 && (
            <p className="mt-4 text-[13px] text-danger">
              Kurangi Daur Ulang atau Sisa ke TPA pada baris yang ditandai sampai totalnya 100% atau
              kurang. Perhitungan tidak bisa dijalankan sebelum diperbaiki.
            </p>
          )}
          <p className="mt-3 text-[12px] text-stone">
            Perubahan tersimpan otomatis dan dipakai pada perhitungan berikutnya. Riwayat lama tidak
            berubah.
          </p>
        </Card>
      </div>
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
          Jalur yang diubah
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
        <CardTitle sub="Kapasitas adalah batas jumlah sampah yang bisa masuk ke jalur ini.">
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
            <Field label="Keterangan" htmlFor="route-desc">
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
            <InlineAlert tone="amber" title="Periode kapasitas berbeda dengan data sampah masuk">
              Sampah masuk dicatat per hari. Jika kapasitas disimpan per minggu, tombol hitung akan
              tertahan sampai periodenya disamakan.
            </InlineAlert>
          </div>
        )}
      </Card>

      <Card>
        <CardTitle
          sub={`Biaya dan hasil tiap jenis sampah di jalur ${draft.name || route.name}.`}
          action={<ValidityPill count={bad.length} />}
        >
          Aturan Biaya & Hasil per Jenis Sampah
        </CardTitle>
        <Table label={`Aturan biaya dan hasil untuk ${route.name}`} className="min-w-[620px]">
          <thead>
            <tr className="border-b border-line">
              <th className={th}>Jenis Sampah</th>
              <th className={th}>Kecocokan</th>
              <th className={`${th} text-end`}>Biaya (Rp/kg)</th>
              <th className={`${th} text-end`}>Hasil Daur Ulang (%)</th>
              <th className={`${th} text-end`}>Sisa ke TPA (%)</th>
            </tr>
          </thead>
          <tbody>
            <MatrixRows
              showRoute={false}
              showCompat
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
        <InlineAlert title="Perubahan belum bisa disimpan">
          {[nameErr, capErr, bad.length ? `${bad.length} jenis sampah melebihi 100%.` : undefined]
            .filter(Boolean)
            .join(" ")}
        </InlineAlert>
      )}

      <div className="flex justify-end gap-3 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:border-t max-md:border-line max-md:bg-paper max-md:px-4 max-md:py-3 max-md:[&>button]:flex-1">
        <Btn variant="secondary" onClick={() => editRoute(null)}>
          Batal
        </Btn>
        <Btn type="submit" disabled={bad.length > 0 || (submitted && !canSave)}>
          Simpan Perubahan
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
          category="Jalur Pengolahan"
          title={`Ubah Jalur ${r.name}`}
          subtitle="Ubah kapasitas harian dan aturan biaya serta hasil untuk jalur ini."
          back={
            <Btn
              variant="text"
              leading={<ArrowLeft className="size-4" strokeWidth={1.5} />}
              onClick={() => editRoute(null)}
            >
              Kembali ke Jalur Pengolahan
            </Btn>
          }
          meta={<StatusPill tone="neutral">TPS3R Demo • Padang</StatusPill>}
        />
      ) : (
        <FacilityHero />
      )}
      {routeEdit ? <EditRoute key={routeEdit} k={routeEdit} /> : <Routes />}
    </div>
  );
}
