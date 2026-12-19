// Hata gösterimi: ekranda yalnız kısa Türkçe mesaj; ham teknik metin kapalı <details> içinde.
const RULES: [RegExp, string][] = [
  [/user rejected|user denied|rejected the request/i, "İşlemi sen reddettin, hiçbir şey gönderilmedi."],
  [/insufficient funds|exceeds the balance|InsufficientFunds/i, "Bakiyen yetmiyor (tutar + gas)."],
  [/429|rate.?limit|too many requests/i, "Ağ yoğun, birazdan tekrar denenecek."],
  [/UnknownLoan/i, "Böyle bir kredi yok."],
  [/returned no data|execution reverted|reverted|revert/i, "Kontrat bu isteği yanıtlamadı ya da reddetti. Birazdan tekrar denenecek."],
  [/timeout|timed out|fetch failed|network|HTTP request failed|failed to fetch/i, "Ağ yoğun, okuma birazdan tekrar denenecek."],
];

const TURKISH = /[çğıöşüÇĞİÖŞÜ]/;

export function friendly(raw: string, fallback: string): string {
  for (const [re, msg] of RULES) if (re.test(raw)) return msg;
  return fallback;
}

export function ErrorNote({ raw, fallback = "Bir sorun oluştu, birazdan tekrar denenecek.", short, className = "", role = "alert" }: {
  raw: string; fallback?: string; short?: string; className?: string; role?: "alert" | "status";
}) {
  const known = RULES.some(([re]) => re.test(raw));
  // Zaten kısa Türkçe (humanError çıktısı) ise olduğu gibi göster, ham metin saklanacak bir şey yoksa details yok.
  const alreadyHuman = !known && TURKISH.test(raw) && raw.length < 140 && !/\n/.test(raw);
  const msg = short ?? (alreadyHuman ? raw : friendly(raw, fallback));
  const showRaw = !alreadyHuman || short !== undefined;
  const oneLine = raw.replace(/\s+/g, " ").trim().slice(0, 140);
  return (
    <div role={role} className={className}>
      <span>{msg}</span>
      {showRaw && oneLine && oneLine !== msg && (
        <details className="mt-1 text-xs opacity-80">
          <summary className="cursor-pointer">Teknik ayrıntı</summary>
          <code className="num mt-1 block truncate" title={oneLine}>{oneLine}</code>
        </details>
      )}
    </div>
  );
}
