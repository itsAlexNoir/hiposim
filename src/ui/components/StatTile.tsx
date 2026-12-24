import { InfoDot } from "./Field";

export type Status = "neutral" | "good" | "warning" | "critical";

const STATUS_COLOR: Record<Status, string> = {
  neutral: "var(--text)",
  good: "var(--good)",
  warning: "var(--warning)",
  critical: "var(--critical)",
};

export function StatTile({
  label,
  value,
  sublabel,
  status = "neutral",
  title,
  emphasis = false,
}: {
  label: string;
  value: string;
  sublabel?: string;
  status?: Status;
  /** Explanation shown on hover via an (i) marker — what the figure means or how it's derived. */
  title?: string;
  /** Visually lead the row (accent edge) — use for the one number the view is about. */
  emphasis?: boolean;
}) {
  return (
    <div
      className="relative overflow-hidden rounded-lg border px-4 py-3"
      style={{ background: "var(--surface)", borderColor: emphasis ? "var(--accent-dim)" : "var(--border)" }}
    >
      {(emphasis || status !== "neutral") && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-0.5"
          style={{ background: emphasis && status === "neutral" ? "var(--accent)" : STATUS_COLOR[status] }}
        />
      )}
      <div className="flex items-center gap-1 text-xs" style={{ color: "var(--text-muted)" }}>
        {label}
        {title && <InfoDot text={title} />}
      </div>
      <div className="tabular-nums mt-1 truncate text-2xl font-semibold" style={{ color: STATUS_COLOR[status] }} title={value}>
        {value}
      </div>
      {sublabel && (
        <div className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
          {sublabel}
        </div>
      )}
    </div>
  );
}
