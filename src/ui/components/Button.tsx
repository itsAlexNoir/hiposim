import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { openExternal } from "@/platform/native";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const VARIANT_STYLE: Record<Variant, React.CSSProperties> = {
  primary: { background: "var(--accent)", borderColor: "var(--accent)", color: "#fff" },
  secondary: { background: "var(--surface-raised)", borderColor: "var(--border-strong)", color: "var(--text)" },
  ghost: { background: "transparent", borderColor: "transparent", color: "var(--text-secondary)" },
  danger: { background: "transparent", borderColor: "var(--critical)", color: "var(--critical)" },
};

export function Button({
  variant = "secondary",
  className = "",
  style,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-[filter,background-color] hover:brightness-125 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      style={{ ...VARIANT_STYLE[variant], ...style }}
      {...rest}
    >
      {children}
    </button>
  );
}

/**
 * Destructive action without a modal: the first click arms it ("¿Seguro?"),
 * a second click within a few seconds confirms, otherwise it disarms.
 */
export function ConfirmButton({
  onConfirm,
  children,
  confirmLabel = "¿Seguro? Pulsa otra vez",
  variant = "ghost",
  className,
  title,
}: {
  onConfirm: () => void;
  children: ReactNode;
  confirmLabel?: string;
  variant?: Variant;
  className?: string;
  title?: string;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3500);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <Button
      variant={armed ? "danger" : variant}
      className={className}
      title={title}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
        }
      }}
      onBlur={() => setArmed(false)}
    >
      {armed ? confirmLabel : children}
    </Button>
  );
}

/** Opens in the system browser — a plain target=_blank link does nothing inside the desktop webview. */
export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="underline decoration-dotted underline-offset-2 hover:decoration-solid"
      style={{ color: "var(--accent)" }}
      onClick={(e) => {
        e.preventDefault();
        void openExternal(href);
      }}
    >
      {children}
      <span aria-hidden> ↗</span>
    </a>
  );
}

type Tone = "info" | "error" | "success";
const TONE_COLOR: Record<Tone, string> = { info: "var(--accent)", error: "var(--critical)", success: "var(--good)" };

export function Notice({ tone = "info", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className="flex items-start gap-2 rounded-md border px-3 py-2 text-sm"
      style={{ borderColor: TONE_COLOR[tone], background: "var(--surface)", color: "var(--text-secondary)" }}
    >
      <span aria-hidden className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: TONE_COLOR[tone] }} />
      <div>{children}</div>
    </div>
  );
}

/** A friendly placeholder for "nothing to show yet", with an optional call to action. */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center"
      style={{ borderColor: "var(--border-strong)" }}
    >
      <img src="/hiposim-mark.svg" alt="" width={40} height={40} className="opacity-80" />
      <p className="text-sm font-medium" style={{ color: "var(--text)" }}>
        {title}
      </p>
      {children && (
        <p className="max-w-md text-xs" style={{ color: "var(--text-muted)" }}>
          {children}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
