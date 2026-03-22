// lib/serverStore.ts
// NOTE: This file only keeps the in-memory SESSION store.
// All persistent data (users, inventory, sales) is now in DynamoDB via lib/db.ts

declare global {
    // eslint-disable-next-line no-var
    var __sessions: Map<string, string> | undefined
}

if (!global.__sessions) {
    global.__sessions = new Map()
}

/** token → userId, survives hot-reload */
export const sessions = global.__sessions!
