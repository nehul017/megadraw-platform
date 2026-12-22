"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

/** Moves between one table's settings, players and bids. */
export function TableTabs({ id, participants, bids }: { id: string; participants?: number | true; bids?: boolean }) {
  const path = usePathname();
  const root = `/admin/tables/${id}`;
  const tabs = [
    { href: root, label: "Table" },
    ...(participants !== undefined ? [{ href: `${root}/participants`, label: participants === true ? "Participants" : `Participants (${participants})` }] : []),
    ...(bids ? [{ href: `${root}/bids`, label: "Bids" }] : []),
  ];
  return (
    <nav aria-label="Table sections" className="no-scrollbar mb-5 flex gap-1 overflow-x-auto border-b border-gold/20">
      {tabs.map((tab) => (
        <Link key={tab.href} href={tab.href} aria-current={path === tab.href ? "page" : undefined}
          className={cn("flex min-h-11 shrink-0 items-center border-b-[3px] px-4 font-bold", path === tab.href ? "border-gold text-gold-bright" : "border-transparent text-mist hover:text-paper")}>
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
