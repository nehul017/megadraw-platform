import { ChevronDown, LogOut, PanelLeft, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { SidebarNav, type SidebarItem } from "@/components/layout/sidebar-nav";
import { NotificationCenter } from "@/components/casino/notification-center";
import { cn } from "@/lib/cn";

export function DashboardShell({
  title,
  description,
  badge,
  icon: Icon,
  items,
  action,
  children,
  variant = "user",
}: {
  title: string;
  description?: string;
  badge?: string;
  icon?: LucideIcon;
  items: SidebarItem[];
  action?: ReactNode;
  children: ReactNode;
  variant?: "user" | "admin";
}) {
  const admin = variant === "admin";
  const accent = admin ? "text-violet-300" : "text-accent";
  const label = admin ? "Admin console" : "Member dashboard";
  const adminPad = "px-4 sm:px-7 lg:px-8 xl:px-9";
  const navigation = (
    <SidebarNav
      admin={admin}
      items={items.map(({ icon: NavIcon, ...item }) => ({
        ...item,
        icon: <NavIcon aria-hidden className="size-[17px] shrink-0" />,
      }))}
    />
  );

  return (
    <div className="min-h-screen" data-admin={admin ? "" : undefined}>
    {!admin && <div aria-hidden className="marquee-lights opacity-80" />}
    <header className={cn("border-b", admin ? "sticky top-0 z-30 border-line bg-[#080B12]/95 backdrop-blur" : "border-gold/20 bg-[linear-gradient(180deg,#0f261d,#08140f)]")}>
      <div className={cn(admin ? adminPad : "wrap", "flex min-h-16 items-center gap-2 sm:gap-5")}>
        <Logo className="mr-auto max-sm:scale-90 max-sm:origin-left" />
        <Link href={admin ? "/dashboard" : "/tables"} className="hidden text-sm font-medium text-mist hover:text-paper sm:block">
          {admin ? "Member dashboard" : "Browse tables"}
        </Link>
        <NotificationCenter />
        <Link href="/logout" className="flex min-h-11 items-center gap-2 px-2 text-sm text-mist hover:text-paper" aria-label="Sign out">
          <LogOut className="size-[18px]" /><span className="hidden sm:inline">Sign out</span>
        </Link>
      </div>
    </header>
    <main className={cn(
      "grid items-start gap-5",
      admin
        ? `${adminPad} pt-5 pb-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6 lg:pt-6`
        : "wrap pt-5 pb-16 lg:grid-cols-[216px_minmax(0,1fr)] lg:gap-7 lg:pt-9",
    )}>
      <aside className={cn(
        "hidden self-start overflow-auto p-2 lg:sticky lg:block",
        admin
          ? "max-h-[calc(100dvh-5.5rem)] rounded-2xl border border-line bg-[#111A2A] lg:top-20"
          : "max-h-[calc(100dvh-7rem)] rounded-xl border border-line bg-ink-2 lg:top-24",
      )}>
        <p className={cn("px-3 text-[11px] font-bold tracking-[.13em] uppercase", accent, admin ? "pt-2 pb-2" : "pt-3 pb-4")}>
          {label}
        </p>
        {navigation}
      </aside>
      <div className="min-w-0">
        <details className="group mb-5 rounded-xl border border-line bg-ink-2 p-2 lg:hidden">
          <summary className="flex min-h-10 list-none items-center gap-3 px-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            <PanelLeft className={cn("size-4", accent)} />
            {label}
            <ChevronDown className="ml-auto size-4 text-mist transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-2 border-t pt-2">
            {navigation}
            {admin && <Link href="/dashboard" className="mt-2 block border-t p-3 text-sm text-violet-300 sm:hidden">Member dashboard</Link>}
          </div>
        </details>
        <header className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-3", admin ? "mb-5" : "mb-6")}>
          <div className="min-w-0 flex-1 basis-56">
            <p className={cn("flex items-center gap-2 text-xs font-semibold tracking-[.12em] uppercase", accent, admin ? "mb-1.5" : "mb-2")}>
              {Icon && <Icon className="size-4" aria-hidden />}
              {badge || label}
            </p>
            <h1 className={cn(
              "font-display leading-tight font-semibold [overflow-wrap:anywhere]",
              admin ? "text-2xl sm:text-[1.75rem]" : "text-3xl sm:text-4xl",
            )}>
              {title}
            </h1>
          </div>
          {action && <div className="flex max-w-full flex-wrap gap-2">{action}</div>}
          {description && (
            <p className={cn("w-full text-sm leading-relaxed text-mist", !admin && "sm:text-base")}>
              {description}
            </p>
          )}
        </header>
        {children}
      </div>
    </main>
    </div>
  );
}
