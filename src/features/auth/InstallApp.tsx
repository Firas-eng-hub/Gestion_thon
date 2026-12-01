import { useEffect, useState } from "react";
import { Check, Download, EllipsisVertical, Share, SquarePlus } from "lucide-react";
import { Button, Sheet } from "../../components/ui";
import { useInstallApp, type Platform } from "../../lib/pwaInstall";
import { InstallPhone, type PhonePhase } from "./InstallPhone";

/**
 * Ligne « Installer l'application » de l'écran de connexion (téléphones seulement).
 * Chrome / Edge : ouvre la fenêtre d'installation du navigateur. iPhone et autres : mode d'emploi en 3 étapes.
 * Cachée quand l'application est déjà ouverte depuis l'écran d'accueil.
 */
export function InstallApp() {
  const { canPrompt, installed, platform, prompt } = useInstallApp();
  const [phase, setPhase] = useState<PhonePhase>("hidden");
  const [done, setDone] = useState(false);
  // Rejoue la descente de l'icône (survol, toucher, clic sur « Installer »).
  const replay = () => setPhase((p) => (p === "installed" ? p : "landing"));
  const [help, setHelp] = useState(false);

  // L'icône se pose une première fois après l'apparition de la carte.
  useEffect(() => {
    const t = setTimeout(replay, 700);
    return () => clearTimeout(t);
  }, []);

  // Sur ordinateur (surtout l'admin), pas de ligne d'installation.
  if ((installed && !done) || platform === "desktop") return null;

  async function install() {
    replay();
    if (!canPrompt) return setHelp(true);
    if (await prompt()) {
      setDone(true);
      setPhase("installed");
    }
  }

  return (
    <>
      <div
        className="mt-4 flex animate-rise items-center gap-3 rounded-[14px] border border-line bg-card/80 py-2 pl-2 pr-3 [animation-delay:250ms]"
        onPointerEnter={(e) => e.pointerType === "mouse" && replay()}
      >
        <button type="button" onClick={replay} aria-label="Animer l'icône" className="rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-gold/60">
          <InstallPhone phase={phase} className="h-14 w-10" onLanded={() => setPhase((p) => (p === "landing" ? "landed" : p))} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-fg">{done ? "Application installée" : "Installer l'application"}</p>
          <p className="truncate text-xs text-fg3">{done ? "Ouvrez-la depuis l'écran d'accueil." : "Sur l'écran d'accueil, en plein écran."}</p>
        </div>
        {done ? (
          <Check size={18} strokeWidth={1.5} aria-label="C'est fait" className="shrink-0 text-ok" />
        ) : (
          <Button variant="secondary" size="sm" onClick={() => void install()} className="shrink-0">
            <Download size={16} strokeWidth={1.5} aria-hidden />
            Installer
          </Button>
        )}
      </div>
      <Sheet open={help} title="Installer l'application" onClose={() => setHelp(false)}>
        <InstallSteps platform={platform} />
      </Sheet>
    </>
  );
}

function InstallSteps({ platform }: { platform: Platform }) {
  const icon = (I: typeof Share) => <I size={16} strokeWidth={1.5} aria-hidden className="inline align-[-3px] text-accent" />;
  const steps =
    platform === "ios"
      ? [
          <>Ouvrez cette page dans <span className="font-medium text-fg">Safari</span>.</>,
          <>Touchez le bouton Partager {icon(Share)} en bas de l'écran.</>,
          <>Choisissez « Sur l'écran d'accueil » {icon(SquarePlus)}, puis « Ajouter ».</>,
        ]
      : [
          <>Ouvrez cette page dans <span className="font-medium text-fg">Chrome</span> (ou Edge, Samsung Internet).</>,
          <>{platform === "desktop" ? "Cliquez sur" : "Touchez"} le menu {icon(EllipsisVertical)} {platform === "desktop" ? "en haut à droite (ou l'icône d'installation dans la barre d'adresse)" : "en haut à droite"}.</>,
          <>Choisissez « Installer l'application » ou « Ajouter à l'écran d'accueil ».</>,
        ];
  return (
    <div className="space-y-4">
      <ol className="space-y-3">
        {steps.map((s, i) => (
          <li key={i} className="flex animate-rise gap-3 text-sm leading-6 text-fg2" style={{ animationDelay: `${i * 90}ms` }}>
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent font-mono text-xs text-white">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-fg3">L'icône BK Food apparaît sur l'écran d'accueil : l'application s'ouvre en plein écran, toujours à jour.</p>
    </div>
  );
}
