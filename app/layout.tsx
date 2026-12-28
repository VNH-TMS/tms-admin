import type { Metadata } from "next";
import "./fonts/fonts.css";
import "./globals.css";
import { ThemeLocaleProvider } from "./components/ThemeLocaleContext";

export const metadata: Metadata = {
  title: "VNH-TMS Admin | Cổng Quản trị Hệ thống",
  description:
    "Trung tâm quản trị người dùng, định danh SSO Keycloak và giám sát cộng tác nền tảng VNH-TMS",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('tms_theme');
    document.documentElement.dataset.theme = (t === 'dark') ? 'dark' : 'light';
    var l = localStorage.getItem('tms_locale');
    if (l === 'en' || l === 'vi') document.documentElement.lang = l;
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#4F46E5" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeLocaleProvider>{children}</ThemeLocaleProvider>
      </body>
    </html>
  );
}
