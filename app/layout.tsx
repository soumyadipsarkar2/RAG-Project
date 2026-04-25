import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RAG Workspace",
  description: "A Vercel-ready retrieval augmented generation starter."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
