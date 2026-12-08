// Branding - name and images - read from environment variables at request time (server side),
// so a deployment can change them without a code change or rebuild:
//
//   APP_NAME          full name, shown in the header, login page and browser tab
//   APP_SHORT_NAME    short name (optional, defaults to APP_NAME)
//   APP_DESCRIPTION   browser / search description
//   APP_LOGO_URL      logo shown in the header, login page and ID cards
//   APP_FAVICON_URL   browser tab icon (.ico, .png or .svg)
//   APP_APPLE_ICON_URL  home-screen icon on phones (180x180 PNG)
//
// The image URLs can be absolute (https://...) or a path under /public (e.g. /brand/my-logo.png).
// When unset, the files in /public/brand-default are used - replacing those files also works.

export interface Branding {
  name: string;
  shortName: string;
  description: string;
}

export type BrandAsset = "logo" | "favicon" | "apple-icon";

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

const clean = (v?: string) => (v || "").trim();

/** Server only: current branding text. */
export const getBranding = (): Branding => {
  const name = clean(process.env.APP_NAME) || "Hohite Birhan Certificates";
  return {
    name,
    shortName: clean(process.env.APP_SHORT_NAME) || name,
    description: clean(process.env.APP_DESCRIPTION) || `${name} - church records and certificates`,
  };
};

/** Server only: where a brand image really lives (configured URL or the default file). */
export const getBrandAssetUrl = (asset: BrandAsset): string => {
  const configured = clean(process.env[ASSET_ENV[asset]]);
  // only http(s) URLs or same-site paths - never javascript:, data: etc.
  if (configured && (/^https?:\/\//i.test(configured) || (configured.startsWith("/") && !configured.startsWith("//")))) {
    return configured;
  }
  return DEFAULT_ASSETS[asset];
};

/** Stable addresses the pages use; /brand/[asset] forwards to the configured image. */
export const BRAND_URLS: Record<BrandAsset, string> = {
  logo: "/brand/logo",
  favicon: "/brand/favicon",
  "apple-icon": "/brand/apple-icon",
};
