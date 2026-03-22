"use client"

import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"

const NAV_ITEMS = [
    { href: "/",          label: "Overview",  icon: "◉" },
    { href: "/inventory", label: "Inventory", icon: "📦" },
    { href: "/sales",     label: "Sales",     icon: "💰" },
]

interface NavBarProps {
    storeName?: string
    email?: string
}

export default function NavBar({ storeName, email }: NavBarProps) {
    const pathname = usePathname()
    const router   = useRouter()
    const [loggingOut, setLoggingOut] = useState(false)

    // Don't show on auth pages
    if (pathname === "/login" || pathname === "/register") return null

    async function logout() {
        setLoggingOut(true)
        await fetch("/api/auth/logout", { method: "POST" })
        router.push("/login")
        router.refresh()
    }

    return (
        <nav style={{ position: "sticky", top: 0, zIndex: 50, borderBottom: "1px solid #1f2937", background: "rgba(3,7,18,0.9)", backdropFilter: "blur(20px)" }}>
            <div style={{ maxWidth: 1440, margin: "0 auto", padding: "0 24px", display: "flex", alignItems: "center", height: 56, gap: 24 }}>
                {/* Logo */}
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 10, background: "linear-gradient(135deg,#8b5cf6,#06b6d4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 900, boxShadow: "0 0 20px rgba(139,92,246,0.35)", animation: "pulseRing 2s infinite" }}>◉</div>
                    <span style={{ fontSize: 16, fontWeight: 900, background: "linear-gradient(90deg,#a78bfa,#22d3ee)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>OmniSight</span>
                </div>

                {/* Tab navigation */}
                <div style={{ display: "flex", gap: 4, flex: 1 }}>
                    {NAV_ITEMS.map(({ href, label, icon }) => {
                        const active = pathname === href
                        return (
                            <a
                                key={href}
                                href={href}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 6,
                                    padding: "6px 14px",
                                    borderRadius: 10,
                                    fontSize: 13,
                                    fontWeight: active ? 700 : 500,
                                    color: active ? "#a78bfa" : "#6b7280",
                                    background: active ? "rgba(139,92,246,0.12)" : "transparent",
                                    textDecoration: "none",
                                    transition: "all 0.2s",
                                    border: `1px solid ${active ? "rgba(139,92,246,0.25)" : "transparent"}`,
                                }}
                            >
                                <span>{icon}</span>
                                <span>{label}</span>
                            </a>
                        )
                    })}
                </div>

                {/* Right side: store + logout */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
                    {storeName && (
                        <div style={{ textAlign: "right", display: "block" }}>
                            <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#f9fafb" }}>{storeName}</p>
                            {email && <p style={{ margin: 0, fontSize: 10, color: "#6b7280" }}>{email}</p>}
                        </div>
                    )}
                    <span style={{ display: "flex", alignItems: "center", gap: 5, borderRadius: 999, border: "1px solid rgba(16,185,129,0.3)", background: "rgba(16,185,129,0.08)", padding: "5px 10px" }}>
                        <span className="animate-pulse" style={{ width: 6, height: 6, borderRadius: "50%", background: "#34d399", display: "inline-block" }} />
                        <span style={{ fontSize: 10, fontWeight: 700, color: "#34d399" }}>LIVE</span>
                    </span>
                    <button
                        onClick={logout}
                        disabled={loggingOut}
                        style={{ borderRadius: 10, border: "1px solid #374151", background: "transparent", color: "#6b7280", padding: "6px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", transition: "all 0.2s" }}
                    >
                        {loggingOut ? "…" : "Logout"}
                    </button>
                </div>
            </div>
        </nav>
    )
}
