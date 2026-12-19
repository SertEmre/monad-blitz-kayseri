import type { Metadata } from "next";
import { Geist, Geist_Mono, Fraunces } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { TxBanner } from "@/components/TxBanner";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin", "latin-ext"], axes: ["opsz"] });

export const metadata: Metadata = {
  title: "Kefalet",
  description: "Senet yok, noter yok. Kefilin var.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="min-h-full">
        <a href="#icerik" className="skip">İçeriğe geç</a>
        <header className="border-b-2 border-ink">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
            <Link href="/" className="display text-2xl font-bold text-ink">Kefalet</Link>
            <p className="text-sm text-muted">Monad testnet · senet yok, noter yok, kefilin var</p>
          </div>
        </header>
        <main id="icerik" className="mx-auto w-full max-w-6xl px-4 pb-72 pt-6 sm:px-6 lg:pb-16">
          {children}
        </main>
        <TxBanner />
      </body>
    </html>
  );
}
