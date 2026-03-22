import { NextRequest, NextResponse } from "next/server"
import { getUserByEmail, createUser, seedUserInventory, StoreUser } from "@/lib/db"
import { hashPassword, createSession, generateId, verifyPassword } from "@/lib/auth"

export async function POST(req: NextRequest) {
    try {
        const { email, password, storeName, storeLocation, storeSqft, storeType } =
            await req.json()

        if (!email || !password || !storeName)
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 })

        const normalizedEmail = email.toLowerCase().trim()

        const existing = await getUserByEmail(normalizedEmail)
        if (existing)
            return NextResponse.json({ error: "Email already registered" }, { status: 409 })

        const userId = generateId()
        const user: StoreUser = {
            userId,
            email:         normalizedEmail,
            passwordHash:  hashPassword(password),
            storeName:     storeName.trim(),
            storeLocation: storeLocation?.trim() || "New Delhi",
            storeSqft:     String(storeSqft || "2000"),
            storeType:     storeType || "Electronics Retail",
            lat:           28.6315,
            lon:           77.2167,
            createdAt:     new Date().toISOString(),
        }

        await createUser(user)
        await seedUserInventory(userId)

        // Ensure demo account exists
        const demoExists = await getUserByEmail("demo@omnisight.com")
        if (!demoExists) {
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
            try { await createUser(demo); await seedUserInventory(demoId) } catch { /* already exists */ }
        }

        const token = createSession(userId)
        const res   = NextResponse.json({ success: true, user: { id: userId, email: normalizedEmail, storeName } })
        res.cookies.set("omnisight_session", token, { httpOnly: true, sameSite: "lax", maxAge: 7 * 86400, path: "/" })
        return res
    } catch (err: any) {
        console.error("Register error:", err)
        return NextResponse.json({ error: err.message ?? "Internal server error" }, { status: 500 })
    }
}
