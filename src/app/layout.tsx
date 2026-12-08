import AppProvider from "@/components/AppProvider";
import HydrationClient from "@/components/HydrationClient";
import { Metadata } from "next";
import { ReactNode } from "react";
import { Toaster } from "sonner";
import "@fontsource/inter/latin.css";
import "./globals.css";
import { RouteProvider } from '@/contexts/RouteContext';
import { BrandingProvider } from "@/components/BrandingProvider";
import { BRAND_URLS, getBranding } from "@/config/branding";

// Branding comes from environment variables, read at request time (see src/config/branding.ts).
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const b = await getBranding();
  const v = `?v=${encodeURIComponent(b.version)}`;
  return {
    title: { default: b.name, template: `%s | ${b.shortName}` },
    description: b.description,
    applicationName: b.name,
    icons: {
      icon: BRAND_URLS.favicon + v,
      shortcut: BRAND_URLS.favicon + v,
      apple: BRAND_URLS["apple-icon"] + v,
    },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const branding = await getBranding();
  return (
    <html lang="en">
      <head />
      <body>
        <RouteProvider>
        <BrandingProvider value={branding}>
        <AppProvider>
          <HydrationClient />
          {children}
          <Toaster richColors position="top-center" />
        </AppProvider>
        </BrandingProvider>
        </RouteProvider>
      </body>
    </html>
  );
}
