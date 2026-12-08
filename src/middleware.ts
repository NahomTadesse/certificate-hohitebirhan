import { NextRequest, NextResponse } from "next/server";

// Pages anyone can open without signing in.
const PUBLIC_PAGES = ["/", "/login"];

/** True if the JWT in the cookie is present and not expired (signature is checked by the API). */
const hasLiveToken = (token?: string) => {
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp !== "number" || payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
};

/**
 * Sends anyone who is not signed in to the login page before any dashboard page loads,
 * instead of showing the page shell and failing on the first API call.
 */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (PUBLIC_PAGES.includes(pathname)) return NextResponse.next();

  const signedIn =
    hasLiveToken(req.cookies.get("accessTokendash")?.value) || !!req.cookies.get("refreshTokendash")?.value;
  if (signedIn) {
    // temporary password / missing email or phone: only the setup page until it is done
    if (req.cookies.get("account_setup")?.value && pathname !== "/account-setup") {
      const setup = req.nextUrl.clone();
      setup.pathname = "/account-setup";
      setup.search = `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(setup);
    }
    return NextResponse.next();
  }

  const login = req.nextUrl.clone();
  login.pathname = "/login";
  login.search = `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(login);
}

// Run on pages only: not on the API proxy, brand images, Next.js assets or files with an extension.
export const config = {
  matcher: ["/((?!api|brand|_next/static|_next/image|.*\\..*).*)"],
};
