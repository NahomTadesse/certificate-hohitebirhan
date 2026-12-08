import { NextRequest, NextResponse } from "next/server";
import { BrandAsset, DEFAULT_ASSETS, getBrandAssetUrl } from "@/config/branding";

export const dynamic = "force-dynamic";

/** GET /brand/logo | /brand/favicon | /brand/apple-icon → the current image (dashboard setting, env, or default). */
export async function GET(req: NextRequest, ctx: { params: Promise<{ asset: string }> }) {
  const { asset } = await ctx.params;
  if (!(asset in DEFAULT_ASSETS)) {
    return NextResponse.json({ error: "Unknown brand asset" }, { status: 404 });
  }
  const target = await getBrandAssetUrl(asset as BrandAsset);
  const res = NextResponse.redirect(new URL(target, req.url), 302);
  // short cache; pages add ?v=<last saved> so a new logo shows immediately
  res.headers.set("Cache-Control", "public, max-age=60");
  return res;
}
