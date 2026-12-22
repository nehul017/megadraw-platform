import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

const variants = {
  primary:
    "bg-accent text-[#041812] hover:bg-accent-soft shadow-[0_4px_22px_rgba(24,214,154,0.14),inset_0_1px_0_rgba(255,255,255,0.32)]",
  secondary:
    "bg-surface-2 text-paper border border-white/10 hover:border-accent/40 hover:bg-[#1c2a40]",
  ghost: "text-paper/80 hover:text-paper hover:bg-white/5",
  outline:
    "bg-transparent text-paper border border-white/15 hover:border-accent/50 hover:text-accent",
  goldOutline:
    "bg-black/20 text-paper border-2 border-gold/45 hover:border-gold hover:text-gold-bright hover:bg-gold/10",
  danger:
    "bg-[#2a1418] text-[#ffb4b4] border border-[#ff8a8a]/25 hover:bg-[#3a1a20] hover:border-[#ff8a8a]/40",
  gold:
    "bg-[linear-gradient(180deg,#ffe9a8_0%,#f2c75a_45%,#c99532_100%)] text-[#2a1703] hover:brightness-110 shadow-[0_8px_24px_rgba(245,199,106,0.28),inset_0_1px_0_rgba(255,255,255,0.6),inset_0_-2px_0_rgba(120,70,10,0.35)]",
  emerald:
    "bg-[linear-gradient(180deg,#3cf0b4_0%,#14c487_50%,#0a8a5d_100%)] text-[#03150e] hover:brightness-110 shadow-[0_8px_24px_rgba(24,214,154,0.28),inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-2px_0_rgba(0,60,40,0.35)]",
  violet:
    "bg-gradient-to-br from-accent-2 to-[#6a3fe0] text-white hover:brightness-110 shadow-[0_8px_24px_rgba(139,92,246,0.25)]",
} as const;

const sizes = {
  xs: "h-8 px-3 text-xs",
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-7 text-base",
  xl: "h-13 px-7 text-base",
  "2xl": "h-14 px-8 text-lg sm:h-16 sm:px-10 sm:text-xl font-display font-semibold tracking-wide uppercase rounded-2xl",
} as const;

type Variant = keyof typeof variants;
type Size = keyof typeof sizes;

interface SharedProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
}

export function buttonClassName({
  variant = "primary",
  size = "md",
  className,
}: SharedProps) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold tracking-tight transition-all duration-200 ease-out active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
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
    <Link
      href={href}
      target={target}
      rel={rel}
      className={buttonClassName({ variant, size, className, children })}
    >
      {children}
    </Link>
  );
}
