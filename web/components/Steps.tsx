// Demo akışı: talep → kefil fonlar → öde / temerrüt. Gerçek bir sıra olduğu için numaralı.
const STEPS = ["Talep aç", "Kefil parayı verir", "Taksit öde"] as const;

export function Steps({ current, outcome }: { current: 1 | 2 | 3; outcome?: "repaid" | "defaulted" | "cancelled" }) {
  const last = outcome === "repaid" ? "Ödendi" : outcome === "defaulted" ? "Temerrüt" : outcome === "cancelled" ? "İptal edildi" : STEPS[2];
  const labels = [STEPS[0], STEPS[1], last];
  const closed = !!outcome;
  return (
    <ol className="grid grid-cols-3 gap-3" aria-label="Kredi adımları">
      {labels.map((t, i) => {
        const n = i + 1;
        const done = n < current || (closed && n === current);
        const now = n === current && !closed;
        const bad = closed && n === 3 && (outcome === "defaulted" || outcome === "cancelled");
        const good = closed && n === 3 && outcome === "repaid";
        const bar = bad ? (outcome === "defaulted" ? "bg-default" : "bg-text-3") : good ? "bg-paid" : done ? "bg-text-2" : now ? "bg-text" : "bg-line-strong";
        const text = bad ? (outcome === "defaulted" ? "text-default" : "text-text-3") : good ? "text-paid" : now ? "text-text" : done ? "text-text-2" : "text-text-3";
        return (
          <li key={t} aria-current={now ? "step" : undefined} className="min-w-0">
            <div className={`h-0.5 rounded-full ${bar}`} />
            <div className={`mt-3 flex items-baseline gap-2 text-small ${text} ${now ? "font-medium" : ""}`}>
              <span className="num text-cap">{n}</span>
              <span className="truncate">{t}</span>
              {done && !bad && <span className="sr-only">(tamamlandı)</span>}
              {now && <span className="sr-only">(şimdiki adım)</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
