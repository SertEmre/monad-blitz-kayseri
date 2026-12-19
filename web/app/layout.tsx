import { RoleSwitch } from "@/components/RoleSwitch";
import type { Metadata, Viewport } from "next";
import { Geist_Mono, IBM_Plex_Sans } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { TxBanner } from "@/components/TxBanner";

const plex = IBM_Plex_Sans({ variable: "--font-plex", subsets: ["latin", "latin-ext"], weight: ["400", "500", "600"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "Kefalet",
  description: "Kefilli mikro kredi, Monad testnet üzerinde. Senet yok, noter yok, kefilin var.",
};

export const viewport: Viewport = { themeColor: "#0f1113", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${plex.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <a href="#icerik" className="skip">İçeriğe geç</a>
        <header className="border-b border-line">
          <div className="mx-auto flex h-14 w-full max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-6 sm:px-8">
            <Link href="/" className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.01em] text-text">
              <Mark />
              Kefalet
            </Link>
            <div className="flex min-w-0 items-center gap-2 sm:gap-4">
              <RoleSwitch />
              <p className="flex shrink-0 items-center gap-1.5 text-cap text-text-2 sm:gap-2 sm:text-small">
                <span className="size-1.5 rounded-full bg-paid" aria-hidden />
                <span translate="no">Monad testnet</span>
              </p>
            </div>
          </div>
        </header>
        <main id="icerik" className="mx-auto w-full max-w-[1440px] px-4 pb-64 pt-8 sm:px-8 lg:pb-16 lg:pt-10">
          {children}
        </main>
        <TxBanner />
      </body>
    </html>
  );
}

// İşaret: iki el (borçlu + kefil) arasındaki bağ; düz, tek renk.
function Mark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <rect x="1.5" y="4.5" width="9" height="9" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <rect x="7.5" y="4.5" width="9" height="9" rx="2" stroke="currentColor" strokeWidth="1.5" opacity="0.5" />
    </svg>
  );
}
