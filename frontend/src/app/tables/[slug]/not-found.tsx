import { SystemState } from "@/components/content/system-state";
import { ButtonLink } from "@/components/ui/button";

export default function MissingTable() {
  return <SystemState code="table"><ButtonLink href="/tables">Explore tables</ButtonLink></SystemState>;
}
