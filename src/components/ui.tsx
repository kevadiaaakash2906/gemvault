import { Children, isValidElement, type ButtonHTMLAttributes, type ComponentProps, type ReactNode } from "react";
import clsx from "clsx";
import { ChevronDown } from "lucide-react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button as AxButton } from "@astryxdesign/core/Button";
import { VStack } from "@astryxdesign/core/Stack";

/** The plain text inside a button's children, for its accessible label. */
function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : isValidElement<{ children?: ReactNode }>(c) ? textOf(c.props.children) : ""))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

const VARIANT = { primary: "primary", ghost: "secondary", danger: "destructive" } as const;

/**
 * The app's button: Astryx's Button with the props the pages already use. `ghost` is Astryx's secondary button and
 * `danger` its destructive one; `loading` shows its spinner. Children are shown as they are (icons included).
 */
export function Button({
  variant = "primary",
  loading,
  className,
  children,
  disabled,
  type = "button",
  onClick,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger"; loading?: boolean }) {
  const label = props["aria-label"] ?? (textOf(children) || "Button");
  const fullWidth = className?.split(/\s+/).includes("w-full");
  // A leading icon (an element before the text) goes into Astryx's icon slot, so it sits beside the label.
  const parts = Children.toArray(children);
  const lead = parts.length > 1 && isValidElement(parts[0]) && textOf(parts[0]) === "" ? parts[0] : undefined;
  const rest = lead ? parts.slice(1) : children;
  return (
    <AxButton
      {...(props as Record<string, unknown>)}
      label={label}
      variant={VARIANT[variant]}
      type={type as "button" | "submit" | "reset"}
      onClick={onClick}
      isDisabled={disabled}
      isLoading={loading}
      width={fullWidth ? "100%" : undefined}
      className={className}
      icon={lead}
    >
      {rest}
    </AxButton>
  );
}

/** Native fields (they submit plain form data and work with react-hook-form), drawn with the Astryx theme's control tokens. */
const control =
  "block w-full min-w-0 appearance-none rounded-ax-element border border-ax-border-control bg-ax-surface px-3 text-base text-ax-text placeholder:text-ax-text-secondary/70 " +
  "focus-visible:border-ax-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ax-accent " +
  "aria-[invalid=true]:border-ax-error disabled:cursor-not-allowed disabled:opacity-60";
/** Read-only look for text fields only: browsers count every <select> as read-only, so dropdowns never get it. */
const readOnly = "read-only:bg-ax-muted read-only:text-ax-text-secondary";

function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return <label htmlFor={htmlFor} className="block text-sm font-medium text-ax-text">{children}</label>;
}

function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return <p id={id} role="alert" className="text-sm text-ax-error">{children}</p>;
}

export function Field({
  label,
  error,
  hint,
  id,
  ...props
}: ComponentProps<"input"> & { label: string; error?: string; hint?: string; id: string }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...props}
        className={clsx(control, readOnly, "h-11 md:h-10")}
      />
      {hint && !error && <p id={`${id}-hint`} className="text-sm text-ax-text-secondary">{hint}</p>}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

/** A short message on a page: Astryx's Banner, red for a problem, green for a done action. */
export function Notice({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  // The Banner sets no live role itself, so the wrapper has the message read out as it appears.
  return <VStack role={tone === "error" ? "alert" : "status"}><Banner status={tone} title={children} collapsible={false} /></VStack>;
}

export function SelectField({
  label,
  error,
  id,
  children,
  ...props
}: ComponentProps<"select"> & { label: string; error?: string; id: string }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {/* The browser's own arrow goes with its own height, so both are replaced: every box is then the same size. */}
      <span className="relative block">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          {...props}
          className={clsx(control, "h-11 pr-9 md:h-10")}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ax-text-secondary" aria-hidden />
      </span>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

export function TextAreaField({
  label,
  error,
  id,
  ...props
}: ComponentProps<"textarea"> & { label: string; error?: string; id: string }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <textarea
        id={id}
        rows={3}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
        className={clsx(control, readOnly, "py-2")}
      />
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}
