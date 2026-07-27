import type { Metadata } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

// Display: characterful grotesk for money numbers + the crunch headline.
const display = Bricolage_Grotesque({
  variable: "--ff-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});
// Body/UI.
const body = Hanken_Grotesk({ variable: "--ff-body", subsets: ["latin"] });
// Data: monospace for invoice IDs + tabular figures (precision cue).
const mono = IBM_Plex_Mono({
  variable: "--ff-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Cash-Flow Copilot — see the day you run short",
  description:
    "Predicts the exact day a small business runs short of cash, and drafts the invoice chases to prevent it. HackLabify V1.0.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
