import { NextRequest, NextResponse } from "next/server"
import { getSales, recordSale, getInventory, updateItem, StoreSale } from "@/lib/db"
import { getSessionUserId, generateId } from "@/lib/auth"

function getUserId(req: NextRequest): string | null {
    const token = req.cookies.get("omnisight_session")?.value
    if (!token) return null
    return getSessionUserId(token) ?? null
}

const HOURS = ["9AM","10AM","11AM","12PM","1PM","2PM","3PM","4PM","5PM","6PM","7PM","8PM"]

function buildHourlyChart(sales: StoreSale[]) {
    const map = new Map<string, { sales: number; revenue: number }>()
    HOURS.forEach((h) => map.set(h, { sales: 0, revenue: 0 }))

    for (const s of sales) {
        const h = new Date(s.soldAt).getHours()
        let label = `${h <= 12 ? h : h - 12}${h < 12 ? "AM" : "PM"}`
        if (h < 9)  label = "9AM"
        if (h >= 20) label = "8PM"
        const entry = map.get(label) ?? { sales: 0, revenue: 0 }
        entry.sales   += s.quantity
        entry.revenue += s.revenue
        map.set(label, entry)
    }

    return HOURS.map((h) => ({ hour: h, ...map.get(h)! }))
}

// GET /api/sales?today=true
export async function GET(req: NextRequest) {
    const userId = getUserId(req)
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    try {
        const { searchParams } = new URL(req.url)
        const todayOnly = searchParams.get("today") === "true"
        const sales = await getSales(userId, todayOnly)

        const totalRevenue = sales.reduce((s, x) => s + x.revenue, 0)
        const totalProfit  = sales.reduce((s, x) => s + x.profit,  0)
        const totalUnits   = sales.reduce((s, x) => s + x.quantity, 0)

        // For hourly chart always use today's sales regardless of todayOnly flag
        const todayStr   = new Date().toISOString().split("T")[0]
        const todaySales = todayOnly
            ? sales
            : sales.filter((s) => s.soldAt.startsWith(todayStr))
        const hourlyChart = buildHourlyChart(todaySales)

        return NextResponse.json({
            sales: sales,
            totalRevenue,
            totalProfit,
            totalUnits,
            hourlyChart,
        })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 })
    }
}

// POST /api/sales — record a sale, decrement inventory atomically
export async function POST(req: NextRequest) {
    const userId = getUserId(req)
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    try {
        const { itemId, quantity } = await req.json()
        if (!itemId || !quantity)
            return NextResponse.json({ error: "itemId and quantity required" }, { status: 400 })

        const qty   = Number(quantity)
        const items = await getInventory(userId)
        const item  = items.find((i) => i.itemId === itemId)

        if (!item) return NextResponse.json({ error: "Item not found" }, { status: 404 })
        if (item.currentStock < qty)
            return NextResponse.json({ error: `Insufficient stock (only ${item.currentStock} available)` }, { status: 422 })

        // Decrement stock in DynamoDB
        const newStock = item.currentStock - qty
        await updateItem(userId, itemId, { currentStock: newStock })

        // Record sale
        const revenue = item.sellingPrice * qty
        const profit  = (item.sellingPrice - item.costPrice) * qty
        const sale: StoreSale = {
            userId,
            saleId:       generateId(),
            itemId:       item.itemId,
            itemName:     item.name,
            quantity:     qty,
            sellingPrice: item.sellingPrice,
            costPrice:    item.costPrice,
            revenue,
            profit,
            soldAt:       new Date().toISOString(),
        }

        await recordSale(sale)

        return NextResponse.json({ sale, updatedStock: newStock }, { status: 201 })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 })
    }
}
