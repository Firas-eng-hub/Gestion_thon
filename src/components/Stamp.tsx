import { cx } from "./ui";

/**
 * Le tampon : signature de l'app, repris du tampon bleu des fiches papier.
 * Utilisé uniquement pour les visas et les journées validées.
 */
export function Stamp({ title, name, when, small }: { title: string; name?: string | null; when?: string; small?: boolean }) {
  return (
    <span
      className={cx(
        "inline-flex -rotate-2 flex-col rounded-md border-2 border-accent/80 font-mono text-accent",
        small ? "px-1.5 py-0 text-xs leading-5" : "px-3 py-1.5 text-sm leading-5",
      )}
    >
      <span className="font-medium">{title}</span>
      {name && <span>{name}</span>}
      {when && <span className="text-accent/80">{when}</span>}
    </span>
  );
}
