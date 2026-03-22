// middleware.ts
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const PUBLIC_PAGES = ["/login", "/register"]
const PUBLIC_API   = ["/api/auth/login", "/api/auth/register", "/api/forecast"]

export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl
    const session = request.cookies.get("omnisight_session")?.value

    // Always allow public API + static files
    if (PUBLIC_API.some((p) => pathname.startsWith(p))) return NextResponse.next()
    if (pathname.startsWith("/_next")) return NextResponse.next()
    if (pathname.startsWith("/favicon")) return NextResponse.next()

    // Auth pages: redirect to home if already logged in
    if (PUBLIC_PAGES.some((p) => pathname === p)) {
        if (session) return NextResponse.redirect(new URL("/", request.url))
        return NextResponse.next()
    }

    // All other pages need auth
    if (!session) {
        return NextResponse.redirect(new URL("/login", request.url))
    }

    return NextResponse.next()
}

export const config = {
    matcher: ["/((?!_next|public).*)"],
}
