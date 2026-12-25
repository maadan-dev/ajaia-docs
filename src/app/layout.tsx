import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { TopNav } from "@/components/TopNav";
import { UserProvider } from "@/components/UserContext";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Ajaia Docs — Lightweight Collaborative Document Editor",
  description:
    "Create, format, import (.txt, .md, .docx), and share collaborative documents with clear ownership and permissions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-[#f6f8fb] text-slate-900 antialiased">
        <UserProvider>
          <TopNav />
          {children}
        </UserProvider>
      </body>
    </html>
  );
}
