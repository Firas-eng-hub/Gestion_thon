import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";
import { Authenticated, AuthLoading, Unauthenticated, useQuery } from "convex/react";
import { CalendarDays, ClipboardList, History, KeyRound, LayoutDashboard, SlidersHorizontal, Users } from "lucide-react";
import { api } from "../convex/_generated/api";
import { ConfirmProvider, Spinner, ToastProvider } from "./components/ui";
import { Login } from "./features/auth/Login";
import { Landing } from "./features/landing/Landing";
import { ResetPassword } from "./features/auth/ResetPassword";
import { ConfirmEmail } from "./features/admin/AdminEmail";
import { Shell, type NavItem } from "./features/layout/Shell";
import { ChefToday } from "./features/production/ChefToday";
import { ChefHistory } from "./features/production/ChefHistory";
import { DayPage } from "./features/production/DayPage";
import { DaysList } from "./features/admin/DaysList";
import { Operators } from "./features/admin/Operators";
import { Accounts } from "./features/admin/Accounts";
import { Referentiel } from "./features/admin/Referentiel";
import { ExportPage } from "./features/export/ExportPage";

// Les graphiques (recharts) ne sont téléchargés que par l'admin.
const Dashboard = lazy(() => import("./features/dashboard/Dashboard").then((m) => ({ default: m.Dashboard })));

const CHEF_NAV: NavItem[] = [
  { to: "/chef", label: "Aujourd'hui", icon: ClipboardList, end: true },
  { to: "/chef/historique", label: "Historique", icon: History },
];

const ADMIN_NAV: NavItem[] = [
  { to: "/admin", label: "Tableau", icon: LayoutDashboard, end: true },
  { to: "/admin/journees", label: "Journées", icon: CalendarDays },
  { to: "/admin/operants", label: "Opérants", icon: Users },
  { to: "/admin/comptes", label: "Comptes", icon: KeyRound },
  { to: "/admin/plus", label: "Réglages", icon: SlidersHorizontal },
];

function Routed() {
  const me = useQuery(api.users.me);
  if (me === undefined) return <Spinner />;
  if (me === null) {
    return <p className="p-6 text-center text-fg2">Compte désactivé ou introuvable. Contactez l'administrateur.</p>;
  }
  if (me.role === "chef") {
    return (
      <Shell user={me} nav={CHEF_NAV}>
        <Routes>
          <Route path="/chef" element={<ChefToday />} />
          <Route path="/chef/historique" element={<ChefHistory />} />
          <Route path="/chef/historique/:dayId" element={<DayPage />} />
          <Route path="/chef/journee/:dayId" element={<DayPage />} />
          <Route path="*" element={<Navigate to="/chef" replace />} />
        </Routes>
      </Shell>
    );
  }
  return (
    <Shell user={me} nav={ADMIN_NAV}>
      <Routes>
        <Route path="/admin" element={<Suspense fallback={<Spinner />}><Dashboard /></Suspense>} />
        <Route path="/admin/journees" element={<DaysList />} />
        <Route path="/admin/journee/:dayId" element={<DayPage />} />
        <Route path="/admin/operants" element={<Operators />} />
        <Route path="/admin/comptes" element={<Accounts />} />
        <Route path="/admin/plus" element={<Referentiel />} />
        <Route path="/admin/export" element={<ExportPage />} />
        <Route path="/confirmer-email" element={<ConfirmEmail />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </Shell>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
      <AuthLoading>
        <Spinner />
      </AuthLoading>
      <Unauthenticated>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/connexion" element={<Login />} />
          <Route path="/nouveau-mot-de-passe" element={<ResetPassword />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Unauthenticated>
      <Authenticated>
        <Routed />
      </Authenticated>
      </ConfirmProvider>
    </ToastProvider>
  );
}
