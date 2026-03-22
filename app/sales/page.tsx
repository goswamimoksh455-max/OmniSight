"use client"

import { useState, useEffect, useCallback } from "react"
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

interface Item { id: string; name: string; category: string; currentStock: number; sellingPrice: number; costPrice: number }
interface Sale  { id: string; itemName: string; quantity: number; revenue: number; profit: number; soldAt: string }
interface HourlyEntry { hour: string; sales: number; revenue: number }

export default function SalesPage() {
    const [items, setItems]             = useState<Item[]>([])
    const [sales, setSales]             = useState<Sale[]>([])
    const [hourlyChart, setHourlyChart] = useState<HourlyEntry[]>([])
    const [totalRevenue, setTotalRevenue] = useState(0)
    const [totalProfit, setTotalProfit]   = useState(0)
    const [totalUnits, setTotalUnits]     = useState(0)
    const [loading, setLoading]           = useState(true)
    const [qtys, setQtys]                 = useState<Record<string, number>>({})
    const [selling, setSelling]           = useState<string | null>(null)
    const [toast, setToast]               = useState("")
    const [search, setSearch]             = useState("")

    const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 3000) }

    const loadAll = useCallback(async () => {
        const [invR, salesR] = await Promise.all([fetch("/api/inventory"), fetch("/api/sales?today=true")])
        const [inv, sal]     = await Promise.all([invR.json(), salesR.json()])
        setItems(inv.items ?? [])
        setSales(sal.sales ?? [])
        setHourlyChart(sal.hourlyChart ?? [])
        setTotalRevenue(sal.totalRevenue ?? 0)
        setTotalProfit(sal.totalProfit ?? 0)
        setTotalUnits(sal.totalUnits ?? 0)
        setLoading(false)
    }, [])

    useEffect(() => { loadAll() }, [loadAll])

    async function recordSale(itemId: string) {
        const qty = qtys[itemId] ?? 1
        if (qty < 1) return
        setSelling(itemId)
        const res  = await fetch("/api/sales", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itemId, quantity: qty }) })
        const data = await res.json()
        if (!res.ok) { showToast(`❌ ${data.error}`); setSelling(null); return }
        showToast(`✅ Sold ${qty}x ${items.find(i => i.id === itemId)?.name} — ₹${data.sale.revenue.toLocaleString("en-IN")}`)
        setQtys((p) => ({ ...p, [itemId]: 1 }))
        await loadAll()
        setSelling(null)
    }

    const netMargin = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : "0"
    const filteredItems = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()))

    const ttStyle = { background: "#111827", border: "1px solid #374151", borderRadius: 12, fontSize: 12, color: "#f9fafb" }

    if (loading) return <div style={{ minHeight: "100vh", background: "#030712", display: "flex", alignItems: "center", justifyContent: "center", color: "#6b7280", fontSize: 14 }}>Loading sales data…</div>

    return (
        <div style={{ minHeight: "100vh", background: "#030712", color: "#f9fafb", padding: 24 }}>
            {toast && (
                <div style={{ position: "fixed", top: 70, right: 20, zIndex: 1000, background: "#111827", border: "1px solid #1f2937", borderRadius: 12, padding: "12px 18px", fontSize: 13, fontWeight: 600, boxShadow: "0 8px 30px rgba(0,0,0,0.4)", animation: "fadeIn 0.3s ease-out", maxWidth: 320 }}>
                    {toast}
                </div>
            )}

            <div style={{ maxWidth: 1440, margin: "0 auto" }}>
                {/* Header */}
                <div style={{ marginBottom: 24 }}>
                    <h1 style={{ margin: "0 0 4px", fontSize: 24, fontWeight: 900 }}>💰 Sales & P&L Dashboard</h1>
                    <p style={{ margin: 0, fontSize: 13, color: "#6b7280" }}>Record sales, track profit & loss — everything updates in real-time</p>
                </div>

                {/* Today's KPI row */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12, marginBottom: 24 }}>
                    {[
                        { label: "Today's Revenue", value: `₹${totalRevenue.toLocaleString("en-IN")}`, icon: "💵", color: "rgba(16,185,129,0.15)", border: "rgba(16,185,129,0.3)", text: "#34d399", sub: "Gross sales" },
                        { label: "Today's Profit",  value: `₹${totalProfit.toLocaleString("en-IN")}`,  icon: "📈", color: "rgba(6,182,212,0.12)", border: "rgba(6,182,212,0.3)", text: "#22d3ee", sub: `Net margin: ${netMargin}%` },
                        { label: "Units Sold",      value: String(totalUnits),                          icon: "📦", color: "rgba(139,92,246,0.12)", border: "rgba(139,92,246,0.3)", text: "#a78bfa", sub: "Today" },
                        { label: "Avg Order Value", value: totalUnits > 0 ? `₹${Math.round(totalRevenue / totalUnits).toLocaleString("en-IN")}` : "—", icon: "🏷️", color: "rgba(245,158,11,0.1)", border: "rgba(245,158,11,0.25)", text: "#fbbf24", sub: "Per unit" },
                    ].map(({ label, value, icon, color, border, text, sub }) => (
                        <div key={label} style={{ background: color, border: `1px solid ${border}`, borderRadius: 14, padding: "14px 16px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
                                <span style={{ fontSize: 10, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</span>
                                <span style={{ fontSize: 20 }}>{icon}</span>
                            </div>
                            <p style={{ margin: "0 0 2px", fontSize: 22, fontWeight: 900, color: text }}>{value}</p>
                            <p style={{ margin: 0, fontSize: 10, color: "#6b7280" }}>{sub}</p>
                        </div>
                    ))}
                </div>

                {/* Revenue Chart */}
                {hourlyChart.some(h => h.revenue > 0) && (
                    <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 16, padding: 20, marginBottom: 20 }}>
                        <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700 }}>📊 Today's Revenue Curve</h3>
                        <ResponsiveContainer width="100%" height={180}>
                            <AreaChart data={hourlyChart}>
                                <defs>
                                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.4} />
                                        <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                                <XAxis dataKey="hour" tick={{ fill: "#9ca3af", fontSize: 11 }} />
                                <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} tickFormatter={v => v === 0 ? "₹0" : `₹${(v/1000).toFixed(0)}k`} />
                                <Tooltip contentStyle={ttStyle} formatter={(v: any) => [`₹${Number(v).toLocaleString("en-IN")}`, "Revenue"]} />
                                <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} fill="url(#revGrad)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                )}

                {/* Main 2-column layout */}
                <div style={{ display: "grid", gap: 20 }} className="sales-grid">

                    {/* LEFT: Quick Sell Grid */}
                    <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 16, padding: 20 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>⚡ Quick Sell</h3>
                            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search items…" style={{ border: "1px solid #374151", borderRadius: 8, background: "#0f172a", color: "#f9fafb", padding: "6px 12px", fontSize: 12, outline: "none", width: 160 }} />
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 520, overflowY: "auto" }}>
                            {filteredItems.map((item) => {
                                const qty    = qtys[item.id] ?? 1
                                const profit = (item.sellingPrice - item.costPrice) * qty
                                const margin = item.sellingPrice ? ((item.sellingPrice - item.costPrice) / item.sellingPrice * 100).toFixed(0) : 0
                                const outOfStock = item.currentStock === 0
                                return (
                                    <div key={item.id} style={{ border: `1px solid ${outOfStock ? "rgba(244,63,94,0.2)" : "#1f2937"}`, borderRadius: 12, padding: "12px 14px", background: outOfStock ? "rgba(244,63,94,0.04)" : "transparent", opacity: outOfStock ? 0.6 : 1 }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10, gap: 8 }}>
                                            <div style={{ flex: 1 }}>
                                                <p style={{ margin: "0 0 2px", fontWeight: 700, fontSize: 13 }}>{item.name}</p>
                                                <p style={{ margin: 0, fontSize: 11, color: "#6b7280" }}>
                                                    ₹{item.sellingPrice.toLocaleString("en-IN")} · {margin}% margin · Stock: <span style={{ color: item.currentStock <= 3 ? "#f43f5e" : "#4ade80", fontWeight: 700 }}>{item.currentStock}</span>
                                                </p>
                                            </div>
                                        </div>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                            <div style={{ display: "flex", alignItems: "center", gap: 1, border: "1px solid #374151", borderRadius: 8, overflow: "hidden" }}>
                                                <button onClick={() => setQtys(p => ({ ...p, [item.id]: Math.max(1, (p[item.id] ?? 1) - 1) }))} style={{ border: "none", background: "#1f2937", color: "#9ca3af", width: 28, height: 32, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>−</button>
                                                <span style={{ minWidth: 28, textAlign: "center", fontSize: 13, fontWeight: 700, background: "#111827", height: 32, display: "flex", alignItems: "center", justifyContent: "center" }}>{qty}</span>
                                                <button onClick={() => setQtys(p => ({ ...p, [item.id]: Math.min(item.currentStock, (p[item.id] ?? 1) + 1) }))} style={{ border: "none", background: "#1f2937", color: "#9ca3af", width: 28, height: 32, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>＋</button>
                                            </div>
                                            <div style={{ flex: 1, fontSize: 11, color: "#6b7280" }}>
                                                Total: <strong style={{ color: "#f9fafb" }}>₹{(item.sellingPrice * qty).toLocaleString("en-IN")}</strong>
                                                {" "}· Profit: <strong style={{ color: "#4ade80" }}>₹{profit.toLocaleString("en-IN")}</strong>
                                            </div>
                                            <button
                                                onClick={() => recordSale(item.id)}
                                                disabled={!!selling || outOfStock}
                                                style={{ borderRadius: 10, border: "none", background: outOfStock ? "#1f2937" : "linear-gradient(90deg,#7c3aed,#0891b2)", color: outOfStock ? "#4b5563" : "#fff", padding: "7px 14px", fontSize: 12, fontWeight: 700, cursor: outOfStock || selling ? "not-allowed" : "pointer", opacity: selling === item.id ? 0.7 : 1, whiteSpace: "nowrap", flexShrink: 0 }}
                                            >
                                                {selling === item.id ? "…" : outOfStock ? "Out of Stock" : "Sell →"}
                                            </button>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>

                    {/* RIGHT: Sales History */}
                    <div style={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 16, padding: 20 }}>
                        <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700 }}>🧾 Today's Transactions</h3>
                        {sales.length === 0 ? (
                            <div style={{ padding: "40px 0", textAlign: "center" }}>
                                <p style={{ fontSize: 32, marginBottom: 8 }}>🛍️</p>
                                <p style={{ color: "#4b5563", fontSize: 13 }}>No sales recorded yet today.<br />Use Quick Sell to record your first transaction.</p>
                            </div>
                        ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 520, overflowY: "auto" }}>
                                {sales.map((sale) => {
                                    const time = new Date(sale.soldAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
                                    const profitPct = sale.revenue > 0 ? ((sale.profit / sale.revenue) * 100).toFixed(0) : 0
                                    return (
                                        <div key={sale.id} style={{ border: "1px solid #1f2937", borderRadius: 10, padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                                            <div style={{ flex: 1 }}>
                                                <p style={{ margin: "0 0 2px", fontSize: 13, fontWeight: 600 }}>{sale.itemName}</p>
                                                <p style={{ margin: 0, fontSize: 11, color: "#6b7280" }}>{sale.quantity} unit{sale.quantity > 1 ? "s" : ""} · {time}</p>
                                            </div>
                                            <div style={{ textAlign: "right" }}>
                                                <p style={{ margin: "0 0 2px", fontSize: 14, fontWeight: 700, color: "#f9fafb" }}>₹{sale.revenue.toLocaleString("en-IN")}</p>
                                                <p style={{ margin: 0, fontSize: 11, color: "#4ade80", fontWeight: 600 }}>+₹{sale.profit.toLocaleString("en-IN")} ({profitPct}%)</p>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}

                        {/* Daily Summary */}
                        {sales.length > 0 && (
                            <div style={{ marginTop: 16, padding: "14px 16px", borderRadius: 12, background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)" }}>
                                <p style={{ margin: "0 0 8px", fontSize: 11, color: "#10b981", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>Daily Summary</p>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                                    {[
                                        { label: "Revenue", value: `₹${totalRevenue.toLocaleString("en-IN")}`, color: "#34d399" },
                                        { label: "Profit",  value: `₹${totalProfit.toLocaleString("en-IN")}`,  color: "#22d3ee" },
                                        { label: "Margin",  value: `${netMargin}%`,                             color: "#a78bfa" },
                                    ].map(({ label, value, color }) => (
                                        <div key={label} style={{ textAlign: "center" }}>
                                            <p style={{ margin: "0 0 2px", fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</p>
                                            <p style={{ margin: 0, fontSize: 16, fontWeight: 900, color }}>{value}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <style>{`
                @media (min-width: 900px) { .sales-grid { grid-template-columns: 1fr 1fr !important; } }
            `}</style>
        </div>
    )
}
