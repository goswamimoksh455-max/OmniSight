// app/api/seed/route.ts
// SECRET one-time seed endpoint — seeds demo@omnisight.com with rich data
// Hit: https://your-amplify-url.com/api/seed?secret=omnisight-seed-2026

import { NextRequest, NextResponse } from "next/server"
import { createUser, seedUserInventory, getUserByEmail, recordSale, getInventory } from "@/lib/db"
import { hashPassword, generateId } from "@/lib/auth"
import type { StoreUser, StoreSale } from "@/lib/db"

const SEED_SECRET = "omnisight-seed-2026"
const DEMO_USER_ID = "DEMO-USER-999"

function hoursAgo(h: number): string {
    const d = new Date()
    d.setHours(d.getHours() - h, Math.floor(Math.random() * 59), Math.floor(Math.random() * 59))
    return d.toISOString()
}

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url)
    if (searchParams.get("secret") !== SEED_SECRET) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const log: string[] = []

    try {
        // 1. Create (or overwrite) demo user
        const demoUser: StoreUser = {
            userId:        DEMO_USER_ID,
            email:         "demo@omnisight.com",
            passwordHash:  hashPassword("demo123"),
            storeName:     "NovaTech Electronics",
            storeLocation: "Connaught Place, New Delhi",
            storeSqft:     "3200",
            storeType:     "Electronics & Lifestyle Retail",
            lat:           28.6315,
            lon:           77.2167,
            createdAt:     new Date().toISOString(),
        }
        await createUser(demoUser).catch(() => { /* already exists — fine */ })
        log.push("✅ Demo user created/verified")

        // 2. Seed full inventory (uses lib/db seedUserInventory + extras)
        await seedUserInventory(DEMO_USER_ID)
        log.push("✅ Inventory seeded (18 items)")

        // 3. Add 30 sales spread across today for a beautiful revenue curve
        const items = await getInventory(DEMO_USER_ID)
        if (items.length === 0) {
            return NextResponse.json({ error: "Inventory empty after seeding — check DynamoDB connection" }, { status: 500 })
        }

        const pick = (idx: number) => items[idx % items.length]

        const saleDefs = [
            { idx: 1, qty: 3, h: 7 }, { idx: 3, qty: 2, h: 7 }, { idx: 0, qty: 4, h: 6 },
            { idx: 2, qty: 2, h: 6 }, { idx: 5, qty: 1, h: 6 }, { idx: 4, qty: 1, h: 5 },
            { idx: 0, qty: 1, h: 5 }, { idx: 1, qty: 5, h: 4 }, { idx: 3, qty: 3, h: 4 },
            { idx: 6, qty: 3, h: 4 }, { idx: 7, qty: 1, h: 4 }, { idx: 8, qty: 1, h: 3 },
            { idx: 1, qty: 4, h: 3 }, { idx: 2, qty: 2, h: 3 }, { idx: 9, qty: 1, h: 3 },
            { idx: 0, qty: 4, h: 2 }, { idx: 5, qty: 3, h: 2 }, { idx: 3, qty: 2, h: 2 },
            { idx: 1, qty: 2, h: 2 }, { idx: 4, qty: 1, h: 2 }, { idx: 0, qty: 1, h: 1 },
            { idx: 1, qty: 6, h: 1 }, { idx: 3, qty: 4, h: 1 }, { idx: 6, qty: 1, h: 1 },
            { idx: 2, qty: 1, h: 1 }, { idx: 5, qty: 1, h: 1 }, { idx: 0, qty: 3, h: 0 },
            { idx: 1, qty: 3, h: 0 }, { idx: 3, qty: 2, h: 0 }, { idx: 2, qty: 2, h: 0 },
        ]

        let totalRevenue = 0, totalProfit = 0
        for (const s of saleDefs) {
            const item = pick(s.idx)
            const saleId = generateId()
            const sale: StoreSale = {
                userId:       DEMO_USER_ID,
                saleId,
                itemId:       item.itemId,
                itemName:     item.name,
                quantity:     s.qty,
                sellingPrice: item.sellingPrice,
                costPrice:    item.costPrice,
                revenue:      item.sellingPrice * s.qty,
                profit:       (item.sellingPrice - item.costPrice) * s.qty,
                soldAt:       hoursAgo(s.h),
            }
            await recordSale(sale)
            totalRevenue += sale.revenue
            totalProfit  += sale.profit
        }
        log.push(`✅ 30 sales recorded — Revenue: ₹${totalRevenue.toLocaleString("en-IN")}, Profit: ₹${totalProfit.toLocaleString("en-IN")}`)

        return NextResponse.json({
            success: true,
            message: "🎉 Demo data seeded successfully!",
            login: { email: "demo@omnisight.com", password: "demo123" },
            log,
        })

    } catch (err: any) {
        return NextResponse.json({ error: err.message, log }, { status: 500 })
    }
}
