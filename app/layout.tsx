import type { Metadata } from "next";
import { Onest } from "next/font/google";
import { HOME_TITLE } from "@/lib/pair";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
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
