import { useEffect, useId, useRef, useState } from "react";
import { Info, Plus, Trash2, X } from "lucide-react";
import { useStore } from "./lib/store";
import { matName, type MaterialKey, type Source } from "./lib/data";
import { fmtDate, fmtKg, fmtNum, parseId } from "./lib/format";
import { Btn, cn, Field, InlineAlert, inputCls, SourceBadge } from "./ui";

interface Line {
  key: MaterialKey;
  kg: string;
}

const defaultLines: Line[] = [
  { key: "organik", kg: "500,0" },
  { key: "plastik", kg: "350,0" },
  { key: "kertas", kg: "200,0" },
  { key: "residu", kg: "150,0" },
];

const lineError = (kg: string) => {
  const n = parseId(kg);
  if (!kg.trim()) return "Isi berat jenis sampah.";
  if (!Number.isFinite(n) || n <= 0) return "Masukkan angka lebih dari 0, misalnya 150,0.";
  return undefined;
};

const todayLocal = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

function DrawerForm({ onClose }: { onClose: () => void }) {
  const { addBatch, notify, dataSource, batches, materials, jumpToAddMaterial } = useStore();
  const uid = useId();
  const [date, setDate] = useState(todayLocal);
  const [source, setSource] = useState<Source | "">(dataSource);
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>(defaultLines);
  const [pick, setPick] = useState<MaterialKey | "">("");
  const [pickKg, setPickKg] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  const total = lines.reduce((s, l) => {
    const n = parseId(l.kg);
    return s + (Number.isFinite(n) && n > 0 ? n : 0);
  }, 0);
  const nextId = `WF-${String(batches.length + 1).padStart(3, "0")}`;
  const duplicate = pick ? lines.find((l) => l.key === pick) : undefined;
  const pickKgErr = touched.pickKg && pickKg ? lineError(pickKg) : undefined;

  const show = (k: string) => submitted || touched[k];
  const dateErr = show("date") && !date ? "Pilih tanggal penerimaan." : undefined;
  const sourceErr =
    submitted && !source ? "Pilih sumber data: Data Lapangan atau Data Simulasi." : undefined;
  const linesErr =
    submitted && lines.length === 0 ? "Tambahkan minimal satu jenis sampah." : undefined;
  const errCount = [
    dateErr,
    sourceErr,
    linesErr,
    ...lines.map((l) => (show(`kg-${l.key}`) ? lineError(l.kg) : undefined)),
  ].filter(Boolean).length;

  const addLine = () => {
    if (!pick || duplicate) return;
    const kg = pickKg.trim() ? pickKg : "";
    setLines((p) => [...p, { key: pick, kg }]);
    const added = pick;
    setPick("");
    setPickKg("");
    setTouched((t) => ({ ...t, pickKg: false }));
    requestAnimationFrame(() => document.getElementById(`${uid}-kg-${added}`)?.focus());
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const firstBad =
      (!date && `${uid}-date`) ||
      (!source && `${uid}-src`) ||
      (lines.length === 0 && `${uid}-add`) ||
      (lines.find((l) => lineError(l.kg)) &&
        `${uid}-kg-${lines.find((l) => lineError(l.kg))!.key}`);
    if (firstBad) {
      requestAnimationFrame(() =>
        (document.getElementById(firstBad) as HTMLElement | null)?.focus(),
      );
      return;
    }
    const id = addBatch({
      date,
      source: source as Source,
      notes: notes.trim() || undefined,
      materials: lines.map((l) => ({ key: l.key, kg: parseId(l.kg) })),
    });
    notify(`Catatan ${id} tersimpan • ${fmtKg(total)}`);
    onClose();
  };

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6">
        <p className="text-[13px] text-slate">
          Catatan ini akan tersimpan dengan kode{" "}
          <span className="font-medium text-ink">{nextId}</span> dan bisa langsung dihitung
          alokasinya.
        </p>
        {submitted && errCount > 0 && (
          <InlineAlert title={`${errCount} isian perlu diperbaiki`}>
            Periksa pesan di dekat setiap kolom yang ditandai merah.
          </InlineAlert>
        )}

        <fieldset className="space-y-5">
          <legend className="mb-4 text-[15px] font-medium">Informasi sampah masuk</legend>
          <Field label="Tanggal penerimaan" htmlFor={`${uid}-date`} error={dateErr} required>
            <input
              id={`${uid}-date`}
              type="date"
              value={date}
              aria-invalid={!!dateErr || undefined}
              onChange={(e) => setDate(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, date: true }))}
              className={inputCls}
            />
          </Field>

          <Field
            label="Sumber data"
            htmlFor={`${uid}-src`}
            required
            error={sourceErr}
            aside={
              source ? (
                <SourceBadge source={source} />
              ) : (
                <span className="text-[12px] text-stone">Belum dipilih</span>
              )
            }
            hint="Label sumber data ikut tampil di hasil hitungan dan riwayat."
          >
            <div
              id={`${uid}-src`}
              tabIndex={-1}
              className="grid grid-cols-2 gap-2 outline-offset-4"
            >
              {(["field", "synthetic"] as const).map((s) => {
                const on = source === s;
                return (
                  <label
                    key={s}
                    className={cn(
                      "flex min-h-14 cursor-pointer flex-col justify-center rounded-xl border px-3.5 py-2 transition-[border-color,background-color] duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink",
                      on
                        ? s === "field"
                          ? "border-leaf bg-leaf-50"
                          : "border-amber bg-cream"
                        : "border-line-strong hover:border-mist",
                    )}
                  >
                    <input
                      type="radio"
                      name={`${uid}-source`}
                      className="sr-only"
                      checked={on}
                      onChange={() => setSource(s)}
                    />
                    <span className="eyebrow">
                      {s === "field" ? "Data Lapangan" : "Data Simulasi"}
                    </span>
                    <span className="text-[12px] text-slate">
                      {s === "field" ? "Ditimbang di lokasi TPS3R" : "Data simulasi untuk uji coba"}
                    </span>
                  </label>
                );
              })}
            </div>
          </Field>

          <Field
            label="Catatan"
            htmlFor={`${uid}-notes`}
            hint="Opsional. Misalnya asal pengangkutan atau kondisi material."
          >
            <textarea
              id={`${uid}-notes`}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={cn(inputCls, "py-2.5")}
            />
          </Field>
        </fieldset>

        <section
          aria-labelledby={`${uid}-rcpt`}
          className="rounded-2xl border border-line bg-rail p-4"
        >
          <div className="flex items-baseline justify-between border-b border-dashed border-line-strong pb-3">
            <h3 id={`${uid}-rcpt`} className="text-[15px] font-medium">
              Jenis sampah
            </h3>
            <span className="text-[12px] text-stone">{fmtDate(date) || "—"}</span>
          </div>

          {lines.length > 0 && (
            <div className="flex items-center gap-2 pt-3" aria-hidden>
              <span className="eyebrow flex-1 text-slate">Jenis Sampah</span>
              <span className="eyebrow w-32 text-end text-slate">Berat (kg)</span>
              <span className="w-10" />
            </div>
          )}
          <ul id={`${uid}-lines`} className="divide-y divide-dashed divide-line-strong">
            {lines.map((l) => {
              const name = matName(l.key, materials);
              const err = show(`kg-${l.key}`) ? lineError(l.kg) : undefined;
              return (
                <li key={l.key} className="py-2">
                  <div className="flex items-center gap-2">
                    <label htmlFor={`${uid}-kg-${l.key}`} className="min-w-0 flex-1 text-[14px]">
                      {name}
                      <span className="sr-only">, berat dalam kilogram</span>
                    </label>
                    <div className="relative w-32 shrink-0">
                      <input
                        id={`${uid}-kg-${l.key}`}
                        inputMode="decimal"
                        autoComplete="off"
                        value={l.kg}
                        aria-invalid={!!err || undefined}
                        aria-describedby={err ? `${uid}-kg-${l.key}-err` : undefined}
                        onChange={(e) =>
                          setLines((p) =>
                            p.map((x) => (x.key === l.key ? { ...x, kg: e.target.value } : x)),
                          )
                        }
                        onBlur={() => setTouched((t) => ({ ...t, [`kg-${l.key}`]: true }))}
                        className={cn(inputCls, "pe-10 text-end tnum")}
                      />
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-[12px] text-stone"
                      >
                        kg
                      </span>
                    </div>
                    <button
                      type="button"
                      aria-label={`Hapus ${name}`}
                      onClick={() => setLines((p) => p.filter((x) => x.key !== l.key))}
                      className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-slate transition-[background-color,color,scale] duration-150 hover:bg-danger-50 hover:text-danger active:scale-[0.96]"
                    >
                      <Trash2 className="size-4" strokeWidth={1.5} />
                    </button>
                  </div>
                  {err && (
                    <p
                      id={`${uid}-kg-${l.key}-err`}
                      role="alert"
                      className="mt-1 text-end text-[12px] text-danger me-12"
                    >
                      {err}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          {lines.length === 0 && (
            <p className="py-4 text-center text-[13px] text-slate">
              Belum ada jenis sampah. Pilih jenis sampah di bawah untuk memulai.
            </p>
          )}
          {linesErr && (
            <p role="alert" className="pb-2 text-[12px] text-danger">
              {linesErr}
            </p>
          )}

          <div className="mt-1 border-t border-dashed border-line-strong pt-3">
            <div className="flex flex-wrap items-start gap-2">
              <div className="min-w-0 flex-[2_1_10rem]">
                <label htmlFor={`${uid}-add`} className="eyebrow mb-1.5 block text-slate">
                  Tambah jenis sampah
                </label>
                <select
                  id={`${uid}-add`}
                  value={pick}
                  aria-invalid={!!duplicate || undefined}
                  aria-describedby={duplicate ? `${uid}-dup` : `${uid}-add-hint`}
                  onChange={(e) => setPick(e.target.value as MaterialKey)}
                  className={inputCls}
                >
                  <option value="">Pilih jenis sampah</option>
                  {materials.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.name}
                      {lines.some((l) => l.key === m.key) ? " (sudah ada)" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-32 shrink-0">
                <label htmlFor={`${uid}-addkg`} className="eyebrow mb-1.5 block text-slate">
                  Berat (kg)
                </label>
                <input
                  id={`${uid}-addkg`}
                  inputMode="decimal"
                  autoComplete="off"
                  value={pickKg}
                  disabled={!!duplicate}
                  aria-invalid={!!pickKgErr || undefined}
                  onChange={(e) => setPickKg(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, pickKg: true }))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addLine();
                    }
                  }}
                  className={cn(inputCls, "text-end tnum disabled:opacity-50")}
                />
              </div>
              <Btn
                variant="secondary"
                className="mt-[22px]"
                disabled={!pick || !!duplicate || !!pickKgErr}
                leading={<Plus className="size-4" strokeWidth={1.5} />}
                onClick={addLine}
              >
                Tambah
              </Btn>
            </div>
            <p id={`${uid}-add-hint`} className="mt-2 text-[12px] leading-snug text-stone">
              Jenis sampah tidak ditemukan?{" "}
              <button
                type="button"
                onClick={jumpToAddMaterial}
                className="font-medium text-deep-forest underline decoration-sage-leaf/60 underline-offset-2 hover:decoration-deep-forest"
              >
                Tambahkan dulu di menu Jalur Pengolahan.
              </button>
            </p>
            {duplicate && (
              <p id={`${uid}-dup`} role="alert" className="mt-2 text-[12px] text-danger">
                {matName(duplicate.key, materials)} sudah tercatat di catatan ini. Jenis sampah yang
                sama tidak boleh dicatat dua kali;{" "}
                <button
                  type="button"
                  className="font-medium underline underline-offset-2"
                  onClick={() => {
                    const k = duplicate.key;
                    setPick("");
                    requestAnimationFrame(() => document.getElementById(`${uid}-kg-${k}`)?.focus());
                  }}
                >
                  ubah beratnya pada baris yang ada
                </button>
                .
              </p>
            )}
            {pickKgErr && !duplicate && <p className="mt-2 text-[12px] text-danger">{pickKgErr}</p>}
          </div>

          <div className="mt-4 border-t-2 border-line-strong pt-3">
            <div className="flex items-baseline justify-between">
              <span className="text-[13px] text-slate">Perkiraan total berat</span>
              <output
                aria-live="polite"
                className="tnum text-[20px] font-medium tracking-[-0.02em]"
              >
                {fmtNum(total, 1)} kg
              </output>
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-[12px] text-stone">
              <Info className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
              Angka ini hanya perkiraan. Total berat akhir dihitung ulang oleh sistem saat catatan
              disimpan.
            </p>
          </div>
        </section>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line bg-paper px-6 py-4">
        <span className="tnum text-[13px] text-slate sm:hidden">{fmtKg(total)}</span>
        <div className="ms-auto flex gap-3">
          <Btn variant="secondary" onClick={onClose}>
            Batal
          </Btn>
          <Btn type="submit">Simpan Catatan</Btn>
        </div>
      </div>
    </form>
  );
}

export function IntakeDrawer() {
  const { intakeOpen, closeIntake } = useStore();
  const panel = useRef<HTMLDivElement>(null);
  const [session, setSession] = useState(0);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!intakeOpen) return;
    lastFocus.current = document.activeElement as HTMLElement;
    setSession((s) => s + 1);
    const t = window.setTimeout(
      () => panel.current?.querySelector<HTMLElement>("input")?.focus(),
      30,
    );
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return closeIntake();
      if (e.key !== "Tab" || !panel.current) return;
      const f = [
        ...panel.current.querySelectorAll<HTMLElement>(
          "button:not(:disabled), input:not(:disabled), select, textarea, [href]",
        ),
      ].filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      lastFocus.current?.focus();
    };
  }, [intakeOpen, closeIntake]);

  return (
    <div
      className={cn(
        "fixed inset-0 z-50",
        !intakeOpen && "pointer-events-none invisible transition-[visibility] delay-200 duration-0",
      )}
    >
      <div
        aria-hidden
        onClick={closeIntake}
        className={cn(
          "absolute inset-0 bg-ink/35 transition-opacity duration-200 ease-out",
          intakeOpen ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="intake-title"
        className={cn(
          "absolute inset-y-0 end-0 flex w-full max-w-[480px] flex-col bg-paper shadow-drawer transition-transform duration-200 ease-out",
          intakeOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 id="intake-title" className="text-[18px] tracking-[-0.01em]">
            Catat Sampah Masuk
          </h2>
          <button
            type="button"
            aria-label="Tutup panel"
            onClick={closeIntake}
            className="-me-2 inline-flex size-10 items-center justify-center rounded-full transition-[background-color,scale] duration-150 hover:bg-rail active:scale-[0.96]"
          >
            <X className="size-5" strokeWidth={1.5} />
          </button>
        </div>
        {intakeOpen && <DrawerForm key={session} onClose={closeIntake} />}
      </div>
    </div>
  );
}
