import type { Metadata } from "next";
import "./globals.css";
import { AuthGate } from "@/components/auth-context";

export const metadata: Metadata = {
  title: "SAFARA Dashboard",
  description: "Smart travel planning, real-time safety intelligence, and traveler support in one trusted dashboard.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased"><AuthGate>{children}</AuthGate></body>
    </html>
  );
}
