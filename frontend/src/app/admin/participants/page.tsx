import { UsersRound } from "lucide-react";
import { AdminTableHub } from "@/features/admin/table-hub";

export const metadata = { title: "Admin · Participants" };
export const dynamic = "force-dynamic";

export default function AdminParticipantsPage() {
  return <AdminTableHub path="/admin/participants" title="Participants" description="Pick a table to review its seated players and suspended seats." icon={UsersRound} target="participants" linkLabel="Participants" />;
}
