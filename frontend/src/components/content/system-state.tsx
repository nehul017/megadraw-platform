import { ShieldAlert, ServerCrash, KeyRound, CloudOff, Table2, CalendarClock } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

const states = {
  "403":[ShieldAlert,"Access denied","Your current account doesn’t have permission to open this page."],
  "401":[KeyRound,"Sign in to continue","Use your MegaDraw account to access this page."],
  "500":[ServerCrash,"We couldn’t load this page","Something went wrong on our side. Please try again shortly."],
  offline:[CloudOff,"You’re offline","Check your internet connection before reloading tables or trying to join."],
  table:[Table2,"Table unavailable","This table may have been cancelled or is no longer public. Explore the current catalog to find an open seat."],
  draw:[CalendarClock,"Draw unavailable","This reference is unavailable. Check the draw schedule or browse published results."],
} as const;
export function SystemState({code,children}:{code:keyof typeof states;children?:React.ReactNode}) {
  const [Icon,title,description]=states[code];
  return <main className="wrap flex min-h-[60vh] items-center justify-center py-12">
    <div className="max-w-md text-center">
      <div className="mx-auto mb-6 grid size-16 place-items-center rounded-2xl border border-gold/25 bg-gold/10 text-gold"><Icon size={30}/></div>
      <p className="eyebrow">{code === "table" || code === "draw" ? "404" : code}</p>
      <h1 className="section-title mt-3">{title}</h1>
      <p className="mt-4 text-mist">{description}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {children}
        {code==="401" && <ButtonLink href="/login">Sign in</ButtonLink>}
        <ButtonLink href="/" variant="secondary">Back to home</ButtonLink>
        {code==="403" && <ButtonLink href="/contact" variant="outline">Contact support</ButtonLink>}
      </div>
    </div>
  </main>;
}
