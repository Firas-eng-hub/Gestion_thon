import { ChevronRight } from "lucide-react";
import { Button } from "../../components/ui";

/** Bas de chaque fiche : passe à l'étape suivante, dans l'ordre du papier. */
export function NextStep({ label, hint, onClick }: { label: string; hint?: string; onClick: () => void }) {
  return (
    <div className="mt-6 border-t border-line pt-4">
      {hint && <p className="mb-2 text-center text-xs text-fg3">{hint}</p>}
      <Button block variant="secondary" onClick={onClick}>
        {label}
        <ChevronRight size={16} strokeWidth={1.5} aria-hidden />
      </Button>
    </div>
  );
}
