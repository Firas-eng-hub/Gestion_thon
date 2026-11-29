import { env } from "../_generated/server";

export type Attachment = { filename: string; content: string /* base64 */ };

/**
 * Envoi direct par l'API Resend : le composant @convex-dev/resend ne gère pas les pièces jointes.
 * Clé et expéditeur : variables du déploiement Convex (RESEND_API_KEY, AUTH_EMAIL_FROM).
 */
export async function sendWithResend(msg: { to: string[]; subject: string; html: string; attachments: Attachment[] }) {
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY n'est pas configurée sur le déploiement Convex.");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      // Sans domaine vérifié chez Resend, seul onboarding@resend.dev est accepté, vers l'adresse du compte Resend.
      from: env.AUTH_EMAIL_FROM ?? "Gestion de stock <onboarding@resend.dev>",
      to: msg.to,
      subject: msg.subject,
      html: msg.html,
      attachments: msg.attachments,
    }),
  });
  if (!res.ok) throw new Error(`Resend a refusé l'envoi (${res.status}) : ${(await res.text()).slice(0, 300)}`);
  return ((await res.json()) as { id: string }).id;
}
