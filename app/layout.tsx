import type { Metadata } from "next";
import { Onest } from "next/font/google";
import { HOME_TITLE } from "@/lib/pair";
import "./globals.css";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Vercel sets this to the site's own address. Shared links need it in full.
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"
  ),
  title: HOME_TITLE,
  description:
    "Compare two ETFs to see how much they overlap, which stocks they share, and how their industries differ.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${onest.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
