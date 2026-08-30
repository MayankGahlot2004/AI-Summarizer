import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Summarizer — DocSide",
  description: "Upload a PDF and get an AI-generated summary in seconds.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
