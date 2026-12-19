// Sunum parçaları: veri almaz, yalnız prop ile çizer (önizleme sayfası da bunları kullanır).
import Link from "next/link";
import { mon, S, same, short, STATUS, type Loan } from "@/lib/kefalet";

export const msFmt = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });

const TONE: Record<number, { dot: string; text: string; label?: string }> = {
  [S.Requested]: { dot: "bg-pending", text: "text-pending", label: "Kefil bekliyor" },
  [S.Active]: { dot: "bg-text", text: "text-text", label: "Aktif" },
  [S.Repaid]: { dot: "bg-paid", text: "text-paid" },
  [S.Defaulted]: { dot: "bg-default", text: "text-default" },
  [S.Cancelled]: { dot: "bg-text-3", text: "text-text-3" },
};

export function StatusTag({ status }: { status: number }) {
  const t = TONE[status] ?? TONE[S.Cancelled];
  return (
    <span className={`inline-flex shrink-0 items-center gap-2 text-small font-medium ${t.text}`}>
      <span className={`size-1.5 rounded-full ${t.dot}`} aria-hidden />
      {t.label ?? STATUS[status]}
    </span>
  );
}

/* İmza: 1 saniyelik cetvel. Onay süresinin bir saniyenin neresine düştüğünü gösterir. */
export function MsRuler({ ms, live = false, className = "" }: { ms: number | null; live?: boolean; className?: string }) {
  const pct = ms === null ? 0 : Math.min(ms, 1000) / 10;
  return (
    <div className={className} aria-hidden>
      <div className="relative h-6">
        {[0, 25, 50, 75, 100].map((p) => (
          <span key={p} className="absolute bottom-0 w-px bg-line-strong" style={{ left: `${p}%`, height: p % 50 === 0 ? 12 : 6 }} />
        ))}
        <span className="absolute inset-x-0 bottom-0 h-px bg-line-strong" />
        {ms !== null && (
          <>
            <span className="absolute bottom-0 left-0 h-px origin-left bg-accent" style={{ width: `${pct}%` }} />
            <span
              className={`ruler-mark absolute bottom-0 left-0 h-6 w-0.5 rounded-full ${live ? "bg-text" : "bg-accent"}`}
              style={{ left: `calc(${pct}% - 1px)` }}
            />
          </>
        )}
      </div>
      <div className="hex mt-2 flex justify-between text-cap text-text-3">
        <span>0</span><span>500 ms</span><span>1 sn</span>
      </div>
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-line-strong px-5 py-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-medium text-text">{title}</p>
        {children && <p className="mt-1 max-w-[56ch] text-small text-text-2">{children}</p>}
      </div>
      {action}
    </div>
  );
}

export const Skeleton = ({ className = "h-[76px]" }: { className?: string }) => <div className={`skeleton ${className}`} aria-label="Yükleniyor" />;

/* Kredi satırı: tutar, taksit ilerlemesi, borçlu, durum. Taranabilir tek ızgara. */
export function LoanRow({ id, loan, me }: { id: number; loan: Loan; me?: string }) {
  const role = same(loan.borrower, me) ? "Borçlusun" : same(loan.guarantor, me) ? "Kefilsin" : "";
  const active = loan.status === S.Active || loan.status === S.Repaid || loan.status === S.Defaulted;
  return (
    <Link
      href={`/kredi/${id}`}
      className="card group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 px-5 py-4 transition-colors duration-150 hover:border-line-strong hover:bg-raised sm:grid-cols-[56px_minmax(120px,1fr)_minmax(140px,1.2fr)_minmax(110px,1fr)_128px]"
    >
      <span className="num hidden text-small text-text-3 sm:block">#{id}</span>
      <span className="min-w-0">
        <span className="num text-lead font-medium text-text">{mon(loan.principal)}</span>
        <span className="num ml-1.5 text-small text-text-3">MON</span>
        <span className="num ml-2 text-small text-text-3 sm:hidden">#{id}</span>
      </span>
      <span className="order-last col-span-2 min-w-0 sm:order-none sm:col-span-1">
        <Installments paid={loan.paidCount} total={loan.installments} on={active} bad={loan.status === S.Defaulted} />
      </span>
      <span className="hidden min-w-0 flex-col sm:flex">
        <span className="hex truncate text-small text-text-2">{short(loan.borrower)}</span>
        {role && <span className="text-cap text-text-3">{role}</span>}
      </span>
      <span className="justify-self-end sm:justify-self-start"><StatusTag status={loan.status} /></span>
    </Link>
  );
}

export function Installments({ paid, total, on = true, bad = false }: { paid: number; total: number; on?: boolean; bad?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <span className="flex flex-1 gap-1" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i < paid ? (bad ? "bg-default" : "bg-paid") : on ? "bg-line-strong" : "bg-line"}`} />
        ))}
      </span>
      <span className="num shrink-0 text-cap text-text-3">{paid}/{total} taksit</span>
    </span>
  );
}
