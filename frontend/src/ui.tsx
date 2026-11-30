import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { ArrowRight, Check, CircleAlert, Sparkles, TriangleAlert } from "lucide-react";
import type { Source } from "./lib/data";
import { formatEvidenceKey, type EvidenceContext } from "./lib/evidence";
import { fmtNum, parseId } from "./lib/format";
import emptyTps3rImg from "./assets/empty-tps3r-panoramic.jpg";

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

const press =
  "transition-[scale,background-color,box-shadow,color,border-color] duration-150 ease-out active:scale-[0.96]";

/* ---------- Surfaces ---------- */
export type Tone =
  | "paper"
  | "rail"
  | "green"
  | "mint"
  | "cream"
  | "violet"
  | "lavender"
  | "blush"
  | "danger";

// Every surface carries a 1px hairline so it never dissolves into the white canvas.
const toneSurface: Record<Tone, string> = {
  paper: "bg-paper border-line",
  rail: "bg-rail border-line",
  green: "bg-leaf-50 border-leaf-200",
  mint: "bg-mint border-mint-200",
  cream: "bg-cream border-cream-200",
  violet: "bg-violet-50 border-violet-200",
  lavender: "bg-lavender border-violet-200",
  blush: "bg-blush border-petal",
  danger: "bg-danger-50 border-danger-200",
};

export function Card({
  tone = "paper",
  className,
  children,
  ...rest
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
} & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      className={cn("rounded-2xl border p-5 shadow-card sm:p-6", toneSurface[tone], className)}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  children,
  sub,
  action,
  id,
}: {
  children: ReactNode;
  sub?: ReactNode;
  action?: ReactNode;
  id?: string;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="text-[18px] leading-[1.25] tracking-[-0.01em]">
          {children}
        </h2>
        {sub && <div className="mt-1 max-w-[60ch] text-[13px] text-slate">{sub}</div>}
      </div>
      {action}
    </div>
  );
}

/* ---------- Pills & badges ---------- */
export function ArrowDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-4 items-center justify-center rounded-full bg-current",
        className,
      )}
    >
      <ArrowRight className="size-2.5 text-paper" strokeWidth={2} />
    </span>
  );
}

const categoryTone = {
  green: "bg-soft-meadow border-sage-leaf text-deep-forest",
  danger: "bg-danger-50 border-danger-200 text-danger",
  violet: "bg-[#E1E1FA] border-[#C4B5FD] text-[#652EA3]",
} as const;
export type CategoryTone = keyof typeof categoryTone;

/** Page eyebrow pill: tinted text + trailing arrow badge. */
export function CategoryPill({
  children,
  tone = "green",
  arrow = true,
  className,
}: {
  children: ReactNode;
  tone?: CategoryTone;
  arrow?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "eyebrow inline-flex items-center gap-2 rounded-[22px] border py-1 ps-3",
        arrow ? "pe-1" : "pe-3",
        categoryTone[tone],
        className,
      )}
    >
      {children}
      {arrow && <ArrowDot />}
    </span>
  );
}

type PillTone = "green" | "amber" | "danger" | "violet" | "info" | "neutral";
const pillTone: Record<PillTone, string> = {
  green: "border-leaf-200 bg-leaf-50 text-leaf",
  amber: "border-cream-200 bg-cream text-amber-ink",
  danger: "border-danger-200 bg-danger-50 text-danger",
  violet: "border-violet-200 bg-violet-50 text-violet",
  info: "border-[#BFDBFE] bg-[#EFF6FF] text-info",
  neutral: "border-line bg-paper text-slate",
};
export function StatusPill({
  children,
  tone = "neutral",
  icon,
  className,
}: {
  children: ReactNode;
  tone?: PillTone;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-[22px] border px-2.5 py-0.5 text-[12px] font-medium leading-5",
        pillTone[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function SolverBadge({
  status,
  size = "sm",
}: {
  status: "optimal" | "infeasible";
  size?: "sm" | "lg";
}) {
  const ok = status === "optimal";
  const Icon = ok ? Check : TriangleAlert;
  return (
    <StatusPill
      tone={ok ? "green" : "danger"}
      className={size === "lg" ? "px-3 py-1 text-[13px]" : undefined}
      icon={<Icon className="size-3.5" strokeWidth={2} aria-hidden />}
    >
      {size === "lg" && <span className="font-normal opacity-80">Status solver:</span>}
      {ok ? "Optimal" : "Infeasible"}
    </StatusPill>
  );
}

export function SourceBadge({ source, className }: { source: Source; className?: string }) {
  const field = source === "field";
  return (
    <span
      className={cn(
        "eyebrow inline-flex items-center gap-1.5 whitespace-nowrap rounded-[22px] border px-2.5 py-1",
        field ? "border-leaf-200 bg-leaf-50 text-leaf" : "border-cream-200 bg-cream text-amber-ink",
        className,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", field ? "bg-leaf" : "bg-amber")} />
      {field ? "Field Data" : "Synthetic Data"}
    </span>
  );
}

/** Marks AI-generated content. Purple is reserved for this. */
export function AiTag({
  children = "Interpretasi AI",
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "eyebrow inline-flex w-fit items-center gap-1.5 rounded-[22px] border border-violet-200 bg-paper px-3 py-1 text-violet",
        className,
      )}
    >
      <Sparkles className="size-3.5" strokeWidth={1.5} aria-hidden />
      {children}
    </span>
  );
}
/** Marks backend/solver facts, as opposed to AI interpretation. */
export function FactTag({ children = "Fakta backend • PuLP" }: { children?: ReactNode }) {
  return (
    <span className="eyebrow inline-flex w-fit items-center gap-1.5 rounded-[22px] border border-line bg-paper px-3 py-1 text-slate">
      <Check className="size-3.5 text-leaf" strokeWidth={2} aria-hidden />
      {children}
    </span>
  );
}

export function EvidenceChip({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <span
      title={title}
      className="inline-flex items-center rounded-md border border-violet-200 bg-paper px-2 py-1 text-[12px] font-medium leading-4 text-ink"
    >
      {children}
    </span>
  );
}

export function EvidenceChips({
  keys,
  context,
}: {
  keys: string[];
  context?: EvidenceContext | null;
}) {
  if (!keys || keys.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {keys.map((rawKey) => (
        <EvidenceChip key={rawKey} title={rawKey}>
          {formatEvidenceKey(rawKey, context)}
        </EvidenceChip>
      ))}
    </div>
  );
}

/* ---------- Buttons ---------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ai" | "ai-solid" | "text";
  size?: "md" | "sm";
  trailing?: ReactNode;
  leading?: ReactNode;
};
export function Btn({
  variant = "primary",
  size = "md",
  trailing,
  leading,
  className,
  children,
  type = "button",
  ...rest
}: BtnProps) {
  return (
    <button
      type={type}
      {...rest}
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[29px] font-medium disabled:opacity-45 disabled:active:scale-100",
        press,
        size === "md" ? "min-h-11 px-[18px] py-3 text-[14px]" : "min-h-10 px-4 py-2 text-[13px]",
        variant === "primary" &&
          "border border-deep-forest bg-deep-forest text-paper enabled:hover:border-deep-forest-hover enabled:hover:bg-deep-forest-hover",
        variant === "secondary" &&
          "border border-sage-leaf bg-soft-meadow text-deep-forest enabled:hover:bg-soft-meadow-hover",
        variant === "ai" &&
          "border-[1.5px] border-violet bg-paper text-violet enabled:hover:bg-violet-50",
        variant === "ai-solid" &&
          "border border-violet bg-violet text-paper enabled:hover:border-[#6D28D9] enabled:hover:bg-[#6D28D9]",
        variant === "text" &&
          "rounded-lg px-1 text-deep-forest underline decoration-sage-leaf/50 underline-offset-4 hover:decoration-deep-forest",
        className,
      )}
    >
      {leading}
      {children}
      {trailing}
    </button>
  );
}

/** Inline link-style action with trailing arrow. */
export function LinkBtn({
  children,
  onClick,
  label,
}: {
  children: ReactNode;
  onClick: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="group inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-md text-[13px] font-medium text-deep-forest underline decoration-sage-leaf/50 underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-deep-forest"
    >
      {children}
      <ArrowRight
        className="size-3.5 transition-transform duration-150 ease-out group-hover:translate-x-0.5"
        strokeWidth={1.5}
        aria-hidden
      />
    </button>
  );
}

/* ---------- Segmented control (tabs or radios) with roving tabindex ---------- */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  kind = "radio",
  panelId,
  size = "md",
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  kind?: "radio" | "tabs";
  panelId?: (id: T) => string;
  size?: "md" | "sm";
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % options.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp")
      next = (i - 1 + options.length) % options.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = options.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onChange(options[next].id);
    refs.current[next]?.focus();
  };
  return (
    <div
      role={kind === "tabs" ? "tablist" : "radiogroup"}
      aria-label={label}
      className="inline-flex max-w-full flex-wrap gap-1 rounded-[29px] border border-line bg-rail p-1"
    >
      {options.map((o, i) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role={kind === "tabs" ? "tab" : "radio"}
            aria-selected={kind === "tabs" ? active : undefined}
            aria-checked={kind === "radio" ? active : undefined}
            aria-controls={kind === "tabs" && panelId ? panelId(o.id) : undefined}
            id={kind === "tabs" && panelId ? `${panelId(o.id)}-tab` : undefined}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              "whitespace-nowrap rounded-[25px] font-medium",
              press,
              size === "md" ? "min-h-9 px-4 text-[13px]" : "min-h-8 px-3 text-[12px]",
              active ? "bg-deep-forest text-paper" : "text-slate hover:bg-paper hover:text-ink",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Page header ---------- */
export function PageHeader({
  category,
  title,
  subtitle,
  actions,
  meta,
  categoryTone = "green",
  back,
}: {
  category: ReactNode;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  meta?: ReactNode;
  categoryTone?: CategoryTone;
  back?: ReactNode;
}) {
  return (
    <header className="mb-8">
      {back && <div className="mb-4">{back}</div>}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
        <div className="min-w-0 max-w-2xl">
          <CategoryPill tone={categoryTone}>{category}</CategoryPill>
          <h1 className="mt-4 text-[26px] leading-[1.15] tracking-[-0.02em] text-balance sm:text-[28px]">
            {title}
          </h1>
          {subtitle && <p className="mt-1.5 text-[15px] text-lichen text-pretty">{subtitle}</p>}
          {meta && <div className="mt-3 flex flex-wrap items-center gap-2">{meta}</div>}
        </div>
        {actions && (
          <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto max-sm:[&>button]:flex-1">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}

/** Sub-view tabs placed under the page header (e.g. Intake Batches | Batch Detail). */
export function SubNav<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: T; label: string; disabled?: boolean }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <nav aria-label={label} className="-mt-3 mb-7 overflow-x-auto border-b border-line">
      <ul className="flex min-w-max gap-6">
        {options.map((o) => {
          const active = o.id === value;
          return (
            <li key={o.id}>
              <button
                type="button"
                aria-current={active ? "page" : undefined}
                disabled={o.disabled}
                onClick={() => onChange(o.id)}
                className={cn(
                  "-mb-px inline-flex min-h-11 items-center border-b-2 text-[14px] transition-colors duration-150 disabled:opacity-40",
                  active
                    ? "border-deep-forest font-medium text-deep-forest"
                    : "border-transparent text-slate enabled:hover:text-ink",
                )}
              >
                {o.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* ---------- KPI ---------- */
export function KpiCard({
  tone,
  label,
  value,
  note,
  icon,
  illustration,
}: {
  tone: Tone;
  label: string;
  value: string;
  note: ReactNode;
  icon?: ReactNode;
  illustration?: string;
}) {
  return (
    <Card tone={tone} className="flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <span className="eyebrow pt-0.5 text-slate">{label}</span>
        {illustration ? (
          <span
            aria-hidden
            className="inline-flex size-[52px] shrink-0 overflow-hidden rounded-[12px] ring-1 ring-ink/10 shadow-card"
          >
            <img src={illustration} alt="" className="size-full object-cover" />
          </span>
        ) : (
          <span
            aria-hidden
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-paper text-ink"
          >
            {icon}
          </span>
        )}
      </div>
      <div>
        <p className="tnum text-[clamp(28px,3vw,40px)] font-medium leading-none tracking-[-0.024em]">
          {value}
        </p>
        <p className="mt-3 text-[13px] leading-snug text-slate">{note}</p>
      </div>
    </Card>
  );
}

/* ---------- Empty State (Panoramic TPS3R Illustration) ---------- */
export function EmptyState({
  title,
  description,
  action,
  secondary,
  bare,
}: {
  title: string;
  description: string;
  action: ReactNode;
  secondary?: ReactNode;
  bare?: boolean;
}) {
  const inner = (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-8 text-center sm:py-10">
      <img
        src={emptyTps3rImg}
        alt="Ilustrasi fasilitas pengolahan sampah TPS3R WasteFlow"
        className="w-full max-w-[340px] rounded-[16px] border border-line object-cover shadow-card"
      />
      <h2 className="mt-5 text-[19px] leading-snug tracking-[-0.015em] text-ink">{title}</h2>
      <p className="mt-1.5 max-w-[46ch] text-[14px] text-slate text-pretty">{description}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        {action}
        {secondary}
      </div>
    </div>
  );
  return bare ? inner : <Card>{inner}</Card>;
}

/* ---------- Tables ---------- */
export const th =
  "eyebrow whitespace-nowrap px-3 py-3 text-start font-medium text-slate first:ps-0 last:pe-0";
export const td = "px-3 py-3.5 align-middle first:ps-0 last:pe-0";

/** Horizontally scrollable on narrow viewports; focusable so keyboard users can scroll it. */
export function Table({
  children,
  label,
  className,
}: {
  children: ReactNode;
  label: string;
  className?: string;
}) {
  return (
    <div
      className="-mx-1 overflow-x-auto px-1 focus-visible:outline-offset-0"
      tabIndex={0}
      role="region"
      aria-label={`${label} (dapat digeser)`}
    >
      <table
        aria-label={label}
        className={cn("w-full border-collapse text-[14px] tnum", className)}
      >
        {children}
      </table>
    </div>
  );
}

/* ---------- Charts ---------- */
export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul aria-label="Legenda" className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-slate">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2">
          <span aria-hidden className="size-3 rounded-[4px]" style={{ background: i.color }} />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

/** Chart card with a [Grafik | Tabel Data] toggle, explicit unit and legend. */
export function ChartPanel({
  id,
  title,
  sub,
  unit,
  legend,
  chart,
  table,
  summary,
  className,
  bare,
}: {
  id: string;
  title: string;
  sub?: ReactNode;
  unit: string;
  legend?: { label: string; color: string }[];
  chart: ReactNode;
  table: ReactNode;
  summary: string;
  className?: string;
  bare?: boolean;
}) {
  const [mode, setMode] = useState<"chart" | "table">("chart");
  const body = (
    <>
      <CardTitle
        id={`${id}-title`}
        sub={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="rounded-md border border-line bg-rail px-1.5 py-0.5 text-[11px] font-medium text-slate">
              Satuan: {unit}
            </span>
            {sub}
          </span>
        }
        action={
          <Segmented
            kind="tabs"
            size="sm"
            label={`Mode tampilan ${title}`}
            value={mode}
            onChange={setMode}
            panelId={(m) => `${id}-${m}`}
            options={[
              { id: "chart", label: "Grafik" },
              { id: "table", label: "Tabel Data" },
            ]}
          />
        }
      >
        {title}
      </CardTitle>
      <div id={`${id}-${mode}`} role="tabpanel" aria-labelledby={`${id}-${mode}-tab`} key={mode}>
        {mode === "chart" ? (
          <figure className="m-0" aria-labelledby={`${id}-title`}>
            {legend && (
              <div className="mb-5">
                <Legend items={legend} />
              </div>
            )}
            {chart}
            <figcaption className="sr-only">{summary}</figcaption>
          </figure>
        ) : (
          table
        )}
      </div>
    </>
  );
  return bare ? <div className={className}>{body}</div> : <Card className={className}>{body}</Card>;
}

/* ---------- Alerts ---------- */
export function InlineAlert({
  tone = "danger",
  title,
  children,
  icon,
}: {
  tone?: "danger" | "amber" | "info";
  title: string;
  children?: ReactNode;
  icon?: ReactNode;
}) {
  const cls = {
    danger: "border-danger-200 bg-danger-50 text-danger",
    amber: "border-cream-200 bg-cream text-amber-ink",
    info: "border-[#BFDBFE] bg-[#EFF6FF] text-info",
  }[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex items-start gap-3 rounded-xl border px-4 py-3", cls)}
    >
      <span className="mt-0.5 shrink-0">
        {icon ?? <CircleAlert className="size-4" strokeWidth={1.75} aria-hidden />}
      </span>
      <div className="min-w-0 text-[13px]">
        <p className="font-medium">{title}</p>
        {children && <div className="mt-0.5 text-ink/80">{children}</div>}
      </div>
    </div>
  );
}

/* ---------- Form bits ---------- */
export const inputCls =
  "min-h-11 w-full rounded-xl border border-line-strong bg-paper px-3.5 text-base text-ink transition-[border-color,box-shadow] duration-150 placeholder:text-stone hover:border-mist focus-visible:border-ink aria-[invalid=true]:border-danger sm:text-[14px]";

export function Field({
  label,
  htmlFor,
  children,
  hint,
  error,
  required,
  aside,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  aside?: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label htmlFor={htmlFor} className="eyebrow block text-slate">
          {label}
          {required && (
            <span className="ms-1 normal-case tracking-normal text-danger">(wajib)</span>
          )}
        </label>
        {aside}
      </div>
      {children}
      {hint && !error && <p className="mt-1.5 text-[12px] text-stone">{hint}</p>}
      {error && (
        <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-[12px] text-danger">
          <CircleAlert className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}

/** Numeric input with Indonesian formatting that commits valid values live (real-time validation). */
export function NumInput({
  value,
  onChange,
  label,
  disabled,
  suffix,
  invalid,
  decimals = 1,
  className,
  id,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  disabled?: boolean;
  suffix: string;
  invalid?: boolean;
  decimals?: number;
  className?: string;
  id?: string;
}) {
  const [text, setText] = useState(fmtNum(value, decimals));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setText(fmtNum(value, decimals));
  }, [value, decimals]);
  const parsed = parseId(text);
  const unparsable = text.trim() !== "" && !(Number.isFinite(parsed) && parsed >= 0);
  return (
    <div className={cn("relative ms-auto w-28", className)}>
      <input
        id={id}
        aria-label={label}
        inputMode="decimal"
        autoComplete="off"
        disabled={disabled}
        aria-invalid={invalid || unparsable || undefined}
        value={disabled ? "" : text}
        onFocus={() => (focused.current = true)}
        onChange={(e) => {
          setText(e.target.value);
          const n = parseId(e.target.value);
          if (Number.isFinite(n) && n >= 0) onChange(n);
        }}
        onBlur={() => {
          focused.current = false;
          setText(fmtNum(value, decimals));
        }}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        className={cn(
          "min-h-10 w-full rounded-lg border bg-paper ps-2.5 text-end text-[14px] tnum transition-[border-color] duration-150 hover:border-mist disabled:border-transparent disabled:bg-transparent",
          suffix.length > 2 ? "pe-14" : "pe-9",
          invalid || unparsable ? "border-danger bg-danger-50" : "border-line-strong",
        )}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 end-2.5 flex items-center text-[11px] text-stone"
      >
        {disabled ? "" : suffix}
      </span>
    </div>
  );
}
