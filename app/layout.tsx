import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { getLocale } from "@/lib/i18n/get-locale";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "boarddays",
  description: "보드게임 전적을 기록하고 관리하는 서비스",
};

// 로컬 스토리지에 저장된 테마 선호(system/light/dark)를 읽어 첫 페인트
// 전에 <html data-theme>를 정한다. 이 스크립트 없이 서버 렌더(항상
// data-theme="dark")만 믿으면, 라이트 모드를 선택한 사용자가 새로고침할
// 때마다 다크 화면이 잠깐 번쩍이고 라이트로 바뀌는 현상(FOUC)이 생긴다.
// components/theme-toggle.tsx의 resolveTheme과 같은 로직을 쓰지만, 모듈을
// import할 수 없는 인라인 스크립트라 그대로 복제해 둔다.
const THEME_INIT_SCRIPT = `(function(){try{var p=localStorage.getItem('boarddays:theme');var t=(p==='light'||p==='dark')?p:(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      data-theme="dark"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-stone-950 text-stone-50">
        {children}
      </body>
    </html>
  );
}
