import { ShieldAlert, ServerCrash, KeyRound, Spade, CloudOff, Table2, CalendarClock } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

const states = {
  "403":[ShieldAlert,"Access denied","Your current account doesn’t have permission to open this page."],
  "401":[KeyRound,"Sign in to continue","Use your MegaDraw account to access this page."],
  "500":[ServerCrash,"We couldn’t load this page","Something went wrong on our side. Please try again shortly."],
  missing:[Spade,"Nobody at this table","This page has moved or doesn’t exist."],
  offline:[CloudOff,"You’re offline","Check your internet connection before reloading tables or trying to join."],
  table:[Table2,"Table unavailable","This table may have been cancelled or is no longer public. Have a look at the other tables to find an open seat."],
  draw:[CalendarClock,"Draw unavailable","We can’t find this draw. Check the draw room for the schedule and past results."],
} as const;
export function SystemState({code,children}:{code:keyof typeof states;children?:React.ReactNode}) {
  const [Icon,title,description]=states[code];
  return (
    <main className="wrap grid min-h-[70vh] place-items-center py-10">
      <div className="room-felt relative w-full max-w-2xl overflow-hidden rounded-xl border border-gold/45 px-6 py-14 text-center">
        <div aria-hidden className="sunburst absolute inset-0" />
        <div className="relative">
          <Icon className="mx-auto size-12 text-gold-bright" strokeWidth={1.5} aria-hidden />
          <h1 className="mt-5 type-page">{title}</h1>
          <p className="mx-auto mt-3 max-w-md text-lg leading-relaxed text-paper/85">{description}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {children}
            {code === "401" && <ButtonLink href="/login" variant="gold">Sign in</ButtonLink>}
            <ButtonLink href="/" variant="outline">Back to the lobby</ButtonLink>
            {code === "403" && <ButtonLink href="/contact" variant="outline">Message us</ButtonLink>}
          </div>
        </div>
      </div>
    </main>
  );
}
