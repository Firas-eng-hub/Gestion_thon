import { Check, ChevronRight, ClipboardCheck, Package } from "lucide-react";
import { BrandMark } from "../../components/brand/BrandLogo";

/** Illustration : l'accueil d'une journée tel que le chef le voit (données d'exemple). */
export function PhoneMock() {
  return (
    <div aria-hidden className="mx-auto w-full max-w-[300px] rounded-[40px] border border-white/15 bg-[#001827] p-3">
      <div className="overflow-hidden rounded-[30px] bg-page">
        <div className="flex items-center gap-2 border-b border-line bg-card px-4 py-3">
          <BrandMark size={28} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-fg">Chef de ligne</p>
            <p className="truncate text-xs text-fg3">Ligne 2 / Emballage</p>
          </div>
        </div>
        <div className="space-y-3 p-4">
          <p className="font-serif text-lg font-medium leading-6 text-fg">Jeudi 26 novembre</p>
          {[
            { icon: ClipboardCheck, label: "Appel", detail: "17/19 pointés", done: false },
            { icon: Package, label: "Production", detail: "2 articles · 9 chariots", done: true },
          ].map((t) => (
            <div key={t.label} className="rounded-[14px] border border-line bg-card p-3">
              <div className="flex items-start justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-accent-soft text-accent">
                  <t.icon size={18} strokeWidth={1.5} />
                </span>
                {t.done ? <Check size={16} strokeWidth={2} className="text-ok" /> : <span className="mt-1 h-2 w-2 rounded-full bg-warn" />}
              </div>
              <p className="mt-3 flex items-center justify-between font-serif text-base font-medium text-fg">
                {t.label}
                <ChevronRight size={16} strokeWidth={1.5} className="text-fg3" />
              </p>
              <p className="text-xs text-fg2">{t.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
