import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./admin.css";
import { fontVariables } from "@/lib/fonts";
import { siteUrl } from "@/lib/format";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Admin | Taran Updates", template: "%s | Taran Updates admin" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0a0a0a", width: "device-width", initialScale: 1 };

/** The admin area has its own root layout: dark, English, and none of the reader site's header, ticker or footer. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${fontVariables("en")} dark antialiased`}>
      <body className="admin-ui min-h-dvh">{children}</body>
    </html>
  );
}
