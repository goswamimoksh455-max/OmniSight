import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import NavBarLoader from "@/components/NavBarLoader"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "OmniSight | Retail Intelligence Platform",
  description: "AI-Powered Quad Signal Fusion for Real-Time Retail Intelligence — Team Nexora",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className} suppressHydrationWarning>
        <NavBarLoader />
        {children}
      </body>
    </html>
  )
}