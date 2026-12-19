// Demo akışı: talep → kefil fonlar → öde / temerrüt. Yalnız sunum.
const STEPS = ["Talep", "Kefil fonlar", "Öde / temerrüt"] as const;

export function Steps({ current, outcome }: { current: 1 | 2 | 3; outcome?: "repaid" | "defaulted" | "cancelled" }) {
  const last = outcome === "repaid" ? "Ödendi" : outcome === "defaulted" ? "Temerrüt" : outcome === "cancelled" ? "İptal" : STEPS[2];
  const labels = [STEPS[0], STEPS[1], last];
  const closed = !!outcome;
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Kredi adımları">
      {labels.map((t, i) => {
        const n = i + 1;
        const done = n < current || (closed && n === current);
        const now = n === current && !closed;
        const bad = closed && n === 3 && (outcome === "defaulted" || outcome === "cancelled");
        const bar = bad ? "bg-stamp" : done || now ? "bg-seal" : "bg-rule";
        return (
          <li key={t} aria-current={now ? "step" : undefined} className="min-w-0">
            <div className={`h-1.5 rounded-sm ${bar} ${now ? "opacity-100" : ""}`} />
            <div className={`mt-1.5 flex items-baseline gap-1.5 text-sm ${now ? "font-semibold text-ink" : done ? "text-ink" : "text-muted"} ${bad ? "text-stamp" : ""}`}>
              <span className="num text-xs">{n}</span>
              <span className="truncate">{t}</span>
              {done && !bad && <span className="sr-only">(tamamlandı)</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
