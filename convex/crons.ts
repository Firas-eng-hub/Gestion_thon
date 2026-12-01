import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Chaque nuit à 01:30 heure de Tunis : export de secours par e-mail des journées de 30 jours jamais exportées.
crons.daily("export-secours", { hourUTC: 0, minuteUTC: 30 }, internal.backup.run, {});
// Chaque nuit à 02:00 heure de Tunis (01:00 UTC).
crons.daily("purge-journees-30-jours", { hourUTC: 1, minuteUTC: 0 }, internal.purge.run, {});

// Rapports de présence par e-mail aux admins (heure de Tunis = UTC + 1).
// Chaque lundi à 06:00 : la semaine précédente.
crons.weekly("rapport-presence-hebdo", { dayOfWeek: "monday", hourUTC: 5, minuteUTC: 0 }, internal.reports.send.scheduled, { kind: "weekly" });
// Le 1er du mois à 06:30 : le mois précédent.
crons.monthly("rapport-presence-mensuel", { day: 1, hourUTC: 5, minuteUTC: 30 }, internal.reports.send.scheduled, { kind: "monthly" });

export default crons;
