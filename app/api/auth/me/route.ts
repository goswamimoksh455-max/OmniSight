import { NextRequest, NextResponse } from "next/server"
import { getUserById } from "@/lib/db"
import { getSessionUserId } from "@/lib/auth"

export async function GET(req: NextRequest) {
    const token = req.cookies.get("omnisight_session")?.value
    if (!token) return NextResponse.json({ error: "Not authenticated" }, { status: 401 })

    const userId = getSessionUserId(token)
    if (!userId) return NextResponse.json({ error: "Session expired" }, { status: 401 })

    try {
        const user = await getUserById(userId)
        if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })

        return NextResponse.json({
            id:            user.userId,
            email:         user.email,
            storeName:     user.storeName,
            storeLocation: user.storeLocation,
            storeSqft:     user.storeSqft,
            storeType:     user.storeType,
            lat:           user.lat,
            lon:           user.lon,
        })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 })
    }
}
