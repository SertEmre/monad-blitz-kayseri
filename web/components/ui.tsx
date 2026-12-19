// Sunum parçaları: veri almaz, yalnız prop ile çizer (önizleme sayfası da bunları kullanır).
import Link from "next/link";
import { mon, S, same, short, STATUS, type Loan } from "@/lib/kefalet";

export const msFmt = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });

const TONE: Record<number, { dot: string; text: string; label?: string }> = {
  [S.Requested]: { dot: "bg-pending", text: "text-pending", label: "Kefil bekliyor" },
  [S.Active]: { dot: "bg-accent", text: "text-text", label: "Aktif" },
  [S.Repaid]: { dot: "bg-paid", text: "text-paid" },
  [S.Defaulted]: { dot: "bg-default", text: "text-default" },
  [S.Cancelled]: { dot: "bg-text-3", text: "text-text-3" },
};

export function StatusTag({ status, className = "" }: { status: number; className?: string }) {
  const t = TONE[status] ?? TONE[S.Cancelled];
  return (
    <span className={`inline-flex shrink-0 items-center gap-2 text-small font-medium ${t.text} ${className}`}>
      <span className={`size-1.5 rounded-full ${t.dot}`} aria-hidden />
      {t.label ?? STATUS[status]}
    </span>
  );
}

/* İmza: 1 saniyelik cetvel. Onay süresinin bir saniyenin neresine düştüğünü gösterir.
   Hareket yalnız transform ile (dolgu scaleX, işaret translateX). */
export function MsRuler({ ms, live = false, className = "" }: { ms: number | null; live?: boolean; className?: string }) {
  const f = ms === null ? 0 : Math.min(ms, 1000) / 1000;
  return (
    <div className={className} aria-hidden>
      <div className="relative h-5">
        {[0, 25, 50, 75, 100].map((p) => (
          <span key={p} className="absolute bottom-0 w-px bg-line-strong" style={{ left: `${p}%`, height: p % 50 === 0 ? 10 : 5 }} />
        ))}
        <span className="absolute inset-x-0 bottom-0 h-px bg-line-strong" />
        {ms !== null && (
          <>
            <span className="ruler-fill absolute inset-x-0 bottom-0 h-px origin-left bg-accent" style={{ transform: `scaleX(${f})` }} />
            <span className="ruler-move absolute inset-0" style={{ transform: `translateX(${f * 100}%)` }}>
              <span className={`absolute bottom-0 left-[-1px] h-5 w-0.5 rounded-full ${live ? "bg-text" : "bg-accent"}`} />
            </span>
          </>
        )}
      </div>
      <div className="hex mt-1.5 flex justify-between text-cap text-text-3">
        <span>0</span><span>500 ms</span><span>1 sn</span>
      </div>
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-card border border-dashed border-line-strong px-6 py-12 text-center">
      <div className="max-w-[40ch]">
        <p className="text-lead font-medium text-text">{title}</p>
        {children && <p className="mt-1.5 text-body text-text-2">{children}</p>}
      </div>
      {action}
    </div>
  );
}

export const Skeleton = ({ className = "h-[88px]" }: { className?: string }) => <div className={`skeleton ${className}`} aria-label="Yükleniyor" />;

/* Taksit ilerlemesi: ince parçalı çubuk + sayım. */
export function Installments({ paid, total, on = true, bad = false, label = true }: { paid: number; total: number; on?: boolean; bad?: boolean; label?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <span className="flex flex-1 gap-1" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i < paid ? (bad ? "bg-default" : "bg-paid") : on ? "bg-line-strong" : "bg-line"}`} />
        ))}
      </span>
      {label && <span className="num shrink-0 text-cap text-text-3">{paid}/{total} taksit</span>}
    </span>
  );
}

/* Kredi kartı (Kredilerim): tutar + rol + durum, altında taksit ilerlemesi. Tüm kart ayrıntıya gider. */
export function LoanCard({ id, loan, me }: { id: number; loan: Loan; me?: string }) {
  const role = same(loan.borrower, me) ? "Borçlusun" : same(loan.guarantor, me) ? "Kefilsin" : "";
  const counter = same(loan.borrower, me) ? loan.guarantor : loan.borrower;
  const started = loan.status === S.Active || loan.status === S.Repaid || loan.status === S.Defaulted;
  return (
    <Link
      href={`/kredi/${id}`}
      className="card group block px-5 py-4 transition-colors duration-150 hover:border-line-strong hover:bg-raised"
    >
      <span className="flex items-start justify-between gap-4">
        <span className="min-w-0">
          <span className="block">
            <span className="num text-lead font-medium text-text">{mon(loan.principal)}</span>
            <span className="ml-1.5 text-small text-text-3">MON</span>
          </span>
          <span className="mt-0.5 block truncate text-small text-text-3">
            {role}{role && " · "}<span className="num">#{id}</span>
            {counter && !same(counter, "0x0000000000000000000000000000000000000000") && <> · <span className="hex">{short(counter)}</span></>}
          </span>
        </span>
        <span className="flex items-center gap-3">
          <StatusTag status={loan.status} />
          <Chevron className="text-text-3 transition-transform duration-150 group-hover:translate-x-0.5" />
        </span>
      </span>
      <span className="mt-4 block"><Installments paid={loan.paidCount} total={loan.installments} on={started} bad={loan.status === S.Defaulted} /></span>
    </Link>
  );
}

export function Chevron({ className = "", dir = "right" }: { className?: string; dir?: "right" | "left" | "down" }) {
  const d = dir === "right" ? "M6 3.5 10.5 8 6 12.5" : dir === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M3.5 6 8 10.5 12.5 6";
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className={className}>
      <path d={d} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Check({ className = "" }: { className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className={className}>
      <path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// İşaret: borçlu + kefil, iki kare bağ; düz, tek renk.
export function Mark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <rect x="1.5" y="4.5" width="9" height="9" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <rect x="7.5" y="4.5" width="9" height="9" rx="2" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
    </svg>
  );
}
