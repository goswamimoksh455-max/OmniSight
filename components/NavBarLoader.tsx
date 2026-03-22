// components/NavBarLoader.tsx
// Server component: reads session, fetches user from DynamoDB, passes to NavBar

import { cookies } from "next/headers"
import { getUserById } from "@/lib/db"
import { getSessionUserId } from "@/lib/auth"
import NavBar from "./NavBar"

export default async function NavBarLoader() {
    try {
        const cookieStore = await cookies()
        const token = cookieStore.get("omnisight_session")?.value
        if (!token) return <NavBar />

        const userId = getSessionUserId(token)
        if (!userId) return <NavBar />

        const user = await getUserById(userId)
        if (!user) return <NavBar />

        return <NavBar storeName={user.storeName} email={user.email} />
    } catch {
        return <NavBar />
    }
}
