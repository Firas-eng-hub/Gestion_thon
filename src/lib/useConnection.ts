import { useEffect, useState } from "react";
import { useConvexConnectionState } from "convex/react";

/**
 * true quand le téléphone n'a plus de réseau, ou quand le serveur Convex ne répond plus
 * (après 4 s de grâce au démarrage, le temps que la connexion s'établisse).
 */
export function useDisconnected(): boolean {
  const conn = useConvexConnectionState();
  const [online, setOnline] = useState(navigator.onLine);
  const [grace, setGrace] = useState(true);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    const t = setTimeout(() => setGrace(false), 4000);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      clearTimeout(t);
    };
  }, []);
  return !online || (!grace && !conn.isWebSocketConnected);
}
