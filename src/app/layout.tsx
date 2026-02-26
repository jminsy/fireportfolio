import type { Metadata } from "next";
import "./globals.css";
import Toaster from "@/components/Toaster";

export const metadata: Metadata = {
  title: "FIREportfolio — Track Your Path to Financial Independence",
  description:
    "Portfolio tracker with FIRE planning, AI insights, and real-time price feeds. Free forever, premium AI layer optional.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
