import { NextRequest, NextResponse } from "next/server";
import { BrandAsset, DEFAULT_ASSETS, getBrandAssetUrl } from "@/config/branding";

// Read the environment on every request, so changing APP_LOGO_URL etc. needs only a restart.
export const dynamic = "force-dynamic";

/** GET /brand/logo | /brand/favicon | /brand/apple-icon → the configured image. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ asset: string }> }) {
  const { asset } = await ctx.params;
  if (!(asset in DEFAULT_ASSETS)) {
    return NextResponse.json({ error: "Unknown brand asset" }, { status: 404 });
  }
  const target = getBrandAssetUrl(asset as BrandAsset);
  const res = NextResponse.redirect(new URL(target, req.url), 302);
  // short cache so a new logo shows up within minutes
  res.headers.set("Cache-Control", "public, max-age=300");
  return res;
}
