import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Chaque nuit à 02:00 heure de Tunis (01:00 UTC).
crons.daily("purge-journees-30-jours", { hourUTC: 1, minuteUTC: 0 }, internal.purge.run, {});

export default crons;
