import { NextRequest, NextResponse } from "next/server"
import {
    getInventory,
    putItem,
    updateItem,
    deleteItem,
    daysOfSupply,
    StoreItem,
} from "@/lib/db"
import { getSessionUserId, generateId } from "@/lib/auth"

function getUserId(req: NextRequest): string | null {
    const token = req.cookies.get("omnisight_session")?.value
    if (!token) return null
    return getSessionUserId(token) ?? null
}

function withDays(item: StoreItem) {
    return { ...item, daysOfSupply: daysOfSupply(item) }
}

// GET /api/inventory
export async function GET(req: NextRequest) {
    const userId = getUserId(req)
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    try {
        const items = await getInventory(userId)
        return NextResponse.json({ items: items.map(withDays) })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 })
    }
}

// POST /api/inventory — add new item
export async function POST(req: NextRequest) {
    const userId = getUserId(req)
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    try {
        const body = await req.json()
        const { name, category, sku, currentStock, minStock, maxStock, costPrice, sellingPrice, supplier } = body

        if (!name || !sellingPrice)
            return NextResponse.json({ error: "Name and selling price are required" }, { status: 400 })

        const now = new Date().toISOString()
        const item: StoreItem = {
            userId,
            itemId:             generateId(),
            name:               name.trim(),
            category:           category?.trim() || "General",
            sku:                sku?.trim() || `SKU-${generateId()}`,
            currentStock:       Number(currentStock) || 0,
            minStock:           Number(minStock) || 5,
            maxStock:           Number(maxStock) || 100,
            costPrice:          Number(costPrice) || 0,
            sellingPrice:       Number(sellingPrice),
            dailySalesVelocity: 0,
            weeklyTrend:        "stable",
            supplier:           supplier?.trim() || "",
            lastRestocked:      now.split("T")[0],
            createdAt:          now,
            updatedAt:          now,
        }

        await putItem(item)
        return NextResponse.json({ item: withDays(item) }, { status: 201 })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 })
    }
}

// PUT /api/inventory — update item
export async function PUT(req: NextRequest) {
    const userId = getUserId(req)
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    try {
        const { id, itemId: bodyItemId, ...updates } = await req.json()
        const itemId = id ?? bodyItemId
        if (!itemId) return NextResponse.json({ error: "itemId required" }, { status: 400 })

        const updated = await updateItem(userId, itemId, updates)
        if (!updated) return NextResponse.json({ error: "Item not found" }, { status: 404 })

        return NextResponse.json({ item: withDays(updated) })
    } catch (err: any) {
        // ConditionalCheckFailed means item doesn't exist
        if (err.name === "ConditionalCheckFailedException")
            return NextResponse.json({ error: "Item not found" }, { status: 404 })
        return NextResponse.json({ error: err.message }, { status: 500 })
    }
}

// DELETE /api/inventory?id=<itemId>
export async function DELETE(req: NextRequest) {
    const userId = getUserId(req)
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    try {
        const { searchParams } = new URL(req.url)
        const itemId = searchParams.get("id")
        if (!itemId) return NextResponse.json({ error: "id required" }, { status: 400 })

        await deleteItem(userId, itemId)
        return NextResponse.json({ success: true })
    } catch (err: any) {
        return NextResponse.json({ error: err.message }, { status: 500 })
    }
}
