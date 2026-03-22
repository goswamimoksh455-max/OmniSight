"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { getContextSignals } from "@/lib/data"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  AreaChart,
  Area,
} from "recharts"

/* ═══════════════════════════════════════════════════
   TYPES
═══════════════════════════════════════════════════ */
interface Insight {
  type: string
  urgency: string
  item: string
  action: string
  reasoning: string
  expectedImpact: string
  signalsUsed?: string
}

interface WeatherData {
  temperature: number
  windspeed: number
  weathercode: number
  description: string
}

interface ForecastDay {
  date: string
  label: string
  projected: number
  baseline: number
  temp: number
  rain: number
}

interface StoreItem {
  id: string; name: string; category: string; sku: string
  currentStock: number; minStock: number; maxStock: number
  costPrice: number; sellingPrice: number; dailySalesVelocity: number
  weeklyTrend: "up" | "down" | "stable"; daysOfSupply: number
  supplier: string
}

interface Competitor {
  competitor: string; item: string; theirPrice: number; ourPrice: number
  rating: number; platform: string
}

interface SalesSummary {
  totalRevenue: number; totalProfit: number; totalUnits: number
  hourlyChart: { hour: string; sales: number; revenue: number }[]
}


/* ═══════════════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════════════ */
function weatherDesc(code: number): string {
  if (code === 0) return "Clear Sky ☀️"
  if (code <= 3) return "Partly Cloudy ⛅"
  if (code <= 48) return "Foggy 🌫️"
  if (code <= 57) return "Drizzle 🌦️"
  if (code <= 67) return "Rainy 🌧️"
  if (code <= 77) return "Snowy ❄️"
  if (code >= 95) return "Thunderstorm ⛈️"
  return "Clear ☀️"
}

function getWeatherImpact(w: WeatherData | null): string {
  if (!w) return ""
  if (w.temperature > 38)
    return "🔥 Extreme heat drives mall footfall for AC. Push power banks & portable accessories. Expect +30% on portables."
  if (w.temperature > 33)
    return "☀️ Hot weather increases mall traffic. Impulse accessory purchases peak. Position chargers & earbuds at checkout."
  if (w.weathercode >= 61)
    return "🌧️ Rain reduces street walk-ins ~25%. Activate online deals, push slow-mover discounts to compensate."
  if (w.weathercode >= 45)
    return "🌫️ Low visibility reduces commute-based footfall. Focus on high-margin items and online channels."
  if (w.temperature < 15)
    return "❄️ Cold weather — warm accessories trending. Indoor entertainment electronics see demand spike."
  return "🌤️ Pleasant weather — optimal footfall expected. Standard pricing with focus on new arrivals."
}

/* ═══════════════════════════════════════════════════
   SHARED PANEL COMPONENT
═══════════════════════════════════════════════════ */
function Panel({
  title,
  sub,
  children,
}: {
  title: string
  sub?: string
  children: React.ReactNode
}) {
  return (
    <section
      style={{
        background: "#111827",
        border: "1px solid #1f2937",
        borderRadius: 20,
        padding: 20,
      }}
    >
      <div style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>{title}</h3>
        {sub && (
          <p style={{ fontSize: 10, color: "#6b7280", marginTop: 3, fontWeight: 500 }}>
            {sub}
          </p>
        )}
      </div>
      {children}
    </section>
  )
}

/* ═══════════════════════════════════════════════════
   KPI CARD
═══════════════════════════════════════════════════ */
const KPI_COLORS: Record<string, { border: string; bg: string; accent: string }> = {
  emerald: { border: "rgba(16,185,129,0.25)", bg: "rgba(16,185,129,0.08)", accent: "#10b981" },
  violet:  { border: "rgba(139,92,246,0.25)",  bg: "rgba(139,92,246,0.08)",  accent: "#8b5cf6"  },
  cyan:    { border: "rgba(6,182,212,0.25)",   bg: "rgba(6,182,212,0.08)",   accent: "#06b6d4"  },
  amber:   { border: "rgba(245,158,11,0.25)",  bg: "rgba(245,158,11,0.08)",  accent: "#f59e0b"  },
}

function KPI({
  label,
  value,
  sub,
  icon,
  color,
}: {
  label: string
  value: string
  sub: string
  icon: string
  color: string
}) {
  const c = KPI_COLORS[color] ?? KPI_COLORS.violet
  return (
    <div
      style={{
        borderRadius: 16,
        border: `1px solid ${c.border}`,
        background: c.bg,
        padding: "16px 16px 14px",
      }}
    >
      <div
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}
      >
        <span style={{ fontSize: 10, color: "#9ca3af", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em" }}>
          {label}
        </span>
        <span style={{ fontSize: 18 }}>{icon}</span>
      </div>
      <p style={{ fontSize: 22, fontWeight: 900, margin: "0 0 4px", color: "#f9fafb" }}>{value}</p>
      <p style={{ fontSize: 10, color: "#6b7280", margin: 0 }}>{sub}</p>
    </div>
  )
}

/* ═══════════════════════════════════════════════════
   BADGE
═══════════════════════════════════════════════════ */
function UrgencyBadge({ urgency, type }: { urgency: string; type: string }) {
  const map: Record<string, { bg: string; color: string; dot: string }> = {
    high:   { bg: "rgba(244,63,94,0.15)",  color: "#fb7185", dot: "🔴" },
    medium: { bg: "rgba(245,158,11,0.15)", color: "#fbbf24", dot: "🟡" },
    low:    { bg: "rgba(34,197,94,0.15)",  color: "#4ade80", dot: "🟢" },
  }
  const s = map[urgency] ?? map.low
  return (
    <span
      style={{
        background: s.bg,
        color: s.color,
        borderRadius: 999,
        padding: "2px 8px",
        fontSize: 10,
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: "0.06em",
      }}
    >
      {s.dot} {type}
    </span>
  )
}

/* ═══════════════════════════════════════════════════
   INSIGHT CARD
═══════════════════════════════════════════════════ */
function InsightCard({ ins, i }: { ins: Insight; i: number }) {
  const borders: Record<string, string> = {
    high:   "rgba(244,63,94,0.25)",
    medium: "rgba(245,158,11,0.25)",
    low:    "rgba(34,197,94,0.25)",
  }
  const bgs: Record<string, string> = {
    high:   "rgba(244,63,94,0.06)",
    medium: "rgba(245,158,11,0.06)",
    low:    "rgba(34,197,94,0.06)",
  }
  return (
    <div
      className="fade-in"
      style={{
        borderRadius: 14,
        border: `1px solid ${borders[ins.urgency] ?? borders.low}`,
        background: bgs[ins.urgency] ?? bgs.low,
        padding: "12px 14px",
        animationDelay: `${i * 120}ms`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
        <UrgencyBadge urgency={ins.urgency} type={ins.type} />
        {ins.signalsUsed && (
          <span style={{ fontSize: 9, color: "#4b5563" }}>{ins.signalsUsed}</span>
        )}
      </div>
      <p style={{ fontSize: 13, fontWeight: 700, margin: "0 0 4px" }}>{ins.item}</p>
      <p style={{ fontSize: 12, color: "#d1d5db", margin: "0 0 4px", lineHeight: 1.5 }}>{ins.action}</p>
      <p style={{ fontSize: 11, color: "#6b7280", margin: "0 0 6px", lineHeight: 1.5 }}>{ins.reasoning}</p>
      <p style={{ fontSize: 12, fontWeight: 700, color: "#22d3ee", margin: 0 }}>↗ {ins.expectedImpact}</p>
    </div>
  )
}

/* ═══════════════════════════════════════════════════
   MAIN DASHBOARD
═══════════════════════════════════════════════════ */
export default function Dashboard() {
  // ── Real data state ─────────────────────────────────────────
  const [inventory,    setInventory]    = useState<StoreItem[]>([])
  const [salesHistory, setSalesHistory] = useState<{hour:string;sales:number;revenue:number}[]>([])
  const [competitors,  setCompetitors]  = useState<Competitor[]>([])
  const [storeInfo,    setStoreInfo]    = useState({ name: "Your Store", location: "", sqft: "", lat: 28.6315, lon: 77.2167 })
  const [salesSummary, setSalesSummary] = useState<SalesSummary>({ totalRevenue:0, totalProfit:0, totalUnits:0, hourlyChart:[] })
  const [alerts, setAlerts]            = useState<string[]>([])
  const pollRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)

  // ── AI / weather state ──────────────────────────────────────
  const [insights, setInsights] = useState<Insight[]>([])
  const [marketPulse, setMarketPulse] = useState(0)
  const [revenueImpact, setRevenueImpact] = useState("")
  const [riskLevel, setRiskLevel] = useState("")
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [forecast, setForecast] = useState<ForecastDay[]>([])
  const [loading, setLoading] = useState(false)
  const [whatIfQ, setWhatIfQ] = useState("")
  const [whatIfA, setWhatIfA] = useState("")
  const [whatIfLoading, setWhatIfLoading] = useState(false)
  const [ready, setReady] = useState(false)
  const [activeTab, setActiveTab] = useState<"insights" | "competitor">("insights")

  const ctxSignals = getContextSignals()

  // ── Load real data from APIs ────────────────────────────────
  const loadData = useCallback(async () => {
    try {
      const [invRes, salesRes, meRes] = await Promise.all([
        fetch("/api/inventory"),
        fetch("/api/sales?today=true"),
        fetch("/api/auth/me"),
      ])
      const [invData, salesData, meData] = await Promise.all([
        invRes.json(), salesRes.json(), meRes.json(),
      ])
      const items: StoreItem[] = invData.items ?? []
      setInventory(items)
      setCompetitors(invData.competitors ?? [])
      setSalesHistory(salesData.hourlyChart ?? [])
      setSalesSummary({
        totalRevenue: salesData.totalRevenue ?? 0,
        totalProfit:  salesData.totalProfit  ?? 0,
        totalUnits:   salesData.totalUnits   ?? 0,
        hourlyChart:  salesData.hourlyChart  ?? [],
      })
      if (meData.storeName) {
        setStoreInfo({ name: meData.storeName, location: meData.storeLocation ?? "", sqft: meData.storeSqft ?? "", lat: meData.lat ?? 28.6315, lon: meData.lon ?? 77.2167 })
      }
      const critical = items.filter((i: StoreItem) => i.currentStock <= i.minStock).map((i: StoreItem) => `🚨 ${i.name}: only ${i.currentStock} units left!`)
      setAlerts(critical.slice(0, 3))
    } catch { /* silent — shows empty state */ }
  }, [])

  /* Computed KPIs — now from real API data */
  const totalRev = inventory.reduce((s: number, i: StoreItem) => s + i.dailySalesVelocity * i.sellingPrice, 0)
  const lowStock = inventory.filter((i: StoreItem) => i.daysOfSupply <= 2)
  const overStock = inventory.filter((i: StoreItem) => i.currentStock > i.maxStock)
  const avgMargin = inventory.length > 0
    ? ((inventory.reduce((s: number, i: StoreItem) => s + (i.sellingPrice > 0 ? (i.sellingPrice - i.costPrice) / i.sellingPrice : 0), 0) / inventory.length) * 100).toFixed(1)
    : "0"
  const competitorsAbove = competitors.filter((c: Competitor) => c.ourPrice > c.theirPrice).length
  const competitorsBelow = competitors.filter((c: Competitor) => c.ourPrice <= c.theirPrice).length

  /* Fetch weather + build 7-day forecast */
  useEffect(() => {
    async function fetchWeather() {
      try {
        const res = await fetch("/api/forecast", { signal: AbortSignal.timeout(4000) })
        const data = await res.json()

        const cw = data.current
        setWeather({
          temperature: cw.temperature,
          windspeed: cw.windspeed,
          weathercode: cw.weathercode,
          description: weatherDesc(cw.weathercode),
        })

        const baseRev = inventory.reduce((s: number, i: StoreItem) => s + i.dailySalesVelocity * i.sellingPrice, 0)
        const days: ForecastDay[] = data.daily.time.slice(0, 7).map((date: string, i: number) => {
          const temp  = data.daily.tempMax[i]
          const wc    = data.daily.weathercode[i]
          const rain  = data.daily.precipProb[i]
          let factor  = 1.0

          if (temp > 38) factor *= 0.85
          else if (temp > 33) factor *= 1.1
          else if (temp < 15) factor *= 0.9
          if (wc >= 61) factor *= 0.7
          else if (wc >= 45) factor *= 0.85

          const dow = new Date(date).getDay()
          if (dow === 0 || dow === 6) factor *= 1.35
          if (dow === 5) factor *= 1.15

          const dayNum = new Date(date).getDate()
          if (dayNum >= 28 || dayNum <= 5) factor *= 1.2

          return {
            date,
            label: new Date(date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric" }),
            projected: Math.round(baseRev * factor),
            baseline: baseRev,
            temp: Math.round(temp),
            rain,
          }
        })
        setForecast(days)
      } catch {
        setWeather({ temperature: 34, windspeed: 12, weathercode: 2, description: "Partly Cloudy ⛅" })
      }
    }

    fetchWeather()
    // Load real data on mount + poll every 20 seconds
    loadData().then(() => setTimeout(() => setReady(true), 80))
    pollRef.current = setInterval(loadData, 20_000)
    return () => clearInterval(pollRef.current)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* Generate AI insights */
  const generate = useCallback(async () => {
    setLoading(true)
    setInsights([])
    try {
      const res = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inventory, weather, competitors, contextSignals: ctxSignals, storeInfo: { name: storeInfo.name, location: storeInfo.location } }),
      })
      const d = await res.json()
      setInsights(d.insights || [])
      setMarketPulse(d.marketPulseScore || 72)
      setRevenueImpact(d.totalRevenueImpact || "+₹8,200/day")
      setRiskLevel(d.riskLevel || "medium")
    } catch {
      setMarketPulse(68)
      setRevenueImpact("+₹8,200/day")
    }
    setLoading(false)
  }, [weather, ctxSignals])

  /* What-If */
  const askWhatIf = useCallback(async () => {
    if (!whatIfQ.trim()) return
    setWhatIfLoading(true)
    setWhatIfA("")
    try {
      const res = await fetch("/api/whatif", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: whatIfQ, inventory, weather, competitors }),
      })
      const d = await res.json()
      setWhatIfA(d.answer)
    } catch {
      setWhatIfA("Unable to process — try rephrasing your scenario question.")
    }
    setWhatIfLoading(false)
  }, [whatIfQ, weather])

  /* ── Chart data ── */
  const velData = inventory.map((i) => ({
    name: i.name.length > 13 ? i.name.slice(0, 13) + "…" : i.name,
    velocity: i.dailySalesVelocity,
    fill: i.weeklyTrend === "up" ? "#22c55e" : i.weeklyTrend === "down" ? "#f43f5e" : "#8b5cf6",
  }))

  const stockData = inventory.map((i) => ({
    name: i.name.length > 13 ? i.name.slice(0, 13) + "…" : i.name,
    stock: i.currentStock,
    capacity: i.maxStock,
    fill: i.daysOfSupply <= 2 ? "#f43f5e" : i.currentStock > i.maxStock ? "#f59e0b" : "#22c55e",
  }))

  /* ── Tooltip style shared ── */
  const ttStyle = {
    background: "#111827",
    border: "1px solid #374151",
    borderRadius: 12,
    fontSize: 12,
    color: "#f9fafb",
  }

  if (!ready) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: "#030712",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            className="pulse-ring"
            style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: "linear-gradient(135deg,#8b5cf6,#06b6d4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
              fontWeight: 900,
              margin: "0 auto 16px",
            }}
          >
            ◉
          </div>
          <p style={{ color: "#6b7280", fontSize: 13 }}>Initializing OmniSight…</p>
        </div>
      </div>
    )
  }

  /* ════════════════════════════════════════════════
     RENDER
  ════════════════════════════════════════════════ */
  return (
    <div style={{ minHeight: "100vh", background: "#030712", color: "#f9fafb" }}>

      {/* ── HEADER ── */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          borderBottom: "1px solid #1f2937",
          background: "rgba(3,7,18,0.85)",
          backdropFilter: "blur(20px)",
        }}
      >
        <div
          style={{
            maxWidth: 1440,
            margin: "0 auto",
            padding: "12px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              className="pulse-ring"
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: "linear-gradient(135deg,#8b5cf6,#06b6d4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 20,
                fontWeight: 900,
                flexShrink: 0,
              }}
            >
              ◉
            </div>
            <div>
              <h1
                style={{
                  margin: 0,
                  fontSize: 20,
                  fontWeight: 900,
                  background: "linear-gradient(90deg,#a78bfa,#818cf8,#22d3ee)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  lineHeight: 1.2,
                }}
              >
                OmniSight
              </h1>
              <p style={{ margin: 0, fontSize: 9, color: "#6b7280", fontWeight: 600, letterSpacing: "0.15em", textTransform: "uppercase" }}>
                Quad Signal Fusion™ · Retail Intelligence
              </p>
            </div>
          </div>

          {/* Right side */}
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ textAlign: "right", display: "none" }} className="sm-show">
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>{storeInfo.name}</p>
              <p style={{ margin: 0, fontSize: 11, color: "#6b7280" }}>{storeInfo.location}</p>
            </div>

            {weather && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  border: "1px solid #1f2937",
                  borderRadius: 12,
                  padding: "6px 12px",
                  background: "#111827",
                }}
              >
                <span style={{ fontWeight: 700, fontSize: 13 }}>{weather.temperature}°C</span>
                <span style={{ fontSize: 11, color: "#9ca3af" }}>{weather.description}</span>
              </div>
            )}

            <span
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                border: "1px solid rgba(16,185,129,0.3)",
                background: "rgba(16,185,129,0.1)",
                borderRadius: 999,
                padding: "6px 12px",
              }}
            >
              <span
                className="animate-pulse"
                style={{ width: 8, height: 8, borderRadius: "50%", background: "#34d399", display: "inline-block" }}
              />
              <span style={{ fontSize: 11, fontWeight: 700, color: "#34d399" }}>LIVE</span>
            </span>
          </div>
        </div>
      </header>

      {/* ── CONTEXT SIGNAL BAR ── */}
      <div style={{ borderBottom: "1px solid rgba(31,41,55,0.5)", background: "rgba(3,7,18,0.5)" }}>
        <div
          style={{
            maxWidth: 1440,
            margin: "0 auto",
            padding: "8px 24px",
            display: "flex",
            gap: 8,
            overflowX: "auto",
          }}
        >
          <span
            style={{
              flexShrink: 0,
              background: "rgba(139,92,246,0.1)",
              color: "#a78bfa",
              borderRadius: 999,
              padding: "4px 12px",
              fontSize: 10,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
            }}
          >
            Active Signals
          </span>
          {ctxSignals.map((s, i) => (
            <span
              key={i}
              key={i}
              style={{
                flexShrink: 0,
                border: "1px solid #1f2937",
                background: "rgba(17,24,39,0.8)",
                borderRadius: 999,
                padding: "4px 12px",
                fontSize: 11,
                whiteSpace: "nowrap",
              }}
            >
              {s.icon}{" "}
              <strong style={{ color: "#f9fafb" }}>{s.text}</strong>
              <span style={{ color: "#6b7280" }}> · {s.impact}</span>
            </span>
          ))}
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <main style={{ maxWidth: 1440, margin: "0 auto", padding: "24px 24px" }}>

        {/* KPI ROW */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, 1fr)",
            gap: 12,
            marginBottom: 20,
          }}
          className="kpi-grid"
        >
          <KPI label="Daily Revenue" value={`₹${totalRev.toLocaleString("en-IN")}`} sub="Velocity × Price projection" icon="💰" color="emerald" />
          <KPI label="SKU Health"    value={`${inventory.length} Active`}           sub={`🔴 ${lowStock.length} critical · 🟡 ${overStock.length} overstock`} icon="📦" color="violet" />
          <KPI label="Avg Margin"    value={`${avgMargin}%`}                         sub="Portfolio weighted"         icon="📊" color="cyan" />
          <KPI
            label="Market Pulse"
            value={marketPulse ? `${marketPulse}/100` : "—"}
            sub={riskLevel ? `Risk: ${riskLevel.toUpperCase()}` : "Generate to analyze"}
            icon="⚡"
            color={marketPulse > 70 ? "emerald" : marketPulse > 0 ? "amber" : "violet"}
          />
          <KPI label="Competitor Gap" value={`${competitorsAbove} / ${competitors.length}`} sub={`Premium on ${competitorsAbove}, undercut on ${competitorsBelow}`} icon="🏪" color="amber" />
        </div>

        {/* 3-column layout */}
        <div className="main-grid" style={{ display: "grid", gap: 20 }}>

          {/* ── LEFT (2/3) ── */}
          <div className="left-col" style={{ display: "flex", flexDirection: "column", gap: 20 }}>

            {/* Sales Velocity */}
            <Panel title="📈 Sales Velocity by SKU" sub="Units per day · 🟢 Trending Up · 🔴 Trending Down · 🟣 Stable">
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={velData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="name" tick={{ fill: "#9ca3af", fontSize: 10 }} angle={-30} textAnchor="end" height={60} />
                  <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} />
                  <Tooltip contentStyle={ttStyle} />
                  <Bar dataKey="velocity" radius={[6, 6, 0, 0]}>
                    {velData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Panel>

            {/* Today's Sales Curve */}
            <Panel title="🕐 Today's Sales & Revenue Curve">
              <ResponsiveContainer width="100%" height={190}>
                <AreaChart data={salesHistory}>
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%"   stopColor="#8b5cf6" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="hour" tick={{ fill: "#9ca3af", fontSize: 11 }} />
                  <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} />
                  <Tooltip contentStyle={ttStyle} />
                  <Area type="monotone" dataKey="sales" stroke="#8b5cf6" strokeWidth={3} fill="url(#salesGrad)" name="Units Sold" />
                </AreaChart>
              </ResponsiveContainer>
            </Panel>

            {/* 7-Day Demand Forecast */}
            {forecast.length > 0 && (
              <Panel title="📊 7-Day AI Demand Forecast" sub="LIVE weather forecast → demand transformation → revenue projection">
                <ResponsiveContainer width="100%" height={230}>
                  <AreaChart data={forecast}>
                    <defs>
                      <linearGradient id="fcGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"   stopColor="#06b6d4" stopOpacity={0.5} />
                        <stop offset="100%" stopColor="#06b6d4" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                    <XAxis dataKey="label" tick={{ fill: "#9ca3af", fontSize: 11 }} />
                    <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                    <Tooltip
                      contentStyle={ttStyle}
                      formatter={(v: any, name: any) => [`₹${Number(v).toLocaleString("en-IN")}`, name]}
                      labelFormatter={(l) => {
                        const d = forecast.find((f) => f.label === l)
                        return d ? `${l} · ${d.temp}°C · ${d.rain}% rain chance` : l
                      }}
                    />
                    <Area type="monotone" dataKey="baseline"  stroke="#374151" strokeWidth={1} strokeDasharray="6 4" fill="none" name="Baseline" />
                    <Area type="monotone" dataKey="projected" stroke="#06b6d4" strokeWidth={3} fill="url(#fcGrad)"  name="Projected" />
                  </AreaChart>
                </ResponsiveContainer>
                <div style={{ display: "flex", gap: 20, marginTop: 8, flexWrap: "wrap" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: "#6b7280" }}>
                    <span style={{ display: "inline-block", width: 16, height: 2, background: "#06b6d4" }} />
                    Weather-adjusted projection
                  </span>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: "#6b7280" }}>
                    <span style={{ display: "inline-block", width: 16, height: 0, border: "1px dashed #374151" }} />
                    Baseline
                  </span>
                  <span style={{ fontSize: 10, color: "#22d3ee" }}>
                    Factors: Temperature · Rain · Day-of-week · Salary cycle
                  </span>
                </div>
              </Panel>
            )}

            {/* Stock vs Capacity */}
            <Panel title="📦 Stock Health vs Capacity">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={stockData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis type="number" tick={{ fill: "#9ca3af", fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" tick={{ fill: "#9ca3af", fontSize: 11 }} width={115} />
                  <Tooltip contentStyle={ttStyle} />
                  <Bar dataKey="capacity" fill="#1e293b" radius={[0, 4, 4, 0]} barSize={14} name="Max Capacity" />
                  <Bar dataKey="stock"    radius={[0, 4, 4, 0]} barSize={14} name="Current Stock">
                    {stockData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Panel>
          </div>

          {/* ── RIGHT (1/3) ── */}
          <div className="right-col" style={{ display: "flex", flexDirection: "column", gap: 20 }}>

            {/* AI Insights + Competitor Tabs */}
            <Panel title="">
              {/* Tab bar */}
              <div style={{ display: "flex", alignItems: "center", gap: 6, borderBottom: "1px solid #1f2937", paddingBottom: 12, marginBottom: 16, marginTop: -4 }}>
                <button
                  onClick={() => setActiveTab("insights")}
                  style={{
                    borderRadius: 10,
                    padding: "6px 12px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    border: "none",
                    background: activeTab === "insights" ? "rgba(139,92,246,0.2)" : "transparent",
                    color: activeTab === "insights" ? "#a78bfa" : "#6b7280",
                    transition: "all 0.2s",
                  }}
                >
                  🤖 AI Insights
                </button>
                <button
                  onClick={() => setActiveTab("competitor")}
                  style={{
                    borderRadius: 10,
                    padding: "6px 12px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    border: "none",
                    background: activeTab === "competitor" ? "rgba(245,158,11,0.2)" : "transparent",
                    color: activeTab === "competitor" ? "#fbbf24" : "#6b7280",
                    transition: "all 0.2s",
                  }}
                >
                  🏪 Competitors
                </button>
                <div style={{ flex: 1 }} />
                {activeTab === "insights" && (
                  <button
                    onClick={generate}
                    disabled={loading}
                    style={{
                      borderRadius: 12,
                      padding: "8px 16px",
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: loading ? "not-allowed" : "pointer",
                      border: "none",
                      background: "linear-gradient(90deg,#7c3aed,#0891b2)",
                      color: "#fff",
                      opacity: loading ? 0.6 : 1,
                      boxShadow: "0 4px 20px rgba(139,92,246,0.3)",
                      transition: "all 0.2s",
                    }}
                  >
                    {loading ? (
                      <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span
                          className="animate-spin"
                          style={{ width: 12, height: 12, borderRadius: "50%", border: "2px solid #fff", borderTopColor: "transparent", display: "inline-block" }}
                        />
                        Fusing…
                      </span>
                    ) : (
                      "Generate ✦"
                    )}
                  </button>
                )}
              </div>

              {/* INSIGHTS TAB */}
              {activeTab === "insights" && (
                <>
                  {insights.length === 0 && !loading && (
                    <div style={{ padding: "40px 0", textAlign: "center" }}>
                      <p style={{ fontSize: 36, marginBottom: 8 }}>🧠</p>
                      <p style={{ fontSize: 13, color: "#4b5563" }}>
                        Hit{" "}
                        <strong style={{ color: "#a78bfa" }}>Generate ✦</strong>{" "}
                        to activate
                      </p>
                      <p style={{ fontSize: 11, color: "#374151" }}>Quad Signal Fusion™ Analysis</p>
                    </div>
                  )}

                  {loading && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="shimmer" style={{ height: 96, borderRadius: 14, background: "#1f2937" }} />
                      ))}
                    </div>
                  )}

                  {revenueImpact && insights.length > 0 && (
                    <div
                      style={{
                        borderRadius: 12,
                        border: "1px solid rgba(6,182,212,0.2)",
                        background: "rgba(6,182,212,0.08)",
                        padding: "10px 14px",
                        marginBottom: 12,
                      }}
                      className="fade-in"
                    >
                      <p style={{ fontSize: 10, color: "#22d3ee", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", margin: "0 0 4px" }}>
                        Total Opportunity
                      </p>
                      <p style={{ fontSize: 18, fontWeight: 900, color: "#67e8f9", margin: 0 }}>{revenueImpact}</p>
                    </div>
                  )}

                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {insights.map((ins, i) => <InsightCard key={i} ins={ins} i={i} />)}
                  </div>
                </>
              )}

              {/* COMPETITOR TAB */}
              {activeTab === "competitor" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {competitors.map((c, i) => {
                    const diff = (((c.ourPrice - c.theirPrice) / c.theirPrice) * 100).toFixed(1)
                    const premium = c.ourPrice > c.theirPrice
                    return (
                      <div
                        key={i}
                        style={{
                          borderRadius: 12,
                          border: `1px solid ${premium ? "rgba(244,63,94,0.2)" : "rgba(34,197,94,0.2)"}`,
                          background: premium ? "rgba(244,63,94,0.05)" : "rgba(34,197,94,0.05)",
                          padding: "12px 14px",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <div>
                            <p style={{ fontSize: 13, fontWeight: 700, margin: "0 0 2px" }}>{c.item}</p>
                            <p style={{ fontSize: 11, color: "#6b7280", margin: 0 }}>vs {c.competitor}</p>
                          </div>
                          <span
                            style={{
                              borderRadius: 999,
                              padding: "3px 10px",
                              fontSize: 10,
                              fontWeight: 800,
                              background: premium ? "rgba(244,63,94,0.2)" : "rgba(34,197,94,0.2)",
                              color: premium ? "#fb7185" : "#4ade80",
                            }}
                          >
                            {premium ? "+" : "−"}{Math.abs(Number(diff))}%
                          </span>
                        </div>
                        <div style={{ display: "flex", gap: 16, marginTop: 8, fontSize: 12 }}>
                          <span style={{ color: "#9ca3af" }}>Ours: ₹{c.ourPrice.toLocaleString("en-IN")}</span>
                          <span style={{ color: "#9ca3af" }}>Theirs: ₹{c.theirPrice.toLocaleString("en-IN")}</span>
                          <span style={{ color: "#fbbf24" }}>
                            {"★".repeat(Math.floor(c.rating))}
                            <span style={{ color: "#1f2937" }}>{"★".repeat(5 - Math.floor(c.rating))}</span>
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </Panel>

            {/* Live Weather */}
            <Panel title="🌤️ Live Weather Signal">
              {weather ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
                    <div>
                      <span style={{ fontSize: 42, fontWeight: 900 }}>{weather.temperature}°</span>
                      <span style={{ fontSize: 14, color: "#9ca3af", marginLeft: 4 }}>C</span>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <p style={{ fontSize: 13, color: "#d1d5db", margin: "0 0 2px" }}>{weather.description}</p>
                      <p style={{ fontSize: 11, color: "#6b7280", margin: 0 }}>Wind {weather.windspeed} km/h</p>
                    </div>
                  </div>
                  <div
                    style={{
                      borderRadius: 12,
                      border: "1px solid rgba(6,182,212,0.2)",
                      background: "rgba(6,182,212,0.08)",
                      padding: "10px 14px",
                    }}
                  >
                    <p style={{ fontSize: 10, color: "#0e7490", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", margin: "0 0 4px" }}>
                      Weather Impact Analysis
                    </p>
                    <p style={{ fontSize: 12, color: "#67e8f9", lineHeight: 1.6, margin: 0 }}>
                      {getWeatherImpact(weather)}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="shimmer" style={{ height: 100, borderRadius: 12, background: "#1f2937" }} />
              )}
            </Panel>

            {/* What-If Simulator */}
            <Panel title="🔮 What-If Scenario Simulator">
              <p style={{ fontSize: 11, color: "#4b5563", marginBottom: 12 }}>
                Ask business questions using natural language. AI analyses inventory, weather, and competitor data.
              </p>
              <input
                value={whatIfQ}
                onChange={(e) => setWhatIfQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && askWhatIf()}
                placeholder='e.g. "What if I discount earbuds by 20%?"'
                style={{
                  width: "100%",
                  borderRadius: 12,
                  border: "1px solid #374151",
                  background: "rgba(31,41,55,0.8)",
                  color: "#f9fafb",
                  padding: "10px 14px",
                  fontSize: 13,
                  outline: "none",
                  marginBottom: 8,
                  boxSizing: "border-box",
                  transition: "border-color 0.2s",
                }}
              />
              <button
                onClick={askWhatIf}
                disabled={whatIfLoading || !whatIfQ.trim()}
                style={{
                  width: "100%",
                  borderRadius: 12,
                  border: "1px solid #374151",
                  background: "#1f2937",
                  color: "#f9fafb",
                  padding: "10px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: whatIfLoading || !whatIfQ.trim() ? "not-allowed" : "pointer",
                  opacity: whatIfLoading || !whatIfQ.trim() ? 0.5 : 1,
                  marginBottom: 10,
                  transition: "all 0.2s",
                }}
              >
                {whatIfLoading ? "Simulating…" : "Run Scenario →"}
              </button>

              {/* Sample prompts */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {[
                  "What if rain continues for a week?",
                  "Should I run a weekend flash sale?",
                  "What to do about earbuds stockout?",
                ].map((q, i) => (
                  <button
                    key={i}
                    onClick={() => setWhatIfQ(q)}
                    style={{
                      borderRadius: 8,
                      border: "1px solid #1f2937",
                      background: "#111827",
                      color: "#6b7280",
                      padding: "4px 10px",
                      fontSize: 10,
                      cursor: "pointer",
                      transition: "all 0.2s",
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>

              {whatIfA && (
                <div
                  className="fade-in"
                  style={{
                    borderRadius: 12,
                    border: "1px solid rgba(139,92,246,0.2)",
                    background: "rgba(139,92,246,0.08)",
                    padding: "12px 14px",
                    marginTop: 12,
                  }}
                >
                  <p style={{ fontSize: 10, color: "#7c3aed", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", margin: "0 0 6px" }}>
                    Scenario Result
                  </p>
                  <p style={{ fontSize: 13, color: "#d1d5db", lineHeight: 1.6, margin: 0 }}>{whatIfA}</p>
                </div>
              )}
            </Panel>
          </div>
        </div>

        {/* ── FULL INVENTORY TABLE ── */}
        <div style={{ marginTop: 20 }}>
          <Panel title="📋 Complete Inventory Intelligence View">
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #1f2937", color: "#6b7280", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    {["SKU", "Item", "Category", "Stock", "Price", "Vel.", "Trend", "Margin", "Supply", "Status"].map((h) => (
                      <th key={h} style={{ padding: "10px 12px", textAlign: h === "Stock" || h === "Price" || h === "Vel." || h === "Margin" || h === "Supply" ? "right" : "left", fontWeight: 600 }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {inventory.map((item) => {
                    const status = item.daysOfSupply <= 2 ? "critical" : item.currentStock > item.maxStock ? "overstock" : "healthy"
                    const statusColors: Record<string, { bg: string; text: string }> = {
                      critical:  { bg: "rgba(244,63,94,0.2)",  text: "#fb7185" },
                      overstock: { bg: "rgba(245,158,11,0.2)", text: "#fbbf24" },
                      healthy:   { bg: "rgba(34,197,94,0.2)",  text: "#4ade80" },
                    }
                    const sc = statusColors[status]
                    return (
                      <tr
                        key={item.id}
                        style={{ borderBottom: "1px solid rgba(31,41,55,0.5)", transition: "background 0.15s" }}
                        onMouseOver={(e) => { (e.currentTarget as HTMLTableRowElement).style.background = "rgba(31,41,55,0.4)" }}
                        onMouseOut={(e)  => { (e.currentTarget as HTMLTableRowElement).style.background = "transparent" }}
                      >
                        <td style={{ padding: "10px 12px", fontFamily: "monospace", fontSize: 11, color: "#6b7280" }}>{item.id}</td>
                        <td style={{ padding: "10px 12px", fontWeight: 600 }}>{item.name}</td>
                        <td style={{ padding: "10px 12px", color: "#9ca3af" }}>{item.category}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }}>
                          <span style={{ color: item.currentStock <= item.maxStock * 0.2 ? "#f43f5e" : item.currentStock > item.maxStock ? "#f59e0b" : "#f9fafb" }}>
                            {item.currentStock}
                          </span>
                          <span style={{ color: "#374151" }}>/{item.maxStock}</span>
                        </td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }}>₹{item.sellingPrice.toLocaleString("en-IN")}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right", color: "#9ca3af" }}>{item.dailySalesVelocity}/d</td>
                        <td style={{ padding: "10px 12px", textAlign: "center" }}>
                          {item.weeklyTrend === "up" ? "📈" : item.weeklyTrend === "down" ? "📉" : "➡️"}
                        </td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }}>{item.sellingPrice > 0 ? (((item.sellingPrice - item.costPrice) / item.sellingPrice) * 100).toFixed(0) : 0}%</td>
                        <td style={{ padding: "10px 12px", textAlign: "right", fontFamily: "monospace" }}>
                          <span style={{ color: item.daysOfSupply <= 2 ? "#f43f5e" : item.daysOfSupply <= 5 ? "#f59e0b" : "#4ade80", fontWeight: 700 }}>
                            {item.daysOfSupply}d
                          </span>
                        </td>
                        <td style={{ padding: "10px 12px", textAlign: "center" }}>
                          <span style={{ borderRadius: 999, padding: "3px 10px", fontSize: 10, fontWeight: 700, background: sc.bg, color: sc.text }}>
                            {status.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        {/* ── ACTION QUEUE (after generate) ── */}
        {insights.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <Panel title="⚡ Smart Action Queue">
              <div className="action-grid" style={{ display: "grid", gap: 12 }}>
                {insights.map((ins, i) => {
                  const borders: Record<string, string> = { high: "rgba(244,63,94,0.25)", medium: "rgba(245,158,11,0.25)", low: "rgba(34,197,94,0.25)" }
                  const bgs:     Record<string, string> = { high: "rgba(244,63,94,0.06)",  medium: "rgba(245,158,11,0.06)",  low: "rgba(34,197,94,0.06)"  }
                  const dots:    Record<string, string> = { high: "#f43f5e", medium: "#f59e0b", low: "#22c55e" }
                  return (
                    <div
                      key={i}
                      className="fade-in"
                      style={{
                        borderRadius: 14,
                        border: `1px solid ${borders[ins.urgency] ?? borders.low}`,
                        background: bgs[ins.urgency] ?? bgs.low,
                        padding: "14px 16px",
                        animationDelay: `${i * 100}ms`,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                        <span style={{ fontSize: 10, fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>{ins.type}</span>
                        <span
                          className={ins.urgency === "high" ? "animate-pulse" : ""}
                          style={{ width: 10, height: 10, borderRadius: "50%", background: dots[ins.urgency] ?? dots.low, display: "inline-block" }}
                        />
                      </div>
                      <p style={{ fontSize: 13, fontWeight: 700, margin: "0 0 6px" }}>{ins.item}</p>
                      <p style={{ fontSize: 12, color: "#9ca3af", margin: "0 0 10px", lineHeight: 1.5 }}>{ins.action}</p>
                      <p style={{ fontSize: 12, fontWeight: 700, color: "#22d3ee", margin: "0 0 12px" }}>↗ {ins.expectedImpact}</p>
                      <button
                        style={{
                          width: "100%",
                          padding: "8px",
                          borderRadius: 10,
                          border: "1px solid #374151",
                          background: "#1f2937",
                          color: "#f9fafb",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                          transition: "all 0.2s",
                        }}
                      >
                        Apply Action →
                      </button>
                    </div>
                  )
                })}
              </div>
            </Panel>
          </div>
        )}

        {/* Footer */}
        <footer style={{ textAlign: "center", padding: "32px 0 16px", fontSize: 12, color: "#374151" }}>
          Built by{" "}
          <strong style={{ color: "#8b5cf6" }}>Team Nexora</strong>{" "}
          · OmniSight v2.0 · Quad Signal Fusion™
        </footer>
      </main>

      {/* ── RESPONSIVE GRID CSS ── */}
      <style>{`
        @media (min-width: 640px) {
          .sm-show { display: block !important; }
        }
        @media (min-width: 1024px) {
          .kpi-grid    { grid-template-columns: repeat(5, 1fr) !important; }
          .main-grid   { grid-template-columns: 2fr 1fr !important; }
          .action-grid { grid-template-columns: repeat(3, 1fr) !important; }
        }
        @media (min-width: 640px) {
          .action-grid { grid-template-columns: repeat(2, 1fr); }
        }
        button:hover { opacity: 0.88; }
        input:focus  { border-color: #7c3aed !important; box-shadow: 0 0 0 3px rgba(124,58,237,0.15); }
      `}</style>
    </div>
  )
}