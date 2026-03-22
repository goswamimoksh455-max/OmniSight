const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, PutCommand } = require("@aws-sdk/lib-dynamodb");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

// Manually parse .env.local just in case the --env-file flag was missed or Node version is older
const envPath = path.join(__dirname, ".env.local");
if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf-8");
    envContent.split("\n").forEach(line => {
        const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
        if (match) {
            const key = match[1];
            let value = match[2] || "";
            if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
            if (!process.env[key]) process.env[key] = value;
        }
    });
}

const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

if (!accessKeyId || accessKeyId === "YOUR_AWS_ACCESS_KEY_ID" || !secretAccessKey || secretAccessKey === "YOUR_AWS_SECRET_ACCESS_KEY") {
    console.error("❌ ERROR: Missing or invalid AWS Credentials.");
    console.error("👉 Please open `.env.local` and add your real AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY before running this script.");
    process.exit(1);
}

// 1. Setup AWS Client
const client = new DynamoDBClient({
    region: process.env.AWS_REGION || "ap-south-1",
    credentials: {
        accessKeyId: accessKeyId,
        secretAccessKey: secretAccessKey,
    },
});

const docClient = DynamoDBDocumentClient.from(client);

// 2. Constants & Helpers
const DEMO_USER_ID = "DEMO-USER-999";
const DEMO_EMAIL = "demo@omnisight.com";
const DEMO_PASSWORD = "demo123";
const AUTH_SECRET = process.env.AUTH_SECRET || "omnisight-nexora-2025-secret";

function hashPassword(password) {
    return crypto.createHmac("sha256", AUTH_SECRET).update(password).digest("hex");
}

function generateId() {
    return crypto.randomBytes(8).toString("hex").toUpperCase();
}

function getTodayString() {
    return new Date().toISOString().split("T")[0]; // YYYY-MM-DD
}

function getHourlyTime(hourOffset) {
    const d = new Date();
    d.setHours(d.getHours() - hourOffset, Math.floor(Math.random() * 60), 0);
    return d.toISOString();
}

// 3. Demo Data Payloads
const demoUser = {
    userId: DEMO_USER_ID,
    email: DEMO_EMAIL,
    passwordHash: hashPassword(DEMO_PASSWORD),
    storeName: "Urban Bazaar Electronics",
    storeLocation: "Connaught Place, New Delhi",
    storeSqft: "2400",
    storeType: "Electronics Retail",
    lat: 28.6315,
    lon: 77.2167,
    createdAt: new Date().toISOString(),
};

const demoInventory = [
    {
        name: "Pro Sound Wireless Earbuds",
        category: "Audio",
        currentStock: 45,
        minStock: 15,
        maxStock: 100,
        costPrice: 900,
        sellingPrice: 2499,
        dailySalesVelocity: 8,
        weeklyTrend: "up"
    },
    {
        name: "USB-C Fast Charger 65W",
        category: "Accessories",
        currentStock: 120,
        minStock: 30,
        maxStock: 200,
        costPrice: 400,
        sellingPrice: 999,
        dailySalesVelocity: 15,
        weeklyTrend: "stable"
    },
    {
        name: "PowerBank 10000mAh",
        category: "Accessories",
        currentStock: 5, // CRITICAL STOCK TO TRIGGER AI WARNING
        minStock: 20,
        maxStock: 150,
        costPrice: 650,
        sellingPrice: 1499,
        dailySalesVelocity: 12,
        weeklyTrend: "up"
    },
    {
        name: "Smart Fitness Watch",
        category: "Wearables",
        currentStock: 150, // OVERSTOCK TO TRIGGER AI WARNING
        minStock: 10,
        maxStock: 80,
        costPrice: 1200,
        sellingPrice: 3499,
        dailySalesVelocity: 2,
        weeklyTrend: "down"
    }
].map((item, index) => ({
    userId: DEMO_USER_ID,
    itemId: `ITEM-DEMO-00${index + 1}`,
    name: item.name,
    category: item.category,
    sku: `SKU-00${index + 1}`,
    currentStock: item.currentStock,
    minStock: item.minStock,
    maxStock: item.maxStock,
    costPrice: item.costPrice,
    sellingPrice: item.sellingPrice,
    dailySalesVelocity: item.dailySalesVelocity,
    weeklyTrend: item.weeklyTrend,
    supplier: "TechWholesale India",
    lastRestocked: getTodayString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
}));

// Create a few sales spanning the last 5 hours to make the chart look nice
const demoSales = [
    { itemIdx: 0, qty: 2, hoursAgo: 4 },
    { itemIdx: 1, qty: 3, hoursAgo: 3 },
    { itemIdx: 2, qty: 1, hoursAgo: 2 },
    { itemIdx: 1, qty: 2, hoursAgo: 1 },
    { itemIdx: 0, qty: 1, hoursAgo: 0 }, // sold just now
].map((s) => {
    const item = demoInventory[s.itemIdx];
    return {
        userId: DEMO_USER_ID,
        saleId: generateId(),
        itemId: item.itemId,
        itemName: item.name,
        quantity: s.qty,
        sellingPrice: item.sellingPrice,
        costPrice: item.costPrice,
        revenue: item.sellingPrice * s.qty,
        profit: (item.sellingPrice - item.costPrice) * s.qty,
        soldAt: getHourlyTime(s.hoursAgo)
    };
});

// 4. Execution Logic
async function seedDatabase() {
    console.log("🚀 Seeding DynamoDB with Demo Data...");

    try {
        // Create User
        await docClient.send(new PutCommand({
            TableName: "omnisight_users",
            Item: demoUser
        }));
        console.log("✅ Created Demo User");

        // Create Inventory
        for (const item of demoInventory) {
            await docClient.send(new PutCommand({
                TableName: "omnisight_inventory",
                Item: item
            }));
            console.log(`✅ Added Inventory: ${item.name}`);
        }

        // Create Sales
        for (const sale of demoSales) {
            await docClient.send(new PutCommand({
                TableName: "omnisight_sales",
                Item: sale
            }));
            console.log(`✅ Recorded Sale: ${sale.quantity}x ${sale.itemName}`);
        }

        console.log("\n🎉 Seeding Complete! Judges can now login with:");
        console.log("Email:    demo@omnisight.com");
        console.log("Password: demo123");

    } catch (error) {
        console.error("❌ Error seeding database:", error.message);
        if (error.name === "ResourceNotFoundException") {
            console.log("💡 The tables don't exist yet! Start the Next.js app once (npm run dev) so it can auto-create the tables, then run this script again.");
        }
    }
}

seedDatabase();
