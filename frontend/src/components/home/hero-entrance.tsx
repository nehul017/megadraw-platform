import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

// CSS-driven so the hero animates from the server HTML without waiting for hydration.
export function HeroEntrance({
  children,
  delay = 0,
  className,
  as: Component = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "span";
}) {
  return (
    <Component className={cn("hero-rise", className)} style={{ animationDelay: `${delay}s` }}>
      {children}
    </Component>
  );
}
