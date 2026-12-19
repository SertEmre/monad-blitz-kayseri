import type { Metadata, Viewport } from "next";
import { Geist_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import { MotionProvider } from "@/components/motion";
import { TopBar } from "@/components/TopBar";
import { TxToast } from "@/components/TxToast";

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
        <MotionProvider>
          <a href="#icerik" className="skip">İçeriğe geç</a>
          <TopBar />
          <main id="icerik" className="mx-auto w-full max-w-[1200px] px-4 pb-72 pt-8 sm:px-8 sm:pb-40 sm:pt-16">
            {children}
          </main>
          <TxToast />
        </MotionProvider>
      </body>
    </html>
  );
}
