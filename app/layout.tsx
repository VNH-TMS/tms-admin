import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "TMS Admin | Sign in",
  description: "Custom branded login and registration for the TMS admin application",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
