import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GenBuilders — Imagine. Build. Understand.",
  description:
    "An agentic STEM build studio that turns a teacher's lesson goal or a student's idea into a safe, verified, guided engineering build — powered by Fanar.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
