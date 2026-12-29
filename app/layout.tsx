// app/layout.tsx
import "./globals.css";
import { Toaster } from "react-hot-toast";
import AppShell from "@/components/AppShell";
import DevBadge from "@/components/DevBadge";
import { Analytics } from "@vercel/analytics/next";
import { GoogleAnalytics } from "@next/third-parties/google";
import type { Metadata, Viewport } from "next";
import { Noto_Sans_JP } from "next/font/google";
import { LocaleProvider } from "@/lib/LocaleProvider";
import { EnglishVariantProvider } from "@/lib/EnglishVariantProvider";

// 端末ごとの既定フォント任せにすると、環境によって中華フォントで漢字が出る。サイト全体で Noto Sans JP に固定する。
// ファイルは文字の範囲ごとに分かれていて、画面に出る文字の分だけ読み込まれる。
// 日本語のファイルは数が多く先読みすると重くなるので preload しない
const notoSansJP = Noto_Sans_JP({
  preload: false,
  display: "swap",
  variable: "--font-noto-sans-jp",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: {
    default: "RootLink — Learn English Through Etymology",
    template: "%s | RootLink",
  },
  icons: {
    icon: "/favicon.svg",
  },
  description:
    "Understand English words deeply by exploring their roots and origins. A vocabulary app for serious learners.",
  metadataBase: new URL("https://www.rootlink.app"),
  openGraph: {
    siteName: "RootLink",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
  },
  verification: {
    google: "J6cFkOblvYUOSHnEytO-MJFGtiS6adlgipiNeVgSt5s",
  },
};

export default function RootLayout({
    children,
    }: {
    children: React.ReactNode;
    }) {
    // 以前は detectServerLocale() を読んで <html lang> に反映していたが、
    // cookies()/headers() は root layout を dynamic 化し、配下の全ページから ISR を
    // 奪う (2026-11-19 の Active CPU 枯渇の主因)。
    // layout は 'ja' 固定にして、LocaleProvider / 各 client component 側で
    // マウント後にブラウザ locale (localStorage / navigator.language) で swap する。
    const locale = 'ja' as const
    return (
        <html lang={locale} className={notoSansJP.variable}>
        <body>
            <Toaster
                position="top-center"
                // iOS notch / 時刻表示に被らないよう safe-area 分だけ下げる
                containerStyle={{ top: 'calc(env(safe-area-inset-top) + 16px)' }}
                toastOptions={{
                    style: { fontSize: '14px' },
                    // success の check アイコンをブランドの primary に揃える。
                    // ✕ (error) は視認性のため既存カラーを維持。
                    success: {
                        iconTheme: { primary: '#009689', secondary: '#ffffff' },
                    },
                }}
            />
            <LocaleProvider initialLocale={locale}>
                <EnglishVariantProvider>
                    <AppShell>
                        {children}
                    </AppShell>
                </EnglishVariantProvider>
            </LocaleProvider>
            <DevBadge />
            <Analytics />
            <GoogleAnalytics gaId="G-89GNQBCJSL" />
        </body>
        </html>
    );
}
