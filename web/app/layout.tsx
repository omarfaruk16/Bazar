import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/cart/CartProvider";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "FreshCart — Fresh groceries, delivered fast",
    template: "%s · FreshCart",
  },
  description:
    "Order fresh fruits, vegetables, dairy, snacks, medicine and daily essentials with fast delivery. Best prices, everyday offers.",
  keywords: ["grocery", "online grocery", "fresh", "delivery", "FreshCart"],
  openGraph: {
    type: "website",
    siteName: "FreshCart",
    title: "FreshCart — Fresh groceries, delivered fast",
    description: "Fresh groceries and daily essentials delivered to your door.",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#2F9E5B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={dmSans.variable}>
      <body className="min-h-screen bg-cream font-sans text-ink antialiased">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
