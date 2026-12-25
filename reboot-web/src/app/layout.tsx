import type { Metadata, Viewport } from "next";
import "@fontsource/ibm-plex-sans-kr/400.css";
import "@fontsource/ibm-plex-sans-kr/500.css";
import "@fontsource/ibm-plex-sans-kr/700.css";
import "@fontsource/chakra-petch/500.css";
import "@fontsource/chakra-petch/600.css";
import "@fontsource/chakra-petch/700.css";
import "./globals.css";
import { BottomNav, Footer, Header } from "@/components/chrome";
import { RegisterSW } from "@/components/pwa";
import Script from "next/script";
import { HOME_GATE } from "@/lib/today";

export const metadata: Metadata = {
  metadataBase: new URL("https://re-boot.kr"),
  applicationName: "RE:BOOT",
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/icons/icon-192.png", type: "image/png", sizes: "192x192" }], apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "RE:BOOT", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  title: { default: "RE:BOOT — 남자의 자기관리, 다시 켜다", template: "%s · RE:BOOT" },
  description: "피부 · 운동 · 스타일 · 생활 루틴을 30초 체크로 시작하세요. 입대 전부터 전역 후, 일상까지 이어지는 남성 자기관리 서비스. (베타)",
  openGraph: {
    type: "website",
    siteName: "RE:BOOT",
    locale: "ko_KR",
    images: [{
      url: "/images/reboot-share-v2.png",
      width: 1200,
      height: 630,
      alt: "RE:BOOT YOURSELF. 보이고 싶은 모습부터, 다시 켜다.",
    }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  verification: { other: { "naver-site-verification": "29ea977321a9bf2b683911b08b8d31bac267537f" } },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body>
        {/* 화면을 그리기 전에 어느 홈을 보여줄지 정한다 (소개가 잠깐 보였다 바뀌는 것 방지) */}
        <script dangerouslySetInnerHTML={{ __html: HOME_GATE }} />
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-ink focus:p-3 focus:text-white">본문 바로가기</a>
        <Header />
        <main id="main" className="page">{children}</main>
        <Footer />
        <BottomNav />
        <RegisterSW />
        {/* Cloudflare Web Analytics: 쿠키 없이 방문 · 페이지 조회 수만 집계 (공개 토큰) */}
        <Script src="https://static.cloudflareinsights.com/beacon.min.js" strategy="afterInteractive" data-cf-beacon={`{"token": "d2aef5a34efd4015acb5a0930db408cb"}`} />
      </body>
    </html>
  );
}
