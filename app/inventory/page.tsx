"use client"

import { useState, useEffect, useCallback } from "react"

interface Item {
    id: string; name: string; category: string; sku: string
    currentStock: number; minStock: number; maxStock: number
    costPrice: number; sellingPrice: number; dailySalesVelocity: number
    weeklyTrend: string; supplier: string; daysOfSupply: number
}

const CATEGORIES = ["All", "Accessories", "Audio", "Bags", "Cables", "Peripherals", "Wearables", "General"]
const TREND_ICON = { up: "📈", down: "📉", stable: "➡️" } as Record<string, string>

const I = { width: "100%", border: "1px solid #374151", borderRadius: 9, background: "#0f172a", color: "#f9fafb", padding: "10px 12px", fontSize: 13, outline: "none", boxSizing: "border-box" as const }
const L = { display: "block" as const, fontSize: 11, fontWeight: 600, color: "#9ca3af", marginBottom: 5, textTransform: "uppercase" as const, letterSpacing: "0.05em" }

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
    return (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999, padding: 16 }}>
            <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 20, padding: 28, width: "100%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                    <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{title}</h3>
                    <button onClick={onClose} style={{ border: "none", background: "transparent", color: "#6b7280", fontSize: 20, cursor: "pointer", lineHeight: 1 }}>✕</button>
                </div>
                {children}
            </div>
        </div>
    )
}

function ItemForm({ initial, onSave, onCancel }: { initial?: Partial<Item>; onSave: (d: Partial<Item>) => void; onCancel: () => void }) {
    const [d, setD] = useState<Partial<Item>>({
        name: "", category: "General", sku: "", currentStock: 0, minStock: 5,
        maxStock: 100, costPrice: 0, sellingPrice: 0, supplier: "", ...initial,
    })
    const upd = (k: keyof Item, v: string | number) => setD((p) => ({ ...p, [k]: v }))
    const margin = d.sellingPrice && d.costPrice ? (((d.sellingPrice - d.costPrice) / d.sellingPrice) * 100).toFixed(1) : "—"

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div style={{ gridColumn: "1 / -1" }}>
                    <label style={L}>Item Name *</label>
                    <input style={I} value={d.name} onChange={(e) => upd("name", e.target.value)} placeholder="e.g. USB-C Fast Charger" />
                </div>
                <div>
                    <label style={L}>Category</label>
                    <select style={{ ...I, cursor: "pointer" }} value={d.category} onChange={(e) => upd("category", e.target.value)}>
                        {CATEGORIES.filter(c => c !== "All").map(c => <option key={c} value={c} style={{ background: "#111827" }}>{c}</option>)}
                    </select>
                </div>
                <div>
                    <label style={L}>SKU / Code</label>
                    <input style={I} value={d.sku} onChange={(e) => upd("sku", e.target.value)} placeholder="e.g. SKU-001" />
                </div>
                <div>
                    <label style={L}>Cost Price (₹) *</label>
                    <input style={I} type="number" value={d.costPrice} onChange={(e) => upd("costPrice", Number(e.target.value))} />
                </div>
                <div>
                    <label style={L}>Selling Price (₹) *</label>
                    <input style={I} type="number" value={d.sellingPrice} onChange={(e) => upd("sellingPrice", Number(e.target.value))} />
                </div>
                {d.sellingPrice && d.costPrice ? (
                    <div style={{ gridColumn: "1 / -1", background: Number(margin) > 0 ? "rgba(34,197,94,0.08)" : "rgba(244,63,94,0.08)", border: `1px solid ${Number(margin) > 0 ? "rgba(34,197,94,0.2)" : "rgba(244,63,94,0.2)"}`, borderRadius: 8, padding: "8px 12px", fontSize: 12, color: Number(margin) > 0 ? "#4ade80" : "#fb7185" }}>
                        Gross Margin: <strong>{margin}%</strong>
                    </div>
                ) : null}
                <div>
                    <label style={L}>Current Stock</label>
                    <input style={I} type="number" value={d.currentStock} onChange={(e) => upd("currentStock", Number(e.target.value))} />
                </div>
                <div>
                    <label style={L}>Min Stock Alert</label>
                    <input style={I} type="number" value={d.minStock} onChange={(e) => upd("minStock", Number(e.target.value))} />
                </div>
                <div>
                    <label style={L}>Max Stock</label>
                    <input style={I} type="number" value={d.maxStock} onChange={(e) => upd("maxStock", Number(e.target.value))} />
                </div>
                <div>
                    <label style={L}>Supplier</label>
                    <input style={I} value={d.supplier} onChange={(e) => upd("supplier", e.target.value)} placeholder="Supplier name" />
                </div>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                <button onClick={onCancel} style={{ flex: 1, borderRadius: 10, border: "1px solid #374151", background: "transparent", color: "#9ca3af", padding: "10px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
                <button onClick={() => { if (!d.name || !d.sellingPrice) return alert("Name and selling price are required"); onSave(d) }} style={{ flex: 2, borderRadius: 10, border: "none", background: "linear-gradient(90deg,#7c3aed,#0891b2)", color: "#fff", padding: "10px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Save Item</button>
            </div>
        </div>
    )
}

export default function InventoryPage() {
    const [items, setItems]           = useState<Item[]>([])
    const [loading, setLoading]       = useState(true)
    const [search, setSearch]         = useState("")
    const [cat, setCat]               = useState("All")
    const [sortKey, setSortKey]       = useState<keyof Item>("name")
    const [sortDir, setSortDir]       = useState<"asc" | "desc">("asc")
    const [showAdd, setShowAdd]       = useState(false)
    const [editItem, setEditItem]     = useState<Item | null>(null)
    const [deleteId, setDeleteId]     = useState<string | null>(null)
    const [saving, setSaving]         = useState(false)
    const [toast, setToast]           = useState("")

    const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 3000) }

    const load = useCallback(async () => {
        const res  = await fetch("/api/inventory")
        const data = await res.json()
        setItems(data.items ?? [])
        setLoading(false)
    }, [])

    useEffect(() => { load() }, [load])

    const filtered = items
        .filter((i) => cat === "All" || i.category === cat)
        .filter((i) => i.name.toLowerCase().includes(search.toLowerCase()) || i.sku.toLowerCase().includes(search.toLowerCase()))
        .sort((a, b) => {
            const va = a[sortKey] ?? 0; const vb = b[sortKey] ?? 0
            if (va < vb) return sortDir === "asc" ? -1 : 1
            if (va > vb) return sortDir === "asc" ? 1 : -1
            return 0
        })

    function toggleSort(k: keyof Item) {
        if (sortKey === k) setSortDir((d) => d === "asc" ? "desc" : "asc")
        else { setSortKey(k); setSortDir("asc") }
    }

    async function addItem(data: Partial<Item>) {
        setSaving(true)
        const res  = await fetch("/api/inventory", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
        const body = await res.json()
        if (!res.ok) { alert(body.error); setSaving(false); return }
        await load(); setShowAdd(false); setSaving(false); showToast("✅ Item added successfully")
    }

    async function updateItem(data: Partial<Item>) {
        setSaving(true)
        const res = await fetch("/api/inventory", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
        if (!res.ok) { alert("Failed to update"); setSaving(false); return }
        await load(); setEditItem(null); setSaving(false); showToast("✅ Item updated")
    }

    async function deleteItem(id: string) {
        await fetch(`/api/inventory?id=${id}`, { method: "DELETE" })
        await load(); setDeleteId(null); showToast("🗑️ Item removed")
    }

    async function adjustStock(id: string, delta: number) {
        const item = items.find(i => i.id === id)
        if (!item) return
        const newStock = Math.max(0, item.currentStock + delta)
        await fetch("/api/inventory", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, currentStock: newStock }) })
        await load()
    }

    const totalValue = items.reduce((s, i) => s + i.currentStock * i.costPrice, 0)
    const criticalCount = items.filter(i => i.currentStock <= i.minStock).length
    const overstockCount = items.filter(i => i.currentStock > i.maxStock).length

    const TH = ({ k, children }: { k: keyof Item; children: React.ReactNode }) => (
        <th onClick={() => toggleSort(k)} style={{ padding: "10px 12px", textAlign: "left", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.08em", cursor: "pointer", whiteSpace: "nowrap", userSelect: "none" }}>
            {children}{sortKey === k ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
        </th>
    )

    return (
        <div style={{ minHeight: "100vh", background: "#030712", color: "#f9fafb", padding: 24 }}>
            {toast && (
                <div style={{ position: "fixed", top: 70, right: 20, zIndex: 1000, background: "#111827", border: "1px solid #1f2937", borderRadius: 12, padding: "12px 16px", fontSize: 13, fontWeight: 600, boxShadow: "0 8px 30px rgba(0,0,0,0.4)", animation: "fadeIn 0.3s ease-out" }}>
                    {toast}
                </div>
            )}

            <div style={{ maxWidth: 1440, margin: "0 auto" }}>
                {/* Header */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
                    <div>
                        <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 900 }}>📦 Inventory Management</h1>
                        <p style={{ margin: 0, fontSize: 13, color: "#6b7280" }}>Manage your stock levels, prices, and suppliers in real-time</p>
                    </div>
                    <button onClick={() => setShowAdd(true)} style={{ borderRadius: 12, border: "none", background: "linear-gradient(90deg,#7c3aed,#0891b2)", color: "#fff", padding: "11px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 20px rgba(124,58,237,0.3)", display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 16 }}>＋</span> Add Item
                    </button>
                </div>

                {/* KPI Summary */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12, marginBottom: 24 }}>
                    {[
                        { label: "Total SKUs", value: items.length, icon: "📊", color: "rgba(139,92,246,0.15)", border: "rgba(139,92,246,0.3)", text: "#a78bfa" },
                        { label: "Inventory Value", value: `₹${totalValue.toLocaleString("en-IN")}`, icon: "💎", color: "rgba(6,182,212,0.1)", border: "rgba(6,182,212,0.25)", text: "#22d3ee" },
                        { label: "Critical Stock", value: criticalCount, icon: "🚨", color: "rgba(244,63,94,0.1)", border: "rgba(244,63,94,0.25)", text: "#fb7185" },
                        { label: "Overstock", value: overstockCount, icon: "⚠️", color: "rgba(245,158,11,0.1)", border: "rgba(245,158,11,0.25)", text: "#fbbf24" },
                    ].map(({ label, value, icon, color, border, text }) => (
                        <div key={label} style={{ background: color, border: `1px solid ${border}`, borderRadius: 14, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div>
                                <p style={{ margin: "0 0 4px", fontSize: 10, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</p>
                                <p style={{ margin: 0, fontSize: 22, fontWeight: 900, color: text }}>{value}</p>
                            </div>
                            <span style={{ fontSize: 28 }}>{icon}</span>
                        </div>
                    ))}
                </div>

                {/* Filters */}
                <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍  Search items or SKU…" style={{ ...I, width: 240, padding: "9px 12px" }} />
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {CATEGORIES.map((c) => (
                            <button key={c} onClick={() => setCat(c)} style={{ borderRadius: 999, border: `1px solid ${cat === c ? "rgba(139,92,246,0.5)" : "#1f2937"}`, background: cat === c ? "rgba(139,92,246,0.15)" : "transparent", color: cat === c ? "#a78bfa" : "#6b7280", padding: "5px 12px", fontSize: 12, fontWeight: cat === c ? 700 : 500, cursor: "pointer" }}>
                                {c}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Table */}
                <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 16, overflow: "hidden" }}>
                    <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                            <thead>
                                <tr style={{ borderBottom: "1px solid #1f2937" }}>
                                    <TH k="name">Item</TH>
                                    <TH k="category">Category</TH>
                                    <TH k="sku">SKU</TH>
                                    <TH k="currentStock">Stock</TH>
                                    <TH k="costPrice">Cost</TH>
                                    <TH k="sellingPrice">Price</TH>
                                    <th style={{ padding: "10px 12px", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.08em" }}>Margin</th>
                                    <TH k="dailySalesVelocity">Vel.</TH>
                                    <TH k="daysOfSupply">Supply</TH>
                                    <th style={{ padding: "10px 12px", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.08em" }}>Status</th>
                                    <th style={{ padding: "10px 12px", fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.08em" }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={11} style={{ padding: 40, textAlign: "center", color: "#4b5563" }}>Loading…</td></tr>
                                ) : filtered.length === 0 ? (
                                    <tr><td colSpan={11} style={{ padding: 60, textAlign: "center" }}>
                                        <div>
                                            <p style={{ fontSize: 32, marginBottom: 8 }}>📦</p>
                                            <p style={{ color: "#4b5563", fontSize: 14, margin: "0 0 16px" }}>No items found</p>
                                            <button onClick={() => setShowAdd(true)} style={{ borderRadius: 10, border: "none", background: "linear-gradient(90deg,#7c3aed,#0891b2)", color: "#fff", padding: "10px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Add Your First Item</button>
                                        </div>
                                    </td></tr>
                                ) : filtered.map((item) => {
                                    const margin = item.sellingPrice ? (((item.sellingPrice - item.costPrice) / item.sellingPrice) * 100).toFixed(0) : 0
                                    const status = item.currentStock <= item.minStock ? "critical" : item.currentStock > item.maxStock ? "overstock" : "healthy"
                                    const statusMap = { critical: { bg: "rgba(244,63,94,0.15)", text: "#fb7185", label: "CRITICAL" }, overstock: { bg: "rgba(245,158,11,0.15)", text: "#fbbf24", label: "OVERSTOCK" }, healthy: { bg: "rgba(34,197,94,0.15)", text: "#4ade80", label: "HEALTHY" } }
                                    const sc = statusMap[status]
                                    return (
                                        <tr key={item.id} style={{ borderBottom: "1px solid rgba(31,41,55,0.5)" }} onMouseOver={e => (e.currentTarget as HTMLElement).style.background = "rgba(31,41,55,0.4)"} onMouseOut={e => (e.currentTarget as HTMLElement).style.background = "transparent"}>
                                            <td style={{ padding: "12px 12px" }}>
                                                <p style={{ margin: 0, fontWeight: 600 }}>{item.name}</p>
                                                <p style={{ margin: 0, fontSize: 11, color: "#6b7280" }}>{item.supplier || "—"}</p>
                                            </td>
                                            <td style={{ padding: "12px 12px", color: "#9ca3af", fontSize: 12 }}>{item.category}</td>
                                            <td style={{ padding: "12px 12px", fontFamily: "monospace", fontSize: 11, color: "#6b7280" }}>{item.sku}</td>
                                            <td style={{ padding: "12px 12px" }}>
                                                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                    <button onClick={() => adjustStock(item.id, -1)} style={{ width: 22, height: 22, border: "1px solid #374151", borderRadius: 5, background: "transparent", color: "#9ca3af", fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1, padding: 0 }}>−</button>
                                                    <span style={{ minWidth: 32, textAlign: "center", fontWeight: 700, color: item.currentStock <= item.minStock ? "#f43f5e" : item.currentStock > item.maxStock ? "#f59e0b" : "#f9fafb" }}>{item.currentStock}</span>
                                                    <button onClick={() => adjustStock(item.id, 1)} style={{ width: 22, height: 22, border: "1px solid #374151", borderRadius: 5, background: "transparent", color: "#9ca3af", fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1, padding: 0 }}>＋</button>
                                                    <span style={{ fontSize: 10, color: "#4b5563" }}>/{item.maxStock}</span>
                                                </div>
                                            </td>
                                            <td style={{ padding: "12px 12px", color: "#9ca3af" }}>₹{item.costPrice.toLocaleString("en-IN")}</td>
                                            <td style={{ padding: "12px 12px", fontWeight: 600 }}>₹{item.sellingPrice.toLocaleString("en-IN")}</td>
                                            <td style={{ padding: "12px 12px", color: Number(margin) > 50 ? "#4ade80" : Number(margin) > 30 ? "#fbbf24" : "#fb7185", fontWeight: 600 }}>{margin}%</td>
                                            <td style={{ padding: "12px 12px", color: "#9ca3af" }}>{TREND_ICON[item.weeklyTrend]} {item.dailySalesVelocity}/d</td>
                                            <td style={{ padding: "12px 12px", fontFamily: "monospace", fontWeight: 700, color: item.daysOfSupply <= 2 ? "#f43f5e" : item.daysOfSupply <= 5 ? "#f59e0b" : "#4ade80" }}>{item.daysOfSupply === 999 ? "∞" : `${item.daysOfSupply}d`}</td>
                                            <td style={{ padding: "12px 12px" }}>
                                                <span style={{ borderRadius: 999, padding: "3px 8px", fontSize: 10, fontWeight: 700, background: sc.bg, color: sc.text }}>{sc.label}</span>
                                            </td>
                                            <td style={{ padding: "12px 12px" }}>
                                                <div style={{ display: "flex", gap: 6 }}>
                                                    <button onClick={() => setEditItem(item)} style={{ borderRadius: 8, border: "1px solid #374151", background: "transparent", color: "#9ca3af", padding: "5px 10px", fontSize: 11, fontWeight: 600, cursor: "pointer" }}>Edit</button>
                                                    <button onClick={() => setDeleteId(item.id)} style={{ borderRadius: 8, border: "1px solid rgba(244,63,94,0.3)", background: "transparent", color: "#fb7185", padding: "5px 10px", fontSize: 11, fontWeight: 600, cursor: "pointer" }}>Del</button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Add Item Modal */}
            {showAdd && (
                <Modal title="＋ Add New Item" onClose={() => setShowAdd(false)}>
                    <ItemForm onSave={addItem} onCancel={() => setShowAdd(false)} />
                    {saving && <p style={{ color: "#6b7280", textAlign: "center", marginTop: 8 }}>Saving…</p>}
                </Modal>
            )}

            {/* Edit Modal */}
            {editItem && (
                <Modal title="✏️ Edit Item" onClose={() => setEditItem(null)}>
                    <ItemForm initial={editItem} onSave={(d) => updateItem({ ...editItem, ...d })} onCancel={() => setEditItem(null)} />
                    {saving && <p style={{ color: "#6b7280", textAlign: "center", marginTop: 8 }}>Saving…</p>}
                </Modal>
            )}

            {/* Delete Confirm */}
            {deleteId && (
                <Modal title="🗑️ Confirm Delete" onClose={() => setDeleteId(null)}>
                    <p style={{ color: "#d1d5db", marginBottom: 20 }}>Are you sure you want to remove this item? This cannot be undone.</p>
                    <div style={{ display: "flex", gap: 10 }}>
                        <button onClick={() => setDeleteId(null)} style={{ flex: 1, borderRadius: 10, border: "1px solid #374151", background: "transparent", color: "#9ca3af", padding: "10px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
                        <button onClick={() => deleteItem(deleteId)} style={{ flex: 1, borderRadius: 10, border: "none", background: "rgba(244,63,94,0.8)", color: "#fff", padding: "10px", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>Delete Item</button>
                    </div>
                </Modal>
            )}

            <style>{`
                @media (min-width: 768px) { div[data-kpi] { grid-template-columns: repeat(4,1fr) !important; } }
            `}</style>
        </div>
    )
}
