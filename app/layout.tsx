import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import 'material-icons/iconfont/material-icons.css';

// Figtree, the Digital Credentials Commons typeface, served from this site so
// visitors' browsers make no requests to Google. One variable file covers
// weights 400 to 800. Licence: app/fonts/OFL.txt.
const figtree = localFont({
  src: "./fonts/figtree-latin.woff2",
  weight: "400 800",
  variable: "--font-figtree",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VerifierPlus",
  description: "Academic Credential Verification",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={figtree.variable}>
      <body>
        {children}
      </body>
    </html>
  );
}
