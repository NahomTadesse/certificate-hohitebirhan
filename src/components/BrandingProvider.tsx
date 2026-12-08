"use client";

import { createContext, ReactNode, useContext } from "react";
import type { Branding } from "@/config/branding";

const LOGO_URL = "/brand/logo";

const BrandingContext = createContext<Branding>({
  name: "Hohite Birhan Certificates",
  shortName: "Hohite Birhan Certificates",
  description: "",
  version: "0",
});

export function BrandingProvider({ value, children }: { value: Branding; children: ReactNode }) {
  return <BrandingContext.Provider value={value}>{children}</BrandingContext.Provider>;
}

/** Name of the app and the address of its logo (set in Settings → Branding, or on the server). */
export const useBranding = () => {
  const b = useContext(BrandingContext);
  return { ...b, logoUrl: `${LOGO_URL}?v=${encodeURIComponent(b.version)}` };
};
