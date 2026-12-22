import { SystemState } from "@/components/content/system-state";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return <SystemState code="missing"><ButtonLink href="/tables" variant="gold">See the tables</ButtonLink></SystemState>;
}
