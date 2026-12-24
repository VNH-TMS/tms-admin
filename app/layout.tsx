import type { Metadata } from "next";
import "./fonts/fonts.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "VNH-TMS Admin | Cổng Quản trị Hệ thống",
  description:
    "Trung tâm quản trị người dùng, định danh SSO Keycloak và giám sát cộng tác nền tảng VNH-TMS",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
