import { Coins } from "lucide-react";
import Link from "next/link";
import { DigitalChip } from "@/components/casino/digital-chip";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { dashboardSidebarItems } from "@/features/dashboard/dashboard-sidebar";
import { memberData } from "@/features/dashboard/member";
import { formatDateTime } from "@/lib/format";
import { getMyBids } from "@/services/finance";
import { credits } from "@/types/finance";

export const metadata = { title: "My bids" };
export const dynamic = "force-dynamic";

const statusText = {
  reserved: "Held until the draw",
  captured: "Added to the prize pot",
  released: "Returned to your wallet",
} as const;

export default async function BidsPage() {
  const bids = await memberData("/dashboard/bids", getMyBids());
  const reserved = bids.filter((b) => b.status === "reserved").reduce((sum, b) => sum + Number(b.amount), 0);
  return (
    <DashboardShell title="My bids" description="Bids add demo credits to a table’s prize pot. They never change your chance of winning." badge="Bids" icon={Coins} items={dashboardSidebarItems}>
      {!bids.length ? (
        <EmptyState icon={Coins} title="No bids yet" description="Tables with bidding enabled let you add demo credits to the prize pot after you take a seat."
          action={<ButtonLink href="/dashboard/tables" variant="gold">Find a table</ButtonLink>} />
      ) : (
        <>
          <div className="mb-5 grid gap-3 sm:grid-cols-3">
            <div className="casino-panel rounded-xl p-5"><p className="text-mist">Bids placed</p><p className="mt-1.5 type-stat">{bids.length}</p></div>
            <div className="room-felt rounded-xl border border-gold/50 p-5"><p className="text-paper/80">Held right now</p><p className="mt-1.5 type-stat text-gold-bright">{credits(reserved)}</p></div>
            <div className="casino-panel rounded-xl p-5"><p className="text-mist">Tables</p><p className="mt-1.5 type-stat">{new Set(bids.map((b) => b.tableId)).size}</p></div>
          </div>
          <ul className="space-y-3">
            {bids.map((bid) => (
              <li key={bid.id} className="casino-panel flex flex-wrap items-center gap-4 rounded-xl p-4 sm:p-5">
                <DigitalChip size={56} tone={bid.status === "reserved" ? "gold" : bid.status === "captured" ? "emerald" : "violet"} />
                <div className="min-w-0 flex-[1_1_12rem]">
                  <Link href={`/tables/${bid.tableSlug}`} className="type-table-title hover:text-gold-bright">{bid.tableName}</Link>
                  <p className="mt-1 text-[0.9375rem] text-mist">Bid {bid.sequence}, {formatDateTime(bid.createdAt)}, ref {bid.reference}</p>
                </div>
                <div className="flex items-center justify-between gap-3 text-right max-sm:w-full sm:block">
                  <p className="text-2xl sm:mb-1.5 leading-none font-extrabold text-gold-bright">{credits(bid.amount)}</p>
                  <Badge tone={bid.status === "reserved" ? "gold" : bid.status === "captured" ? "emerald" : "slate"}>{statusText[bid.status]}</Badge>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </DashboardShell>
  );
}
