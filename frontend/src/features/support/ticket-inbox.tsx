import Link from "next/link";
import { ArrowLeft, ChevronRight, Inbox, Plus, SlidersHorizontal } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { SelectInput, TextInput } from "@/components/ui/field";
import { FormStatus } from "@/features/auth/form-status";
import { getTicket, listTickets, statuses, supportError, topics } from "@/services/support";
import { TicketForm } from "./ticket-form";
import { TicketBadge, TicketTime } from "./ticket-meta";
import { TicketThread } from "./ticket-thread";

export type InboxParams = Record<string, string | string[] | undefined>;

export async function TicketInbox({ staff = false, params }: { staff?: boolean; params: InboxParams }) {
  const path = staff ? "/admin/support" : "/dashboard/support";
  const query = new URLSearchParams();
  for (const key of ["status", "reference", "page"]) {
    const value = params[key];
    if (typeof value === "string" && value.trim()) query.set(key, value.trim());
  }
  function href(key?: string, value?: string) {
    const next = new URLSearchParams(query);
    if (key && value) next.set(key, value);
    return next.size ? `${path}?${next}` : path;
  }
  const back = (
    <ButtonLink href={href()} variant="outline" size="sm" className="mb-4">
      <ArrowLeft className="size-4" aria-hidden />Back to tickets
    </ButtonLink>
  );
  const panel = "rounded-xl border border-line bg-surface p-4 sm:p-6";

  if (!staff && params.new === "1") {
    return (
      <>
        {back}
        <section className={panel}>
          <h2 className="font-display mb-5 text-xl font-semibold">New support ticket</h2>
          <TicketForm />
        </section>
      </>
    );
  }

  if (params.ticket) {
    const reference = params.ticket;
    const result = typeof reference === "string" && /^MD-[0-9a-f]{12}$/i.test(reference)
      ? await getTicket(staff, reference).catch((error) => ({ error: supportError(error) }))
      : { error: "Invalid ticket reference." };
    return (
      <>
        {back}
        {"error" in result ? <FormStatus tone="error" message={result.error} /> : (
          <section className={panel}>
            <TicketThread key={result.ticket.reference + result.ticket.updatedAt} initial={result.ticket} staff={staff} />
          </section>
        )}
      </>
    );
  }

  const result = await listTickets(staff, query).catch((error) => ({ error: supportError(error) }));
  const filtered = query.has("reference") || query.has("status");
  const page = "pagination" in result ? result.pagination : null;

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <h2 className="font-display text-xl font-semibold">
          {staff ? "Ticket queue" : "My tickets"}
          {page && <span className="ml-2 text-base font-normal text-mist">{page.total}</span>}
        </h2>
        {!staff && (
          <ButtonLink href={href("new", "1")} size="sm"><Plus className="size-4" aria-hidden />New ticket</ButtonLink>
        )}
      </div>
      <form action={path} method="get" className="flex flex-wrap items-center gap-2 border-b border-line px-4 pb-5 sm:px-5">
        <div className="min-w-0 grow basis-48">
          <TextInput aria-label="Ticket reference" name="reference" defaultValue={query.get("reference") ?? ""}
            placeholder="Reference (MD-…)" pattern="[Mm][Dd]-[a-fA-F0-9]{12}" maxLength={15} title="MD- followed by 12 letters or digits" />
        </div>
        <div className="min-w-0 grow basis-36 sm:grow-0">
          <SelectInput aria-label="Filter by status" name="status" defaultValue={query.get("status") ?? ""}>
            <option value="">All statuses</option>
            {Object.entries(statuses).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
          </SelectInput>
        </div>
        <Button type="submit" variant="secondary"><SlidersHorizontal className="size-4" aria-hidden />Filter</Button>
        {query.size > 0 && <ButtonLink href={path} variant="ghost" size="sm">Reset</ButtonLink>}
      </form>
      {"error" in result ? (
        <FormStatus tone="error" className="m-4" message={result.error} />
      ) : result.items.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <Inbox className="mx-auto mb-4 size-8 text-mist" aria-hidden />
          <h3 className="font-semibold">{filtered || page?.page !== 1 ? "No matching tickets" : "No tickets yet"}</h3>
          <p className="mt-1 text-sm text-mist">
            {filtered || page?.page !== 1 ? "Reset the filters to see all tickets."
              : staff ? "New requests will appear here." : "Create a ticket to start a private conversation with support."}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {result.items.map((item) => (
            <li key={item.reference}>
              <Link prefetch={false} href={href("ticket", item.reference)}
                className="group flex flex-wrap items-center gap-3 p-4 transition hover:bg-surface-2 focus-visible:-outline-offset-2 sm:p-5">
                <div className="min-w-0 grow basis-56">
                  <p className="mb-1 text-xs text-mist">{item.reference} · {topics[item.topic]}{staff && ` · ${item.source}`}</p>
                  <h3 className="mb-1 font-semibold text-paper group-hover:text-accent [overflow-wrap:anywhere]">{item.subject}</h3>
                  <TicketTime date={item.updatedAt} />
                </div>
                <TicketBadge status={item.status} />
                <ChevronRight className="ml-auto size-4 text-mist" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {page && page.totalPages > 1 && page.page <= page.totalPages && (
        <nav className="flex flex-wrap items-center justify-between gap-2 border-t border-line p-4 text-sm text-mist" aria-label="Tickets">
          <span>Page {page.page} of {page.totalPages}</span>
          <div className="flex gap-2">
            {page.page > 1 && <ButtonLink variant="outline" size="sm" href={href("page", String(page.page - 1))}>Previous</ButtonLink>}
            {page.page < page.totalPages && <ButtonLink variant="outline" size="sm" href={href("page", String(page.page + 1))}>Next</ButtonLink>}
          </div>
        </nav>
      )}
    </section>
  );
}
