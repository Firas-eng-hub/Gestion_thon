import { useAction } from "convex/react";
import { Mail } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { Button, Card, SectionTitle, useRunner, useToast } from "../../components/ui";
import { fmtDate } from "../../lib/format";

const KINDS = [
  { kind: "weekly", label: "Recevoir la semaine passée" },
  { kind: "monthly", label: "Recevoir le mois passé" },
] as const;

/** Rapports de présence par e-mail : envoyés automatiquement, ou tout de suite à l'admin connecté. */
export function ReportsCard() {
  const sendNow = useAction(api.reports.send.sendNow);
  const { run, busy } = useRunner();
  const toast = useToast();

  return (
    <Card>
      <SectionTitle>Rapports de présence par e-mail</SectionTitle>
      <p className="mb-4 text-sm text-fg2">
        Chaque lundi à 6 h, les admins reçoivent le rapport de la semaine précédente, et le 1er du mois celui du mois précédent : graphiques dans
        l'e-mail et fichier Excel joint (synthèse, calendrier en couleurs, totaux par jour). Rien n'est conservé sur le serveur.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {KINDS.map(({ kind, label }) => (
          <Button
            key={kind}
            variant="secondary"
            disabled={busy}
            onClick={async () => {
              const r = await run(() => sendNow({ kind }));
              if (r) toast(`Rapport envoyé : ${fmtDate(r.from)} au ${fmtDate(r.to)}`);
            }}
          >
            <Mail size={16} strokeWidth={1.5} aria-hidden />
            {label}
          </Button>
        ))}
      </div>
      <p className="mt-3 text-xs text-fg3">L'envoi manuel part uniquement vers votre e-mail de connexion (Réglages → E-mail de connexion).</p>
    </Card>
  );
}
