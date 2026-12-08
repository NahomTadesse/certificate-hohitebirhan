// Branding - name and images. Where each value comes from, first match wins:
//   1. Settings → Branding in the dashboard (saved in the backend, GET /api/v1/branding)
//   2. Environment variables on the dashboard server:
//        APP_NAME, APP_SHORT_NAME, APP_DESCRIPTION, APP_LOGO_URL, APP_FAVICON_URL, APP_APPLE_ICON_URL
//   3. The files in /public/brand-default and the built-in name
// Everything is read on the server at request time (cached ~1 minute), so no rebuild is needed.

export interface Branding {
  name: string;
  shortName: string;
  description: string;
  /** changes whenever the branding is saved - used to refresh cached images */
  version: string;
}

export type BrandAsset = "logo" | "favicon" | "apple-icon";

export const DEFAULT_NAME = "Hohite Birhan Certificates";

export const DEFAULT_ASSETS: Record<BrandAsset, string> = {
  logo: "/brand-default/logo.png",
  favicon: "/brand-default/favicon.ico",
  "apple-icon": "/brand-default/apple-icon.png",
};

const ASSET_ENV: Record<BrandAsset, string> = {
  logo: "APP_LOGO_URL",
  favicon: "APP_FAVICON_URL",
  "apple-icon": "APP_APPLE_ICON_URL",
};

const ASSET_FIELD: Record<BrandAsset, "logoUrl" | "faviconUrl" | "appleIconUrl"> = {
  logo: "logoUrl",
  favicon: "faviconUrl",
  "apple-icon": "appleIconUrl",
};

/** Stable addresses the pages use; /brand/[asset] forwards to the real image. */
export const BRAND_URLS: Record<BrandAsset, string> = {
  logo: "/brand/logo",
  favicon: "/brand/favicon",
  "apple-icon": "/brand/apple-icon",
};

/** Same backend as the API proxy (src/app/api/[...path]/route.ts). */
export const API_BASE = (process.env.API_BASE || "https://certificate-api.hohitebirhan.com").replace(/\/+$/, "");

interface SavedBranding {
  appName?: string | null;
  shortName?: string | null;
  description?: string | null;
  logoUrl?: string | null;
  faviconUrl?: string | null;
  appleIconUrl?: string | null;
  updatedAt?: string | null;
}

const clean = (v?: string | null) => (v || "").trim();
const safeUrl = (u: string) => /^https?:\/\//i.test(u) || (u.startsWith("/") && !u.startsWith("//"));

/** Server only: branding saved from the dashboard (empty object if the API is unreachable). */
const fetchSaved = async (): Promise<SavedBranding> => {
  try {
    const res = await fetch(`${API_BASE}/api/v1/branding`, { next: { revalidate: 60, tags: ["branding"] } });
    if (!res.ok) return {};
    const body = await res.json();
    return (body?.data ?? {}) as SavedBranding;
  } catch {
    return {};
  }
};

/** Server only: current branding text. */
export const getBranding = async (): Promise<Branding> => {
  const saved = await fetchSaved();
  const name = clean(saved.appName) || clean(process.env.APP_NAME) || DEFAULT_NAME;
  return {
    name,
    shortName: clean(saved.shortName) || clean(process.env.APP_SHORT_NAME) || name,
    description:
      clean(saved.description) || clean(process.env.APP_DESCRIPTION) || `${name} - church records and certificates`,
    version: clean(saved.updatedAt) || "0",
  };
};

/** Server only: where a brand image really lives. */
export const getBrandAssetUrl = async (asset: BrandAsset): Promise<string> => {
  const saved = clean((await fetchSaved())[ASSET_FIELD[asset]]);
  // images uploaded in the dashboard are stored by the backend (/api/files/branding/...)
  if (saved && saved.startsWith("/api/files/")) return `${API_BASE}${saved}`;
  const configured = clean(process.env[ASSET_ENV[asset]]);
  if (configured && safeUrl(configured)) return configured;
  return DEFAULT_ASSETS[asset];
};
