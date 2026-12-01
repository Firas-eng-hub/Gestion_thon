import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ChevronLeft } from "lucide-react";
import { useSearchParams } from "react-router";
import { api } from "../../../convex/_generated/api";
import { Button, Card, Field, Input, useRunner } from "../../components/ui";
import { DaySkeleton } from "../../components/Skeleton";
import { fmtDate, todayLocal } from "../../lib/format";
import { DayPage } from "./DayPage";

export function ChefToday() {
  const [date, setDate] = useState(todayLocal());
  const day = useQuery(api.days.findMine, { date });
  const open = useMutation(api.days.open);
  const { run, busy } = useRunner();
  const isToday = date === todayLocal();
  const [, setParams] = useSearchParams();

  if (day === undefined) return <DaySkeleton />;
  if (day) {
    return (
      <>
        {!isToday && (
          <button type="button" className="-ml-1 mb-3 inline-flex h-8 items-center gap-1 text-sm text-fg2 hover:text-fg" onClick={() => setDate(todayLocal())}>
            <ChevronLeft size={16} strokeWidth={1.5} aria-hidden />
            Aujourd'hui
          </button>
        )}
        <DayPage dayId={day._id} isAdmin={false} />
      </>
    );
  }

  return (
    <div>
      <h1 className="font-serif text-2xl font-medium first-letter:uppercase leading-tight text-fg">{fmtDate(date, { weekday: "long", day: "numeric", month: "long" })}</h1>
      <p className="mb-5 mt-1 text-sm text-fg2">Journée pas encore ouverte pour votre ligne</p>
      <Card className="space-y-5">
        <Button block disabled={busy} onClick={async () => (await run(() => open({ date }))) && setParams({ s: "appel" })}>
          Ouvrir la journée et faire l'appel
        </Button>
        <Field label="Autre date" hint="Par exemple pour un poste de nuit commencé la veille">
          <Input type="date" value={date} max={todayLocal()} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </Field>
      </Card>
    </div>
  );
}
