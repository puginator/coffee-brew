import { NextResponse } from "next/server";
import { convexAuthNextjsProxy } from "@/lib/convexAuth";

// Every page is public; the proxy only keeps the session fresh. Pages gate their own editing.
export default process.env.NEXT_PUBLIC_CONVEX_URL ? convexAuthNextjsProxy() : () => NextResponse.next();

export const config = {
  // Keep /auth out: those handlers set their own cookies.
  matcher: ["/((?!auth(?:/|$)|_next/static|_next/image|favicon.ico|assets/).*)"],
};
