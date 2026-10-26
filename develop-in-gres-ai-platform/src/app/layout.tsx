import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AuthProvider } from "@/lib/client/AuthContext";
import { I18nProvider } from "@/lib/client/I18nContext";

export const metadata: Metadata = {
  title: "IN-GRES AI — Understand the Water Beneath India",
  description:
    "IN-GRES AI is an intelligent groundwater research assistant for India — explore verified groundwater data, historical trends, and scientific sources with a grounded, multilingual AI chat experience.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#080909] text-[#e0e0d7] antialiased font-sans">
        <div className="grain-overlay" />
        <AuthProvider>
          <I18nProvider>{children}</I18nProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
