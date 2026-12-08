"use client";

import { createContext, ReactNode, useContext } from "react";
import type { Branding } from "@/config/branding";
import { BRAND_URLS } from "@/config/branding";

const BrandingContext = createContext<Branding>({
  name: "Hohite Birhan Certificates",
  shortName: "Hohite Birhan Certificates",
  description: "",
});

export function BrandingProvider({ value, children }: { value: Branding; children: ReactNode }) {
  return <BrandingContext.Provider value={value}>{children}</BrandingContext.Provider>;
}

/** Name of the app and the address of its logo (configured on the server). */
export const useBranding = () => ({ ...useContext(BrandingContext), logoUrl: BRAND_URLS.logo });
