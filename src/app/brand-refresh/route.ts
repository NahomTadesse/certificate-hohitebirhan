import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";

export const dynamic = "force-dynamic";

/** Called after Settings → Branding is saved, so the new name/logo show without waiting for the cache. */
export async function POST() {
  revalidateTag("branding", { expire: 0 }); // expire now: the next page load fetches the new branding
  return NextResponse.json({ success: true });
}
