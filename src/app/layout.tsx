import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MSME-TC Sitarganj | Monthly Progress Report (MPR) Portal",
  description:
    "Monthly Progress Report management system for MSME Technology Centre, Sitarganj",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-100 text-slate-900">{children}</body>
    </html>
  );
}
