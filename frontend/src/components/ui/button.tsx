import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

const variants = {
  primary: "action",
  gold: "brass shadow-[inset_0_1px_0_rgb(255_255_255/60%),inset_0_-2px_0_rgb(90_50_0/35%),0_8px_22px_rgb(0_0_0/40%)] hover:brightness-110",
  secondary: "border border-line bg-surface-2 text-paper hover:border-gold/50",
  ghost: "text-paper/85 hover:bg-white/6 hover:text-paper",
  outline: "border border-gold/35 bg-black/20 text-paper hover:border-gold hover:text-gold-bright",
  goldOutline: "border border-gold/55 bg-black/30 text-gold-bright hover:border-gold-bright hover:bg-gold/10",
  danger: "border border-rose/40 bg-[#35141a] text-[#ffc9c4] hover:border-rose hover:bg-[#481a22]",
  emerald: "bg-[linear-gradient(180deg,#6fe3b2,#2ea873)] text-[#03150e] shadow-[inset_0_1px_0_rgb(255_255_255/45%),0_8px_22px_rgb(0_0_0/40%)] hover:brightness-110",
  violet: "bg-[linear-gradient(180deg,#a283ff,#6b41dd)] text-white shadow-[inset_0_1px_0_rgb(255_255_255/30%),0_8px_22px_rgb(0_0_0/40%)] hover:brightness-110",
} as const;

const sizes = {
  xs: "h-8 px-3 text-xs",
  sm: "h-9 px-3.5 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-base",
  xl: "h-13 px-7 text-base",
  "2xl": "h-14 px-8 text-lg font-extrabold",
} as const;

type Variant = keyof typeof variants;
type Size = keyof typeof sizes;

interface SharedProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
}

export function buttonClassName({ variant = "primary", size = "md", className }: SharedProps) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-lg font-bold whitespace-nowrap transition duration-200 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50",
    variants[variant],
    sizes[size],
    className,
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: SharedProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={buttonClassName({ variant, size, className, children })} {...props}>
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  target,
  rel,
}: SharedProps & { href: string; target?: string; rel?: string }) {
  return (
    <Link href={href} target={target} rel={rel} className={buttonClassName({ variant, size, className, children })}>
      {children}
    </Link>
  );
}
