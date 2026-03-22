// lib/db.ts
// Dual-mode data access layer:
//   - DynamoDB when AWS_ACCESS_KEY_ID is configured + @aws-sdk is installed
//   - In-memory fallback otherwise (zero config, perfect for local dev/demo)

import { inventory as seedInventory, competitors as seedCompetitors } from "./data"
import crypto from "crypto"

// ── Types ──────────────────────────────────────────────────────────────────
export interface StoreUser {
    userId:        string
    email:         string
    passwordHash:  string
    storeName:     string
    storeLocation: string
    storeSqft:     string
    storeType:     string
    lat:           number
    lon:           number
    createdAt:     string
}

export interface StoreItem {
    userId:             string
    itemId:             string
    name:               string
    category:           string
    sku:                string
    currentStock:       number
    minStock:           number
    maxStock:           number
    costPrice:          number
    sellingPrice:       number
    dailySalesVelocity: number
    weeklyTrend:        "up" | "down" | "stable"
    supplier:           string
    lastRestocked:      string
    createdAt:          string
    updatedAt:          string
}

export interface StoreSale {
    userId:       string
    saleId:       string
    itemId:       string
    itemName:     string
    quantity:     number
    sellingPrice: number
    costPrice:    number
    revenue:      number
    profit:       number
    soldAt:       string
}

export function daysOfSupply(item: StoreItem): number {
    if (!item.dailySalesVelocity) return 999
    return Math.floor(item.currentStock / item.dailySalesVelocity)
}

// ═══════════════════════════════════════════════════════════════════════════
//  IN-MEMORY FALLBACK (always available, survives hot-reload via global)
// ═══════════════════════════════════════════════════════════════════════════
declare global {
    // eslint-disable-next-line no-var
    var __omniMem: {
        users:     Map<string, StoreUser>
        byEmail:   Map<string, string>          // email → userId
        inventory: Map<string, StoreItem[]>     // userId → items
        sales:     Map<string, StoreSale[]>     // userId → sales
    } | undefined
}
if (!global.__omniMem) {
    global.__omniMem = {
        users:     new Map(),
        byEmail:   new Map(),
        inventory: new Map(),
        sales:     new Map(),
    }
}
const mem = global.__omniMem!

// ── Detect DynamoDB availability ───────────────────────────────────────────
function dynEnabled(): boolean {
    return !!(
        process.env.AWS_ACCESS_KEY_ID &&
        process.env.AWS_ACCESS_KEY_ID !== "YOUR_AWS_ACCESS_KEY_ID" &&
        process.env.AWS_SECRET_ACCESS_KEY &&
        process.env.AWS_SECRET_ACCESS_KEY !== "YOUR_AWS_SECRET_ACCESS_KEY"
    )
}

// ── Lazy DynamoDB loader (avoids crash if @aws-sdk not yet installed) ──────
let _dynModule: any = null
async function getDyn() {
    if (!dynEnabled()) return null
    if (_dynModule) return _dynModule
    try {
        const { dynamoDoc, TABLES, ensureTables } = await import("./dynamo")
        const {
            PutCommand, GetCommand, QueryCommand,
            UpdateCommand, DeleteCommand, ScanCommand,
        } = await import("@aws-sdk/lib-dynamodb")
        await ensureTables()
        _dynModule = { dynamoDoc, TABLES, PutCommand, GetCommand, QueryCommand, UpdateCommand, DeleteCommand, ScanCommand }
        console.log("[OmniSight] DynamoDB connected ✓")
        return _dynModule
    } catch (e: any) {
        console.warn("[OmniSight] DynamoDB unavailable, using in-memory store:", e.message)
        return null
    }
}

// ═══════════════════════════════════════════════════════════════════════════
//  USERS
// ═══════════════════════════════════════════════════════════════════════════

export async function createUser(user: StoreUser): Promise<void> {
    const dyn = await getDyn()
    if (dyn) {
        await dyn.dynamoDoc.send(new dyn.PutCommand({
            TableName: dyn.TABLES.users,
            Item: { ...user, pk: user.userId },
            ConditionExpression: "attribute_not_exists(userId)",
        }))
    }
    // Always keep in-memory copy (fast reads for session)
    mem.users.set(user.userId, user)
    mem.byEmail.set(user.email, user.userId)
}

export async function getUserById(userId: string): Promise<StoreUser | null> {
    // Try memory first (fast path)
    const cached = mem.users.get(userId)
    if (cached) return cached

    const dyn = await getDyn()
    if (!dyn) return null

    const res = await dyn.dynamoDoc.send(new dyn.GetCommand({
        TableName: dyn.TABLES.users,
        Key: { userId },
    }))
    const user = res.Item as StoreUser ?? null
    if (user) { mem.users.set(userId, user); mem.byEmail.set(user.email, userId) }
    return user
}

export async function getUserByEmail(email: string): Promise<StoreUser | null> {
    // Memory first
    const uid = mem.byEmail.get(email)
    if (uid) return mem.users.get(uid) ?? null

    const dyn = await getDyn()
    if (!dyn) return null

    const res = await dyn.dynamoDoc.send(new dyn.ScanCommand({
        TableName: dyn.TABLES.users,
        FilterExpression: "email = :e",
        ExpressionAttributeValues: { ":e": email },
    }))
    const user = (res.Items?.[0] as StoreUser) ?? null
    if (user) { mem.users.set(user.userId, user); mem.byEmail.set(email, user.userId) }
    return user
}

// ═══════════════════════════════════════════════════════════════════════════
//  INVENTORY
// ═══════════════════════════════════════════════════════════════════════════

export async function getInventory(userId: string): Promise<StoreItem[]> {
    const dyn = await getDyn()
    if (dyn) {
        const res = await dyn.dynamoDoc.send(new dyn.QueryCommand({
            TableName: dyn.TABLES.inventory,
            KeyConditionExpression: "userId = :u",
            ExpressionAttributeValues: { ":u": userId },
        }))
        return (res.Items ?? []) as StoreItem[]
    }
    return mem.inventory.get(userId) ?? []
}

export async function putItem(item: StoreItem): Promise<void> {
    const dyn = await getDyn()
    if (dyn) {
        await dyn.dynamoDoc.send(new dyn.PutCommand({ TableName: dyn.TABLES.inventory, Item: { ...item, ItemId: item.itemId } }))
    }
    const list = mem.inventory.get(item.userId) ?? []
    const idx  = list.findIndex(i => i.itemId === item.itemId)
    if (idx >= 0) list[idx] = item; else list.push(item)
    mem.inventory.set(item.userId, list)
}

export async function updateItem(
    userId: string,
    itemId: string,
    fields: Partial<Omit<StoreItem, "userId" | "itemId">>
): Promise<StoreItem | null> {
    const now = new Date().toISOString()
    const updates = { ...fields, updatedAt: now }

    const dyn = await getDyn()
    if (dyn) {
        const setExprs:  string[] = []
        const names:  Record<string, string> = {}
        const values: Record<string, any>    = {}
        for (const [k, v] of Object.entries(updates)) {
            setExprs.push(`#f${k} = :${k}`)
            names[`#f${k}`] = k
            values[`:${k}`] = v
        }
        try {
            const res = await dyn.dynamoDoc.send(new dyn.UpdateCommand({
                TableName: dyn.TABLES.inventory,
                Key: { userId, ItemId: itemId },
                UpdateExpression:          `SET ${setExprs.join(", ")}`,
                ExpressionAttributeNames:  names,
                ExpressionAttributeValues: values,
                ReturnValues:              "ALL_NEW",
                ConditionExpression:       "attribute_exists(userId)",
            }))
            const updated = res.Attributes as StoreItem
            // Sync to memory
            const list = mem.inventory.get(userId) ?? []
            const idx  = list.findIndex(i => i.itemId === itemId)
            if (idx >= 0) list[idx] = updated
            mem.inventory.set(userId, list)
            return updated
        } catch (e: any) {
            if (e.name === "ConditionalCheckFailedException") return null
            throw e
        }
    }

    // In-memory update
    const list = mem.inventory.get(userId) ?? []
    const idx  = list.findIndex(i => i.itemId === itemId)
    if (idx < 0) return null
    list[idx] = { ...list[idx], ...updates }
    mem.inventory.set(userId, list)
    return list[idx]
}

export async function deleteItem(userId: string, itemId: string): Promise<void> {
    const dyn = await getDyn()
    if (dyn) {
        await dyn.dynamoDoc.send(new dyn.DeleteCommand({
            TableName: dyn.TABLES.inventory,
            Key: { userId, ItemId: itemId },
        }))
    }
    const list = mem.inventory.get(userId) ?? []
    mem.inventory.set(userId, list.filter(i => i.itemId !== itemId))
}

export async function seedUserInventory(userId: string): Promise<void> {
    const now   = new Date().toISOString()
    const items: StoreItem[] = seedInventory.map(s => ({
        userId,
        itemId:             s.id,
        name:               s.name,
        category:           s.category,
        sku:                s.id,
        currentStock:       s.currentStock,
        minStock:           Math.ceil(s.dailySalesVelocity * 2),
        maxStock:           s.maxStock,
        costPrice:          Math.round(s.basePrice * (1 - s.margin)),
        sellingPrice:       s.currentPrice,
        dailySalesVelocity: s.dailySalesVelocity,
        weeklyTrend:        s.weeklyTrend,
        supplier:           s.supplier,
        lastRestocked:      s.lastRestocked,
        createdAt:          now,
        updatedAt:          now,
    }))

    const dyn = await getDyn()
    if (dyn) {
        await Promise.all(items.map(item =>
            dyn.dynamoDoc.send(new dyn.PutCommand({ TableName: dyn.TABLES.inventory, Item: { ...item, ItemId: item.itemId } }))
        ))
    }
    mem.inventory.set(userId, items)
    mem.sales.set(userId, [])
}

// ═══════════════════════════════════════════════════════════════════════════
//  SALES
// ═══════════════════════════════════════════════════════════════════════════

export async function recordSale(sale: StoreSale): Promise<void> {
    const dyn = await getDyn()
    if (dyn) {
        await dyn.dynamoDoc.send(new dyn.PutCommand({ TableName: dyn.TABLES.sales, Item: { ...sale, SaleId: sale.saleId } }))
    }
    const list = mem.sales.get(sale.userId) ?? []
    list.push(sale)
    mem.sales.set(sale.userId, list)
}

export async function getSales(userId: string, todayOnly = false): Promise<StoreSale[]> {
    let sales: StoreSale[]

    const dyn = await getDyn()
    if (dyn) {
        const params: any = {
            TableName: dyn.TABLES.sales,
            KeyConditionExpression: "userId = :u",
            ExpressionAttributeValues: { ":u": userId },
            ScanIndexForward: false,
        }
        if (todayOnly) {
            const today = new Date().toISOString().split("T")[0]
            params.FilterExpression = "begins_with(soldAt, :today)"
            params.ExpressionAttributeValues[":today"] = today
        }
        const res = await dyn.dynamoDoc.send(new dyn.QueryCommand(params))
        sales = (res.Items ?? []) as StoreSale[]
    } else {
        sales = mem.sales.get(userId) ?? []
        if (todayOnly) {
            const today = new Date().toISOString().split("T")[0]
            sales = sales.filter(s => s.soldAt.startsWith(today))
        }
        sales = [...sales].reverse()
    }

    return sales
}
