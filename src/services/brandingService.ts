import { authenticatedFileUpload } from "./api";
import { API_BASE } from "@/config/branding";

export interface BrandingSettings {
  appName?: string | null;
  shortName?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  faviconUrl?: string | null;
  appleIconUrl?: string | null;
  updatedAt?: string | null;
}

export type BrandingImage = "logo" | "favicon" | "appleIcon";

// GET /api/v1/branding (public)
export const fetchBranding = async (): Promise<BrandingSettings> => {
  const res = await fetch(`${API_BASE}/api/v1/branding`, { cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  return (body?.data ?? {}) as BrandingSettings;
};

// PUT /api/v1/branding (admins) - multipart: text fields, images, reset
export const updateBranding = async (input: {
  appName: string;
  shortName: string;
  description: string;
  files: Partial<Record<BrandingImage, File | null>>;
  reset: BrandingImage[];
}): Promise<any> => {
  const fd = new FormData();
  fd.append("appName", input.appName);
  fd.append("shortName", input.shortName);
  fd.append("description", input.description);
  (Object.keys(input.files) as BrandingImage[]).forEach((k) => {
    const f = input.files[k];
    if (f) fd.append(k, f);
  });
  if (input.reset.length) fd.append("reset", input.reset.join(","));
  const res = await authenticatedFileUpload<any>("/api/v1/branding", fd, "PUT");
  // let the dashboard server drop its cached copy so the change shows right away
  await fetch("/brand-refresh", { method: "POST" }).catch(() => undefined);
  return res;
};
