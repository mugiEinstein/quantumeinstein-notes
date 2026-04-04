import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import "katex/dist/katex.min.css";
import Navbar from "@/components/Navbar";
import { getSiteUrl } from "@/lib/site";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "QuantumEinstein Notes",
  description: "Personal Knowledge Base & Research Lab",
  metadataBase: new URL(getSiteUrl()),
  openGraph: {
    title: "QuantumEinstein Notes",
    description: "Personal Knowledge Base & Research Lab",
    type: "website",
    url: "/",
    siteName: "QuantumEinstein",
    locale: "zh_CN",
  },
  twitter: {
    card: "summary_large_image",
    title: "QuantumEinstein Notes",
    description: "Personal Knowledge Base & Research Lab",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className}`}>
        <Navbar />
        <main className="max-w-4xl mx-auto px-4 pb-12">
          {children}
        </main>
      </body>
    </html>
  );
}