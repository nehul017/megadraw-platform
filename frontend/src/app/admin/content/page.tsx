import { NotebookPen } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { adminSidebarFor } from "@/features/admin/admin-sidebar";
import { requireAdminUser } from "@/features/admin/admin-gate";
import { ContentEditor } from "@/features/admin/content-editor";
import { apiRequest } from "@/services/api";
import type { Entry } from "@/services/content";
import type { ApiSuccess } from "@/types/api";
import { redirect } from "next/navigation";

export const metadata = {title:"Content studio"};
export default async function ContentPage({searchParams}:{searchParams:Promise<{page?:string}>}){
  const user = await requireAdminUser("/admin/content");
  if(!["admin","super_admin"].includes(user.role)) redirect("/403");
  const page=Math.min(10000,Math.max(1,Math.floor(Number((await searchParams).page)||1)));
  const {data} = await apiRequest<ApiSuccess<{entries:Entry[];total:number}>>(`/content/manage?page=${page}`,{session:true});
  return <DashboardShell title="Content studio" badge="Publishing" icon={NotebookPen} variant="admin" items={adminSidebarFor(user.role)}
    description="Manage the home banner, updates, FAQs, information pages and notification templates.">
    <ContentEditor {...data} page={page}/>
  </DashboardShell>;
}
