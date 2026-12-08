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
  const b = getBranding();
  return {
    title: { default: b.name, template: `%s | ${b.shortName}` },
    description: b.description,
    applicationName: b.name,
    icons: {
      icon: BRAND_URLS.favicon,
      shortcut: BRAND_URLS.favicon,
      apple: BRAND_URLS["apple-icon"],
    },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head />
      <body>
        <RouteProvider>
        <BrandingProvider value={getBranding()}>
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
