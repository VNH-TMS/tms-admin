import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'TMS Admin - Hello World Demo',
  description: 'Hello world demo for the TMS admin frontend @@@',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
