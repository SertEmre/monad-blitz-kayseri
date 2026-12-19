// Hata gösterimi: ekranda yalnız kısa Türkçe mesaj; ham teknik metin kapalı <details> içinde.
const RULES: [RegExp, string][] = [
  [/user rejected|user denied|rejected the request/i, "İşlemi sen reddettin, hiçbir şey gönderilmedi."],
  [/insufficient funds|exceeds the balance|InsufficientFunds/i, "Bakiyen yetmiyor (tutar + gas)."],
  [/(?<![0-9a-fA-Fx])429(?![0-9a-fA-F])|rate.?limit|too many requests/i, "Ağ yoğun, birazdan tekrar denenecek."],
  [/UnknownLoan/i, "Böyle bir kredi yok."],
  [/returned no data|execution reverted|reverted|revert/i, "Kontrat bu isteği yanıtlamadı ya da reddetti. Birazdan tekrar denenecek."],
  [/timeout|timed out|fetch failed|network|HTTP request failed|failed to fetch/i, "Ağ yoğun, okuma birazdan tekrar denenecek."],
];

// lib/kefalet.ts humanError ve lib/tx.ts'in ürettiği bilinen Türkçe mesajların başlangıçları (güvenilir, olduğu gibi gösterilir).
const TRUSTED = /^(Tutar tutmuyor:|Tutar, taksit sayısı|Bu kredi artık|Bunu yalnız borçlu|Kendine kefil|Bu talep belli bir kefile|Vade ve ek süre|En fazla 3 açık|Çekilecek bakiye|Transfer başarısız|Böyle bir kredi yok|Yetkin yok|İşlem çakıştı|Kontrat reddetti:|Bakiyen yetmiyor|Kontrat adresi ayarlanmadı|İşlem zincirde geri alındı|İşlemi MetaMask|MetaMask|Makbuz )/;

export function friendly(raw: string, fallback: string): string {
  for (const [re, msg] of RULES) if (re.test(raw)) return msg;
  return fallback;
}

export function ErrorNote({ raw, fallback = "Bir sorun oluştu, birazdan tekrar denenecek.", short, className = "", role = "alert" }: {
  raw: unknown; fallback?: string; short?: string; className?: string; role?: "alert" | "status";
}) {
  const text = typeof raw === "string" ? raw : raw == null ? "" : (() => { try { return raw instanceof Error ? raw.message : String(raw); } catch { return ""; } })();
  const alreadyHuman = TRUSTED.test(text.trim());
  const msg = short ?? (alreadyHuman ? text.trim() : friendly(text, fallback));
  const showRaw = !alreadyHuman || short !== undefined;
  const oneLine = text.replace(/\s+/g, " ").trim().slice(0, 140);
  return (
    <div role={role} className={className}>
      <span>{msg}</span>
      {showRaw && oneLine && oneLine !== msg && (
        <details className="mt-1 text-xs opacity-80">
          <summary className="inline-flex min-h-6 cursor-pointer items-center underline decoration-dotted underline-offset-4">Teknik ayrıntı</summary>
          <code className="hex mt-1 block truncate" title={oneLine}>{oneLine}</code>
        </details>
      )}
    </div>
  );
}
