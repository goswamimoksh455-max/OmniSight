// lib/auth.ts
import crypto from "crypto"
import { sessions } from "./serverStore"

const SECRET = process.env.AUTH_SECRET ?? "omnisight-nexora-2025-secret"

export function hashPassword(password: string): string {
    return crypto.createHmac("sha256", SECRET).update(password).digest("hex")
}

export function verifyPassword(password: string, hash: string): boolean {
    return hashPassword(password) === hash
}

export function createSession(userId: string): string {
    const token = crypto.randomBytes(32).toString("hex")
    sessions.set(token, userId)
    // Auto-expire after 7 days
    setTimeout(() => sessions.delete(token), 7 * 24 * 60 * 60 * 1000)
    return token
}

export function getSessionUserId(token: string): string | undefined {
    return sessions.get(token)
}

export function deleteSession(token: string): void {
    sessions.delete(token)
}

export function generateId(): string {
    return crypto.randomBytes(8).toString("hex").toUpperCase()
}
