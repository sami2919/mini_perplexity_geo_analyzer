import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Mini Perplexity — GEO Research Tool",
  description:
    "Understand how AI search engines retrieve, rank, and cite sources — built to surface the mechanics behind Generative Engine Optimization.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-zinc-950 text-zinc-100 min-h-screen antialiased`}>
        <Navbar />
        <main className="max-w-4xl mx-auto px-4 pt-20 pb-16">{children}</main>
      </body>
    </html>
  );
}
