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

const description = "Check a verifiable digital credential, such as a badge, certificate or degree. Free, with no account needed. From Digital Credentials Commons.";

export const metadata: Metadata = {
  title: "VerifierPlus",
  description,
  // The favicon set dccommons.org uses. The web app manifest (app/manifest.ts)
  // lists the larger icons.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/dcc-favicon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
  // The preview chats, email and social sites show for a pasted link. Sites that
  // read it need an absolute image address. This one names verifierplus.org, so
  // another instance's previews show the image from there.
  openGraph: {
    type: "website",
    siteName: "VerifierPlus",
    title: "VerifierPlus",
    description,
    images: [{ url: "https://verifierplus.org/android-chrome-512x512.png", width: 512, height: 512, alt: "Digital Credentials Commons logo" }],
  },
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
