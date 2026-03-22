"use client"

import { useState, FormEvent } from "react"
import { useRouter } from "next/navigation"

export default function LoginPage() {
    const router = useRouter()
    const [email, setEmail]       = useState("")
    const [password, setPassword] = useState("")
    const [error, setError]       = useState("")
    const [loading, setLoading]   = useState(false)

    async function handleSubmit(e: FormEvent) {
        e.preventDefault()
        setError("")
        setLoading(true)
        try {
            const res  = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password }),
            })
            const data = await res.json()
            if (!res.ok) { setError(data.error || "Login failed"); return }
            router.push("/")
            router.refresh()
        } catch {
            setError("Network error — please try again")
        } finally {
            setLoading(false)
        }
    }

    function fillDemo() { setEmail("demo@omnisight.com"); setPassword("demo123") }

    return (
        <div style={{ minHeight: "100vh", background: "radial-gradient(ellipse at 20% 50%, rgba(139,92,246,0.12) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(6,182,212,0.08) 0%, transparent 60%), #030712", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
            <div style={{ width: "100%", maxWidth: 420 }}>
                {/* Logo */}
                <div style={{ textAlign: "center", marginBottom: 32 }}>
                    <div style={{ width: 56, height: 56, borderRadius: 16, background: "linear-gradient(135deg,#8b5cf6,#06b6d4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 900, margin: "0 auto 16px", boxShadow: "0 0 40px rgba(139,92,246,0.4)" }}>◉</div>
                    <h1 style={{ margin: 0, fontSize: 28, fontWeight: 900, background: "linear-gradient(90deg,#a78bfa,#22d3ee)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>OmniSight</h1>
                    <p style={{ margin: "6px 0 0", fontSize: 13, color: "#6b7280" }}>Retail Intelligence Platform</p>
                </div>

                {/* Card */}
                <div style={{ background: "rgba(17,24,39,0.8)", border: "1px solid #1f2937", borderRadius: 20, padding: 32, backdropFilter: "blur(20px)" }}>
                    <h2 style={{ margin: "0 0 24px", fontSize: 20, fontWeight: 700, color: "#f9fafb" }}>Sign in to your store</h2>

                    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <div>
                            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#9ca3af", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.05em" }}>Email</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="owner@yourstore.com"
                                required
                                style={{ width: "100%", border: "1px solid #374151", borderRadius: 10, background: "#111827", color: "#f9fafb", padding: "12px 14px", fontSize: 14, outline: "none", boxSizing: "border-box", transition: "border-color 0.2s" }}
                                onFocus={(e) => { e.target.style.borderColor = "#7c3aed" }}
                                onBlur={(e)  => { e.target.style.borderColor = "#374151" }}
                            />
                        </div>
                        <div>
                            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#9ca3af", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.05em" }}>Password</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                required
                                style={{ width: "100%", border: "1px solid #374151", borderRadius: 10, background: "#111827", color: "#f9fafb", padding: "12px 14px", fontSize: 14, outline: "none", boxSizing: "border-box", transition: "border-color 0.2s" }}
                                onFocus={(e) => { e.target.style.borderColor = "#7c3aed" }}
                                onBlur={(e)  => { e.target.style.borderColor = "#374151" }}
                            />
                        </div>

                        {error && (
                            <div style={{ borderRadius: 10, background: "rgba(244,63,94,0.1)", border: "1px solid rgba(244,63,94,0.3)", padding: "10px 14px", fontSize: 13, color: "#fb7185" }}>
                                ⚠️ {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            style={{ borderRadius: 12, border: "none", background: "linear-gradient(90deg,#7c3aed,#0891b2)", color: "#fff", padding: "13px", fontSize: 14, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1, transition: "all 0.2s", marginTop: 4 }}
                        >
                            {loading ? "Signing in…" : "Sign In →"}
                        </button>
                    </form>

                    {/* Demo shortcut */}
                    <div style={{ marginTop: 20, padding: "12px 14px", borderRadius: 10, background: "rgba(6,182,212,0.08)", border: "1px solid rgba(6,182,212,0.2)" }}>
                        <p style={{ margin: "0 0 8px", fontSize: 11, color: "#22d3ee", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>🚀 Quick Demo Access</p>
                        <p style={{ margin: "0 0 10px", fontSize: 12, color: "#9ca3af" }}>demo@omnisight.com / demo123</p>
                        <button onClick={fillDemo} style={{ borderRadius: 8, border: "1px solid rgba(6,182,212,0.3)", background: "transparent", color: "#22d3ee", padding: "6px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                            Fill demo credentials
                        </button>
                    </div>
                </div>

                <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "#6b7280" }}>
                    New to OmniSight?{" "}
                    <a href="/register" style={{ color: "#a78bfa", fontWeight: 600, textDecoration: "none" }}>Create your store →</a>
                </p>
            </div>
        </div>
    )
}
