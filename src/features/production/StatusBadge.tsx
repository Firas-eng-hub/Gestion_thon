import { Badge } from "../../components/ui";
import { Stamp } from "../../components/Stamp";

export function StatusBadge({ status }: { status: "draft" | "submitted" | "validated" }) {
  if (status === "validated") return <Stamp title="Validée" small />;
  if (status === "submitted") return <Badge tone="accent">Transmise</Badge>;
  return <Badge tone="warn">Brouillon</Badge>;
}
