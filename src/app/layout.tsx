import type { Metadata, Viewport } from "next";
import { Source_Sans_3 } from "next/font/google";

import "./globals.css";

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "RemindU — MVP",
    template: "%s · RemindU MVP",
  },
  description:
    "MVP aplikasi e-learning mahasiswa Universitas Bakrie dengan pengingat tugas. Data simulasi, bukan portal resmi kampus.",
  icons: {
    icon: [{ url: "/Bakrie%20University.png", type: "image/png" }],
    apple: [{ url: "/Bakrie%20University.png", type: "image/png" }],
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#B42022",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${sourceSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
