import type { Metadata, Viewport } from "next";
import { Aref_Ruqaa, Cormorant_Garamond, Great_Vibes, Pinyon_Script } from "next/font/google";
import "./globals.css";

const serif = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const script = Pinyon_Script({
  variable: "--font-script",
  subsets: ["latin"],
  weight: "400",
});

/* Bolder script for the couple's names on the first page */
const names = Great_Vibes({
  variable: "--font-names",
  subsets: ["latin"],
  weight: "400",
});

/* Arabic calligraphy for the Bismillah and InshaAllah */
const arabic = Aref_Ruqaa({
  variable: "--font-arabic",
  subsets: ["arabic"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "R & S · Wedding Invitation",
  description: "You are warmly invited to celebrate the wedding of R & S.",
};

export const viewport: Viewport = {
  themeColor: "#2e1f1a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${serif.variable} ${script.variable} ${names.variable} ${arabic.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
