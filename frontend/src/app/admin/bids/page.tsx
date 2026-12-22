import { Coins } from "lucide-react";
import { AdminTableHub } from "@/features/admin/table-hub";

export const metadata = { title: "Admin · Bids" };
export const dynamic = "force-dynamic";

export default function AdminBidsPage() {
  return <AdminTableHub path="/admin/bids" title="Bids" description="Pick a table to review its demo-credit bids. Bids add to the pool and never change odds." icon={Coins} target="bids" linkLabel="Bids" />;
}
