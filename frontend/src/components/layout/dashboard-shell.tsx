import { ChevronDown, LogOut, Menu, SquareArrowOutUpRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { NotificationCenter } from "@/components/casino/notification-center";
import { AdminNav, MemberTabs, type SidebarItem } from "@/components/layout/sidebar-nav";

interface ShellProps {
  title: string;
  description?: string;
  badge?: string;
  icon?: LucideIcon;
  items: SidebarItem[];
  action?: ReactNode;
  children: ReactNode;
  variant?: "user" | "admin";
}

const rendered = (items: SidebarItem[]) =>
  items.map(({ icon: Icon, ...item }) => ({ ...item, icon: <Icon aria-hidden className="size-4.5 shrink-0" /> }));

export function DashboardShell({ variant = "user", ...props }: ShellProps) {
  return variant === "admin" ? <PitDesk {...props} /> : <MemberPage {...props} />;
}

/** Member pages live inside the casino shell, so they only add a title and sibling tabs. */
function MemberPage({ title, description, items, action, children }: ShellProps) {
  return (
    <main className="wrap pt-7 lg:pt-9">
      <header>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div className="min-w-0">
            <h1 className="type-page wrap-anywhere">{title}</h1>
            {description && <p className="mt-2 max-w-3xl text-lg leading-relaxed text-mist">{description}</p>}
          </div>
          {action && <div className="flex max-w-full flex-wrap gap-2">{action}</div>}
        </div>
        <MemberTabs items={rendered(items)} />
      </header>
      <div className="pt-6">{children}</div>
    </main>
  );
}

/** Staff get a separate desk: own colours, own rail, denser type. */
function PitDesk({ title, description, items, action, children }: ShellProps) {
  const nav = <AdminNav items={rendered(items)} />;
  return (
    <div data-admin="" className="min-h-dvh lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-gold/20 bg-ink-2 lg:flex">
        <div className="flex h-16 shrink-0 items-center border-b border-gold/20 px-5"><Logo /></div>
        <div className="flex-1 overflow-y-auto px-2.5 py-4">{nav}</div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-gold/20 bg-ink-2">
          <div className="flex h-16 items-center gap-2 px-4 sm:px-6 lg:px-8">
            <Logo className="lg:hidden" />
            <p className="hidden font-marquee text-xl text-gold lg:block">Pit desk</p>
            <div className="ml-auto flex items-center gap-1 sm:gap-3">
              <Link href="/lobby" className="hidden min-h-11 items-center gap-2 px-2 text-[0.9375rem] font-semibold text-mist hover:text-paper sm:flex">
                <SquareArrowOutUpRight className="size-4" aria-hidden /> Casino floor
              </Link>
              <NotificationCenter />
              <Link href="/logout" aria-label="Sign out" className="flex min-h-11 items-center gap-2 px-2 text-[0.9375rem] font-semibold text-mist hover:text-paper">
                <LogOut className="size-4.5" aria-hidden /><span className="hidden sm:inline">Sign out</span>
              </Link>
            </div>
          </div>
          <details className="group border-t border-gold/15 lg:hidden">
            <summary className="flex min-h-12 list-none items-center gap-3 px-4 font-bold sm:px-6 [&::-webkit-details-marker]:hidden">
              <Menu className="size-5 text-gold" aria-hidden /> Desk menu
              <ChevronDown className="ml-auto size-5 text-mist transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="max-h-[70dvh] overflow-y-auto border-t border-gold/15 px-2 py-4 sm:px-4">{nav}</div>
          </details>
        </header>
        <main className="px-4 pt-6 pb-14 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-5 gap-y-3">
            <div className="min-w-0">
              <h1 className="text-[1.75rem] leading-tight font-extrabold wrap-anywhere sm:text-[2rem]">{title}</h1>
              {description && <p className="mt-1 max-w-3xl text-[0.9375rem] leading-relaxed text-mist">{description}</p>}
            </div>
            {action && <div className="flex max-w-full flex-wrap gap-2">{action}</div>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
