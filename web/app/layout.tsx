import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { TxBanner } from "@/components/TxBanner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kefalet",
  description: "Senet yok, noter yok. Kefilin var.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <main className="mx-auto w-full max-w-xl px-4 pb-32 pt-6">
          <header className="mb-5">
            <p className="text-sm font-semibold tracking-wide text-accent">Kefalet</p>
            <h1 className="mt-1 text-2xl font-bold leading-tight">Senet yok, noter yok. Kefilin var.</h1>
            <p className="text-sm text-stone-500">No paperwork. Just someone who vouches for you.</p>
            <p className="mt-2 text-sm text-stone-700">Her ödediğin taksit bir sonraki kredini ucuzlatır. Kuzenine kefil ol, parası takvimle geri gelsin.</p>
          </header>
          {children}
        </main>
        <TxBanner />
      </body>
    </html>
  );
}
