import { NextResponse, type NextRequest } from "next/server";
import { isOperisDemoMode } from "@/lib/demo/mode";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  if (isOperisDemoMode()) {
    const { pathname } = request.nextUrl;
    if (pathname === "/" || pathname === "/login") {
      const url = request.nextUrl.clone();
      url.pathname = "/voice";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|openwakeword/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ppn|pv|mjs|wasm|onnx)$).*)",
  ],
};
