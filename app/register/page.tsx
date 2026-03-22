"use client"
import { useState, FormEvent } from "react"
import { useRouter } from "next/navigation"

const STEPS = ["Account", "Store Info", "Launch 🚀"]

export default function RegisterPage() {
    const router = useRouter()
    const [step, setStep]             = useState(0)
    const [email, setEmail]           = useState("")
    const [password, setPassword]     = useState("")
    const [confirm, setConfirm]       = useState("")
    const [storeName, setStoreName]   = useState("")
    const [storeLocation, setStoreLocation] = useState("")
    const [storeSqft, setStoreSqft]   = useState("")
    const [storeType, setStoreType]   = useState("Electronics Retail")
    const [error, setError]           = useState("")
    const [loading, setLoading]       = useState(false)

    function nextStep(e: FormEvent) {
        e.preventDefault()
        setError("")
        if (step === 0 && password !== confirm) { setError("Passwords do not match"); return }
        if (step === 0 && password.length < 6)  { setError("Password must be at least 6 characters"); return }
        if (step < STEPS.length - 1) setStep(step + 1)
    }

    async function handleSubmit(e: FormEvent) {
        e.preventDefault()
        setLoading(true)
        setError("")
        try {
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password, storeName, storeLocation, storeSqft, storeType }),
            })
            const data = await res.json()
            if (!res.ok) { setError(data.error || "Registration failed"); setLoading(false); return }
            router.push("/")
            router.refresh()
        } catch {
            setError("Network error — please try again")
            setLoading(false)
        }
    }

    const inputStyle = {
        width: "100%", border: "1px solid #374151", borderRadius: 10, background: "#111827",
        color: "#f9fafb", padding: "12px 14px", fontSize: 14, outline: "none", boxSizing: "border-box" as const,
    }

    const labelStyle = {
        display: "block" as const, fontSize: 12, fontWeight: 600, color: "#9ca3af",
        marginBottom: 6, textTransform: "uppercase" as const, letterSpacing: "0.05em",
    }

    return (
        <div style={{ minHeight: "100vh", background: "radial-gradient(ellipse at 20% 50%, rgba(139,92,246,0.12) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(6,182,212,0.08) 0%, transparent 60%), #030712", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
            <div style={{ width: "100%", maxWidth: 480 }}>
                {/* Logo */}
                <div style={{ textAlign: "center", marginBottom: 28 }}>
                    <div style={{ width: 48, height: 48, borderRadius: 14, background: "linear-gradient(135deg,#8b5cf6,#06b6d4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 900, margin: "0 auto 12px", boxShadow: "0 0 30px rgba(139,92,246,0.4)" }}>◉</div>
                    <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900, background: "linear-gradient(90deg,#a78bfa,#22d3ee)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Create Your Store</h1>
                </div>

                {/* Progress */}
                <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
                    {STEPS.map((s, i) => (
                        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                            <div style={{ width: "100%", height: 3, borderRadius: 3, background: i <= step ? "linear-gradient(90deg,#7c3aed,#0891b2)" : "#1f2937", transition: "background 0.3s" }} />
                            <span style={{ fontSize: 11, color: i === step ? "#a78bfa" : i < step ? "#22d3ee" : "#4b5563", fontWeight: i === step ? 700 : 500 }}>{s}</span>
                        </div>
                    ))}
                </div>

                {/* Card */}
                <div style={{ background: "rgba(17,24,39,0.85)", border: "1px solid #1f2937", borderRadius: 20, padding: 32, backdropFilter: "blur(20px)" }}>
                    {/* STEP 0: Account */}
                    {step === 0 && (
                        <form onSubmit={nextStep} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 700 }}>Account Details</h2>
                            <p style={{ margin: "0 0 8px", fontSize: 13, color: "#6b7280" }}>Create your inventory owner account</p>
                            <div>
                                <label style={labelStyle}>Email Address</label>
                                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@yourstore.com" required style={inputStyle} />
                            </div>
                            <div>
                                <label style={labelStyle}>Password</label>
                                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min. 6 characters" required style={inputStyle} />
                            </div>
                            <div>
                                <label style={labelStyle}>Confirm Password</label>
                                <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat password" required style={inputStyle} />
                            </div>
                            {error && <div style={{ borderRadius: 10, background: "rgba(244,63,94,0.1)", border: "1px solid rgba(244,63,94,0.3)", padding: "10px 14px", fontSize: 13, color: "#fb7185" }}>⚠️ {error}</div>}
                            <button type="submit" style={{ borderRadius: 12, border: "none", background: "linear-gradient(90deg,#7c3aed,#0891b2)", color: "#fff", padding: 13, fontSize: 14, fontWeight: 700, cursor: "pointer", marginTop: 4 }}>Continue →</button>
                        </form>
                    )}

                    {/* STEP 1: Store Info */}
                    {step === 1 && (
                        <form onSubmit={nextStep} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                            <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 700 }}>Store Information</h2>
                            <p style={{ margin: "0 0 8px", fontSize: 13, color: "#6b7280" }}>Tell us about your store</p>
                            <div>
                                <label style={labelStyle}>Store Name</label>
                                <input type="text" value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="e.g. Urban Bazaar Electronics" required style={inputStyle} />
                            </div>
                            <div>
                                <label style={labelStyle}>Location / Address</label>
                                <input type="text" value={storeLocation} onChange={(e) => setStoreLocation(e.target.value)} placeholder="e.g. Connaught Place, New Delhi" style={inputStyle} />
                            </div>
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                                <div>
                                    <label style={labelStyle}>Area (sq ft)</label>
                                    <input type="number" value={storeSqft} onChange={(e) => setStoreSqft(e.target.value)} placeholder="2000" style={inputStyle} />
                                </div>
                                <div>
                                    <label style={labelStyle}>Store Type</label>
                                    <select value={storeType} onChange={(e) => setStoreType(e.target.value)} style={{ ...inputStyle, cursor: "pointer" }}>
                                        {["Electronics Retail", "Grocery", "Clothing", "Pharmacy", "General Store", "Books & Stationery"].map((t) => (
                                            <option key={t} value={t} style={{ background: "#111827" }}>{t}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                                <button type="button" onClick={() => setStep(0)} style={{ flex: 1, borderRadius: 12, border: "1px solid #374151", background: "transparent", color: "#9ca3af", padding: 13, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>← Back</button>
                                <button type="submit" style={{ flex: 2, borderRadius: 12, border: "none", background: "linear-gradient(90deg,#7c3aed,#0891b2)", color: "#fff", padding: 13, fontSize: 14, fontWeight: 700, cursor: "pointer" }}>Continue →</button>
                            </div>
                        </form>
                    )}

                    {/* STEP 2: Launch */}
                    {step === 2 && (
                        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20, textAlign: "center" }}>
                            <div>
                                <div style={{ fontSize: 48, marginBottom: 12 }}>🚀</div>
                                <h2 style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 700 }}>Ready to Launch!</h2>
                                <p style={{ margin: 0, fontSize: 13, color: "#6b7280" }}>Your store will be pre-loaded with sample inventory to get you started. You can edit or replace all items.</p>
                            </div>
                            <div style={{ borderRadius: 12, background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.2)", padding: "14px 16px", textAlign: "left" }}>
                                <p style={{ margin: "0 0 6px", fontSize: 11, color: "#a78bfa", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>What you get instantly</p>
                                {["10 pre-loaded SKUs ready to manage", "Real-time weather demand forecasting", "AI Quad Signal Fusion™ insights", "Competitor pricing intelligence", "P&L tracking from first sale"].map((f) => (
                                    <p key={f} style={{ margin: "4px 0", fontSize: 12, color: "#d1d5db" }}>✅ {f}</p>
                                ))}
                            </div>
                            {error && <div style={{ borderRadius: 10, background: "rgba(244,63,94,0.1)", border: "1px solid rgba(244,63,94,0.3)", padding: "10px 14px", fontSize: 13, color: "#fb7185" }}>⚠️ {error}</div>}
                            <div style={{ display: "flex", gap: 10 }}>
                                <button type="button" onClick={() => setStep(1)} style={{ flex: 1, borderRadius: 12, border: "1px solid #374151", background: "transparent", color: "#9ca3af", padding: 13, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>← Back</button>
                                <button type="submit" disabled={loading} style={{ flex: 2, borderRadius: 12, border: "none", background: "linear-gradient(90deg,#7c3aed,#0891b2)", color: "#fff", padding: 13, fontSize: 14, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1 }}>
                                    {loading ? "Creating your store…" : "Launch My Store →"}
                                </button>
                            </div>
                        </form>
                    )}
                </div>

                <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "#6b7280" }}>
                    Already have an account?{" "}
                    <a href="/login" style={{ color: "#a78bfa", fontWeight: 600, textDecoration: "none" }}>Sign in →</a>
                </p>
            </div>
        </div>
    )
}
