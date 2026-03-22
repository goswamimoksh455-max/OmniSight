// lib/dynamo.ts
// AWS DynamoDB v3 client — singleton pattern for Next.js server runtime

import {
    DynamoDBClient,
    CreateTableCommand,
    ResourceInUseException,
} from "@aws-sdk/client-dynamodb"
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb"

const REGION  = process.env.AWS_REGION       ?? "ap-south-1"
const ENDPOINT = process.env.DYNAMO_ENDPOINT  // set only for local DynamoDB

function buildClient(): DynamoDBClient {
    return new DynamoDBClient({
        region: REGION,
        ...(ENDPOINT ? { endpoint: ENDPOINT } : {}),
        credentials: {
            accessKeyId:     process.env.AWS_ACCESS_KEY_ID     ?? "",
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "",
        },
    })
}

// ── Singleton to survive Next.js hot-reload ────────────────────────────────
declare global {
    // eslint-disable-next-line no-var
    var __dynamoClient: DynamoDBClient | undefined
    // eslint-disable-next-line no-var
    var __dynamoDoc: DynamoDBDocumentClient | undefined
    // eslint-disable-next-line no-var
    var __dynamoReady: boolean | undefined
}

if (!global.__dynamoClient) {
    global.__dynamoClient = buildClient()
    global.__dynamoDoc = DynamoDBDocumentClient.from(global.__dynamoClient, {
        marshallOptions:   { removeUndefinedValues: true, convertEmptyValues: true },
        unmarshallOptions: { wrapNumbers: false },
    })
    global.__dynamoReady = false
}

export const dynamo    = global.__dynamoClient!
export const dynamoDoc = global.__dynamoDoc!

// ── Table names (configurable via env) ────────────────────────────────────
export const TABLES = {
    users:     process.env.DYNAMO_TABLE_USERS     ?? "omnisight_users",
    inventory: process.env.DYNAMO_TABLE_INVENTORY ?? "omnisight_inventory",
    sales:     process.env.DYNAMO_TABLE_SALES     ?? "omnisight_sales",
} as const

// ── Ensure all tables exist (idempotent) ──────────────────────────────────
async function createTableIfNeeded(
    name: string,
    pk: string,
    sk?: string
): Promise<void> {
    const keySchema = sk
        ? [
              { AttributeName: pk, KeyType: "HASH" },
              { AttributeName: sk, KeyType: "RANGE" },
          ]
        : [{ AttributeName: pk, KeyType: "HASH" }]

    const attrDefs = sk
        ? [
              { AttributeName: pk, AttributeType: "S" },
              { AttributeName: sk, AttributeType: "S" },
          ]
        : [{ AttributeName: pk, AttributeType: "S" }]

    try {
        await dynamo.send(
            new CreateTableCommand({
                TableName:            name,
                KeySchema:            keySchema as any,
                AttributeDefinitions: attrDefs as any,
                BillingMode:          "PAY_PER_REQUEST",
            })
        )
        console.log(`[DynamoDB] Created table: ${name}`)
    } catch (err: any) {
        if (err.name === "ResourceInUseException" || err instanceof ResourceInUseException) {
            // Table already exists — fine
        } else {
            console.error(`[DynamoDB] Failed to create table ${name}:`, err.message)
        }
    }
}

/** Call once on cold start to ensure tables exist */
export async function ensureTables(): Promise<void> {
    if (global.__dynamoReady) return
    await Promise.all([
        createTableIfNeeded(TABLES.users,     "userId"),
        createTableIfNeeded(TABLES.inventory, "userId", "ItemId"),
        createTableIfNeeded(TABLES.sales,     "userId", "SaleId"),
    ])
    global.__dynamoReady = true
}
