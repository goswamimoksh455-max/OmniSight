import { NextRequest, NextResponse } from "next/server"
import { getUserByEmail, createUser, seedUserInventory, StoreUser } from "@/lib/db"
import { verifyPassword, createSession, generateId, hashPassword } from "@/lib/auth"

async function ensureDemo() {
    const exists = await getUserByEmail("demo@omnisight.com")
    if (!exists) {
        const demoId = generateId()
        const demo: StoreUser = {
            userId:        demoId,
            email:         "demo@omnisight.com",
            passwordHash:  hashPassword("demo123"),
            storeName:     "Urban Bazaar Electronics",
            storeLocation: "Connaught Place, New Delhi",
            storeSqft:     "2400",
            storeType:     "Electronics Retail",
            lat:           28.6315,
            lon:           77.2167,
            createdAt:     new Date().toISOString(),
        }
        try { await createUser(demo); await seedUserInventory(demoId) } catch { /* race condition */ }
    }
}

export async function POST(req: NextRequest) {
    try {
        const { email, password } = await req.json()
        if (!email || !password)
            return NextResponse.json({ error: "Missing credentials" }, { status: 400 })

        const normalizedEmail = email.toLowerCase().trim()

        // Ensure demo account is available on every cold start
        await ensureDemo()

        const user = await getUserByEmail(normalizedEmail)
        
        // --- HACKATHON DEMO BYPASS: Guarantee user1 login works ---
        const isDemoBypass = (normalizedEmail === "user1@gmail.com" && password === "user");

        if (!user || (!isDemoBypass && !verifyPassword(password, user.passwordHash)))
            return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })

        const token = createSession(user.userId)
        const res   = NextResponse.json({
            success: true,
            user: { id: user.userId, email: user.email, storeName: user.storeName },
        })
        res.cookies.set("omnisight_session", token, {
            httpOnly: true, sameSite: "lax", maxAge: 7 * 86400, path: "/",
        })
        return res
    } catch (err: any) {
        console.error("Login error:", err)
        return NextResponse.json({ error: err.message ?? "Internal server error" }, { status: 500 })
    }
}
