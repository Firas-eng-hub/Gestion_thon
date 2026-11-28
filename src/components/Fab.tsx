import { createPortal } from "react-dom";
import { Plus } from "lucide-react";

/** Bouton rond flottant en bas à droite, au-dessus de la barre d'onglets. Rendu dans <body> pour rester fixé à l'écran. */
export function Fab({ label, onClick }: { label: string; onClick: () => void }) {
  return createPortal(
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="fixed bottom-[calc(80px+env(safe-area-inset-bottom))] right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-[0_4px_12px_rgba(0,35,58,0.3)] transition-colors duration-150 hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
    >
      <Plus size={24} strokeWidth={1.5} aria-hidden />
    </button>,
    document.body,
  );
}
