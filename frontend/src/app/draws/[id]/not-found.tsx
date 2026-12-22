import { SystemState } from "@/components/content/system-state";
import { ButtonLink } from "@/components/ui/button";

export default function MissingDraw() {
  return <SystemState code="draw"><ButtonLink href="/draws">View draws</ButtonLink></SystemState>;
}
