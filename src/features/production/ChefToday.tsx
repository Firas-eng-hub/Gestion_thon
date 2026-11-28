import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Button, Card, Input, Spinner, useRunner } from "../../components/ui";
import { fmtDate, todayLocal } from "../../lib/format";
import { DayPage } from "./DayPage";

export function ChefToday() {
  const [date, setDate] = useState(todayLocal());
  const day = useQuery(api.days.findMine, { date });
  const open = useMutation(api.days.open);
  const { run, busy } = useRunner();
  const isToday = date === todayLocal();

  if (day === undefined) return <Spinner />;
  if (day) {
    return (
      <>
        {!isToday && (
          <button type="button" className="mb-2 text-sm font-semibold text-brand-600" onClick={() => setDate(todayLocal())}>
            ← Revenir à aujourd'hui
          </button>
        )}
        <DayPage dayId={day._id} isAdmin={false} />
      </>
    );
  }

  return (
    <Card className="space-y-4 text-center">
      <p className="text-lg font-bold capitalize text-brand-900">{fmtDate(date, { weekday: "long", day: "numeric", month: "long" })}</p>
      <p className="text-slate-600">La journée n'est pas encore ouverte pour votre ligne.</p>
      <Button block disabled={busy} onClick={() => void run(() => open({ date }))}>
        Ouvrir la journée et faire l'appel
      </Button>
      <label className="block text-left text-sm text-slate-600">
        Autre date (ex. poste de nuit)
        <Input type="date" value={date} max={todayLocal()} onChange={(e) => e.target.value && setDate(e.target.value)} className="mt-1" />
      </label>
    </Card>
  );
}
