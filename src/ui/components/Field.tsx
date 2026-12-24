import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { parseNumberEs } from "@/ui/parse";

const labelStyle = { color: "var(--text-secondary)" };
const inputClass =
  "tabular-nums w-full rounded-md border px-2.5 py-1.5 text-sm outline-none transition-colors focus:border-[var(--accent)] disabled:opacity-50";
const inputStyle = { background: "var(--surface-raised)", color: "var(--text)" };

function formatDraft(value: number): string {
  if (!Number.isFinite(value)) return "";
  return String(Math.round(value * 1e6) / 1e6).replace(".", ",");
}

const displayFmt = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 6, useGrouping: "always" });

/** Resting display: "200.000", "3,2". parseNumberEs reads it back unchanged. */
function formatDisplay(value: number): string {
  return Number.isFinite(value) ? displayFmt.format(Math.round(value * 1e6) / 1e6) : "";
}

function decimalsOf(step: number): number {
  const s = String(step);
  return s.includes(".") ? s.split(".")[1].length : 0;
}

/**
 * A bare numeric input that keeps the user's in-progress text as a draft.
 *
 * The previous version clamped and committed on every keystroke, which
 * made some values impossible to type: in a field with `min=0.2`, typing
 * "0.3" passed through "0", got clamped to 0.2 and the input jumped. It
 * also snapped back when the field was cleared. Now:
 *
 * - a keystroke commits only when the draft is a complete, in-range number;
 * - out-of-range or incomplete drafts are shown as invalid, not overwritten;
 * - on blur the value is clamped and the draft normalised;
 * - ↑/↓ step the value (Shift ×10), like a native number input.
 */
export function NumberInput({
  value,
  onChange,
  step = 1,
  min,
  max,
  integer = false,
  disabled,
  className = inputClass,
  style,
  id,
  ariaLabel,
  suffix,
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  integer?: boolean;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
  ariaLabel?: string;
  suffix?: string;
}) {
  const [draft, setDraft] = useState(() => formatDisplay(value));
  const focused = useRef(false);

  // Follow external changes (another tab, reset, step buttons) unless the user is mid-edit.
  useEffect(() => {
    if (!focused.current) setDraft(formatDisplay(value));
  }, [value]);

  const clamp = (v: number) => {
    let out = integer ? Math.round(v) : v;
    if (min !== undefined) out = Math.max(min, out);
    if (max !== undefined) out = Math.min(max, out);
    return out;
  };

  const parsed = parseNumberEs(draft);
  const inRange =
    Number.isFinite(parsed) && (min === undefined || parsed >= min) && (max === undefined || parsed <= max);
  const invalid = draft.trim() !== "" && !inRange;

  const commitDraft = (text: string) => {
    setDraft(text);
    const v = parseNumberEs(text);
    if (!Number.isFinite(v)) return;
    if ((min !== undefined && v < min) || (max !== undefined && v > max)) return;
    onChange(integer ? Math.round(v) : v);
  };

  const stepBy = (dir: 1 | -1, factor: number) => {
    const base = Number.isFinite(parsed) ? parsed : value;
    const decimals = Math.max(decimalsOf(step), 0);
    const next = clamp(Number((base + dir * step * factor).toFixed(Math.min(decimals + 2, 10))));
    setDraft(formatDraft(next));
    onChange(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      stepBy(e.key === "ArrowUp" ? 1 : -1, e.shiftKey ? 10 : 1);
    } else if (e.key === "Enter") {
      (e.target as HTMLInputElement).blur();
    }
  };

  const hint =
    min !== undefined && max !== undefined
      ? `Entre ${formatDraft(min)} y ${formatDraft(max)}`
      : min !== undefined
        ? `Mínimo ${formatDraft(min)}`
        : max !== undefined
          ? `Máximo ${formatDraft(max)}`
          : undefined;

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        inputMode={integer ? "numeric" : "decimal"}
        autoComplete="off"
        spellCheck={false}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        title={invalid ? hint : undefined}
        className={className}
        style={{
          ...inputStyle,
          ...style,
          ...(invalid ? { borderColor: "var(--critical)" } : {}),
          paddingRight: suffix ? `${Math.max(1.5, suffix.length * 0.45 + 0.9)}rem` : undefined,
        }}
        value={draft}
        disabled={disabled}
        onFocus={(e) => {
          focused.current = true;
          // Edit the plain number; select it so typing replaces it.
          const raw = formatDraft(value);
          setDraft(raw);
          const el = e.target;
          requestAnimationFrame(() => el.select());
        }}
        onChange={(e) => commitDraft(e.target.value)}
        onBlur={() => {
          focused.current = false;
          const v = Number.isFinite(parsed) ? clamp(parsed) : value;
          if (v !== value) onChange(v);
          setDraft(formatDisplay(v));
        }}
        onKeyDown={onKeyDown}
      />
      {suffix && (
        <span
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs"
          style={{ color: "var(--text-muted)" }}
        >
          {suffix}
        </span>
      )}
    </div>
  );
}

function FieldLabel({ htmlFor, label, help }: { htmlFor: string; label: string; help?: string }) {
  return (
    <label htmlFor={htmlFor} className="flex items-center gap-1 text-xs" style={labelStyle}>
      {label}
      {help && <InfoDot text={help} />}
    </label>
  );
}

/** Small "i" marker with a native tooltip — signals that more explanation is available on hover. */
export function InfoDot({ text }: { text: string }) {
  return (
    <span
      title={text}
      aria-label={text}
      role="img"
      className="inline-flex h-3.5 w-3.5 cursor-help select-none items-center justify-center rounded-full text-[9px] font-semibold"
      style={{ border: "1px solid var(--border-strong)", color: "var(--text-muted)" }}
    >
      i
    </span>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  step = 1,
  min,
  max,
  suffix,
  disabled,
  integer,
  help,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  suffix?: string;
  disabled?: boolean;
  integer?: boolean;
  help?: string;
}) {
  const id = useId();
  return (
    <div className="block">
      <FieldLabel htmlFor={id} label={label} help={help} />
      <div className="mt-1">
        <NumberInput
          id={id}
          value={value}
          onChange={onChange}
          step={step}
          min={min}
          max={max}
          integer={integer}
          disabled={disabled}
          suffix={suffix}
        />
      </div>
    </div>
  );
}

/** Stores/emits a fraction (0.032) while displaying/editing a percentage (3,2). */
export function PercentField({
  label,
  value,
  onChange,
  step = 0.05,
  min,
  max,
  disabled,
  help,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  help?: string;
}) {
  return (
    <NumberField
      label={label}
      // Round away binary floating-point noise (0.0295*100 = 2.9499999999999997).
      value={Math.round(value * 100 * 1e6) / 1e6}
      onChange={(v) => onChange(v / 100)}
      step={step}
      min={min}
      max={max}
      suffix="%"
      disabled={disabled}
      help={help}
    />
  );
}

export function SelectField<T extends string>({
  label,
  value,
  onChange,
  options,
  disabled,
  help,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  disabled?: boolean;
  help?: string;
}) {
  const id = useId();
  return (
    <div className="block">
      <FieldLabel htmlFor={id} label={label} help={help} />
      <select
        id={id}
        className={`${inputClass} mt-1`}
        style={inputStyle}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ToggleField({
  label,
  checked,
  onChange,
  description,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  description?: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2 rounded-md px-1 py-0.5 text-xs transition-colors hover:bg-[var(--surface-raised)]">
      <input
        type="checkbox"
        className="mt-0.5 accent-[var(--accent)]"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        <span style={{ color: "var(--text)" }}>{label}</span>
        {description && (
          <span className="block" style={{ color: "var(--text-muted)" }}>
            {description}
          </span>
        )}
      </span>
    </label>
  );
}

export function TextField({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="block">
      <FieldLabel htmlFor={id} label={label} />
      <input
        id={id}
        type="text"
        className={`${inputClass} mt-1`}
        style={inputStyle}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
