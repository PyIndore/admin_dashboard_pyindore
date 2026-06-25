import { forwardRef } from "react";

/* ---------- Button ---------- */
type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";
const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer";
const btnVariants: Record<Variant, string> = {
  primary: "bg-python-blue text-white hover:bg-python-blue-bright btn-glow",
  secondary: "liquid-glass text-dark-text hover:border-dark-border-strong",
  ghost: "text-dark-muted hover:text-dark-text hover:bg-white/5",
  danger: "bg-red-500/90 text-white hover:bg-red-500",
};
const btnSizes: Record<Size, string> = { sm: "px-3 py-1.5 text-xs", md: "px-5 py-2.5 text-sm" };

export const Button = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }
>(function Button({ variant = "primary", size = "md", className = "", ...props }, ref) {
  return <button ref={ref} className={`${btnBase} ${btnVariants[variant]} ${btnSizes[size]} ${className}`} {...props} />;
});

/* ---------- Inputs ---------- */
const inputBase =
  "w-full bg-dark-bg/60 border border-dark-border rounded-xl px-3.5 py-2.5 text-sm text-dark-text placeholder-dark-tertiary focus:border-python-blue/60 focus:outline-none transition-all";

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className = "", ...props }, ref) {
    return <input ref={ref} className={`${inputBase} ${className}`} {...props} />;
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className = "", ...props }, ref) {
    return <textarea ref={ref} className={`${inputBase} resize-y min-h-24 font-mono text-xs leading-relaxed ${className}`} {...props} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className = "", children, ...props }, ref) {
    return (
      <select ref={ref} className={`${inputBase} appearance-none ${className}`} {...props}>
        {children}
      </select>
    );
  },
);

export function Field({
  label,
  error,
  hint,
  description,
  required,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  description?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[11px] font-semibold text-dark-muted uppercase tracking-wide">
        {label} {required && <span className="text-python-yellow">*</span>}
      </label>
      {description && <p className="text-xs text-dark-tertiary -mt-0.5 leading-snug normal-case">{description}</p>}
      {children}
      {hint && !error && <p className="text-[11px] text-dark-tertiary font-mono">{hint}</p>}
      {error && <p className="text-[11px] text-red-400">{error}</p>}
    </div>
  );
}

/* ---------- Misc ---------- */
export function StatusBadge({ status }: { status: string }) {
  const pub = status === "published";
  return (
    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${pub ? "bg-green-500/15 text-green-400" : "bg-amber-500/15 text-amber-400"}`}>
      {status}
    </span>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="liquid-glass rounded-2xl py-16 px-8 text-center">
      <h3 className="text-dark-text font-semibold mb-1">{title}</h3>
      {hint && <p className="text-dark-muted text-sm max-w-sm mx-auto">{hint}</p>}
    </div>
  );
}

export function Spinner() {
  return <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />;
}
