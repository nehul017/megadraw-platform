import { cn } from "@/lib/cn";
import { cloneElement, isValidElement, type AriaAttributes } from "react";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  const details = `${htmlFor}-description`;
  const control =
    (error || hint) && isValidElement<AriaAttributes>(children)
      ? cloneElement(children, {
          "aria-describedby": [children.props["aria-describedby"], details]
            .filter(Boolean)
            .join(" "),
          "aria-invalid": error ? true : children.props["aria-invalid"],
        })
      : children;
  return (
    <div>
      <label className="text-[0.9375rem] font-semibold text-paper" htmlFor={htmlFor}>
        {label}
      </label>
      <div className="mt-2">{control}</div>
      {error ? (
        <p id={details} role="alert" className="mt-1.5 text-sm text-[#ffb3ab]">
          {error}
        </p>
      ) : hint ? (
        <p id={details} className="mt-1.5 text-[0.8125rem] text-mist">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const controlStyle =
  "w-full rounded-lg border border-line! bg-black/35 px-4 text-base text-paper outline-none transition placeholder:text-muted hover:border-gold/45! focus:border-gold! focus:ring-2 focus:ring-gold/25 disabled:cursor-not-allowed disabled:opacity-60 sm:text-[0.9375rem]";

export function TextInput({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(controlStyle, "h-12", className)}
      {...props}
    />
  );
}

export function TextArea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(controlStyle, "min-h-[96px] py-3", className)}
      {...props}
    />
  );
}

export function SelectInput({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        controlStyle,
        "h-12 appearance-none pr-9",
        "bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 20 20%22 fill=%22%23d4a955%22><path d=%22M5 7l5 5 5-5z%22/></svg>')] bg-[position:right_0.75rem_center] bg-no-repeat",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
