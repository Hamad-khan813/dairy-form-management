import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Dairy Farm Management", description: "Daily milk sales, purchases and balances" };
export const viewport: Viewport = { themeColor: "#17623e", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
