// seed-dynamo.js — Seeds DynamoDB with rich demo data for judges
// Run: node seed-dynamo.js

const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient, PutCommand } = require("@aws-sdk/lib-dynamodb");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

// ── Load .env.local ────────────────────────────────────────────────────────
const envPath = path.join(__dirname, ".env.local");
if (fs.existsSync(envPath)) {
    fs.readFileSync(envPath, "utf-8").split("\n").forEach(line => {
        const m = line.match(/^\s*([\w.-]+)\s*=\s*(.*?)\s*$/);
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
    });
}

const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
if (!accessKeyId || accessKeyId === "YOUR_AWS_ACCESS_KEY_ID" || !secretAccessKey || secretAccessKey === "YOUR_AWS_SECRET_ACCESS_KEY") {
    console.error("❌ Missing AWS credentials in .env.local"); process.exit(1);
}

const client = new DynamoDBClient({
    region: process.env.AWS_REGION || "ap-south-1",
    credentials: { accessKeyId, secretAccessKey },
});
const doc = DynamoDBDocumentClient.from(client);
const SECRET = process.env.AUTH_SECRET || "omnisight-nexora-2025-secret";

function hash(pw) { return crypto.createHmac("sha256", SECRET).update(pw).digest("hex"); }
function uid()    { return crypto.randomBytes(8).toString("hex").toUpperCase(); }
function today()  { return new Date().toISOString().split("T")[0]; }
function hoursAgo(h) {
    const d = new Date();
    d.setHours(d.getHours() - h, Math.floor(Math.random() * 59), Math.floor(Math.random() * 59));
    return d.toISOString();
}

// ════════════════════════════════════════════════════════════════════════════
//  USER
// ════════════════════════════════════════════════════════════════════════════
const USER_ID = "USER-MAIN-001";

const user = {
    userId: USER_ID,
    email: "user1@gmail.com",
    passwordHash: hash("user"),
    storeName: "NovaTech Electronics",
    storeLocation: "Connaught Place, New Delhi",
    storeSqft: "3200",
    storeType: "Electronics & Lifestyle Retail",
    lat: 28.6315,
    lon: 77.2167,
    createdAt: new Date().toISOString(),
};

// ════════════════════════════════════════════════════════════════════════════
//  INVENTORY — 18 SKUs across 6 categories (realistic retail store)
// ════════════════════════════════════════════════════════════════════════════
const rawItems = [
    // ── Audio ──
    { name: "Sony WH-1000XM5 Headphones",     cat: "Audio",       cost: 18500, sell: 28999, stock: 12,  min: 5,   max: 40,  vel: 3,  trend: "up",     sup: "Sony India Pvt Ltd" },
    { name: "boAt Airdopes 141 TWS Earbuds",   cat: "Audio",       cost: 550,   sell: 1299,  stock: 180, min: 50,  max: 150, vel: 22, trend: "up",     sup: "boAt Lifestyle" },
    { name: "JBL Charge 5 Bluetooth Speaker",  cat: "Audio",       cost: 8200,  sell: 14999, stock: 8,   min: 5,   max: 30,  vel: 2,  trend: "stable", sup: "Harman India" },

    // ── Accessories ──
    { name: "Anker 65W USB-C GaN Charger",     cat: "Accessories",  cost: 1200,  sell: 2799,  stock: 95,  min: 30,  max: 120, vel: 12, trend: "up",     sup: "Anker Direct" },
    { name: "Belkin 3-in-1 MagSafe Dock",      cat: "Accessories",  cost: 4500,  sell: 8999,  stock: 3,   min: 8,   max: 25,  vel: 4,  trend: "up",     sup: "Belkin India" },
    { name: "Spigen Rugged Armor Case",        cat: "Accessories",  cost: 350,   sell: 999,   stock: 210, min: 40,  max: 180, vel: 18, trend: "stable", sup: "Spigen Korea" },
    { name: "Baseus 20000mAh Power Bank",      cat: "Accessories",  cost: 1100,  sell: 2499,  stock: 2,   min: 15,  max: 80,  vel: 10, trend: "up",     sup: "Baseus Global" },

    // ── Wearables ──
    { name: "Apple Watch SE (2nd Gen)",        cat: "Wearables",    cost: 22000, sell: 29900, stock: 7,   min: 3,   max: 20,  vel: 2,  trend: "up",     sup: "Apple India" },
    { name: "Noise ColorFit Pro 5",            cat: "Wearables",    cost: 1800,  sell: 4499,  stock: 65,  min: 20,  max: 100, vel: 8,  trend: "stable", sup: "Noise (GoNoise)" },
    { name: "Fitbit Inspire 3",               cat: "Wearables",    cost: 5500,  sell: 8999,  stock: 42,  min: 10,  max: 50,  vel: 3,  trend: "down",   sup: "Google India" },

    // ── Cables ──
    { name: "Ugreen 100W USB-C Cable 2m",     cat: "Cables",       cost: 180,   sell: 599,   stock: 320, min: 80,  max: 250, vel: 25, trend: "stable", sup: "Ugreen India" },
    { name: "Apple Lightning to USB-C Cable",  cat: "Cables",       cost: 900,   sell: 1900,  stock: 4,   min: 20,  max: 60,  vel: 14, trend: "up",     sup: "Apple India" },
    { name: "HDMI 2.1 8K Cable 3m",           cat: "Cables",       cost: 450,   sell: 1299,  stock: 55,  min: 15,  max: 70,  vel: 5,  trend: "stable", sup: "AmazonBasics" },

    // ── Peripherals ──
    { name: "Logitech MX Master 3S Mouse",    cat: "Peripherals",  cost: 5500,  sell: 8999,  stock: 18,  min: 5,   max: 30,  vel: 3,  trend: "up",     sup: "Logitech India" },
    { name: "Keychron K2 Mechanical Keyboard", cat: "Peripherals",  cost: 4200,  sell: 7499,  stock: 11,  min: 5,   max: 25,  vel: 2,  trend: "stable", sup: "Keychron HK" },
    { name: "Samsung T7 1TB Portable SSD",    cat: "Peripherals",  cost: 5800,  sell: 8499,  stock: 25,  min: 8,   max: 40,  vel: 4,  trend: "up",     sup: "Samsung India" },

    // ── Bags ──
    { name: "Mokobara Transit Backpack",      cat: "Bags",         cost: 2800,  sell: 5499,  stock: 30,  min: 10,  max: 40,  vel: 5,  trend: "up",     sup: "Mokobara" },
    { name: "Targus 15.6\" Laptop Sleeve",    cat: "Bags",         cost: 600,   sell: 1499,  stock: 75,  min: 20,  max: 60,  vel: 7,  trend: "stable", sup: "Targus India" },
];

const inventory = rawItems.map((r, i) => {
    const id = `ITEM-${String(i + 1).padStart(3, "0")}`;
    return {
        userId: USER_ID,
        ItemId: id,
        itemId: id,
        name: r.name,
        category: r.cat,
        sku: `SKU-${String(i + 1).padStart(3, "0")}`,
        currentStock: r.stock,
        minStock: r.min,
        maxStock: r.max,
        costPrice: r.cost,
        sellingPrice: r.sell,
        dailySalesVelocity: r.vel,
        weeklyTrend: r.trend,
        supplier: r.sup,
        lastRestocked: today(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
});

// ════════════════════════════════════════════════════════════════════════════
//  SALES — 30 transactions spread across today (makes the revenue chart POP)
// ════════════════════════════════════════════════════════════════════════════
const saleDefs = [
    // Morning rush (9–11 AM)
    { idx: 1,  qty: 3,  h: 7 },  // boAt Earbuds
    { idx: 3,  qty: 2,  h: 7 },  // Anker charger
    { idx: 10, qty: 5,  h: 6 },  // USB-C cable
    { idx: 5,  qty: 4,  h: 6 },  // Spigen case
    { idx: 8,  qty: 1,  h: 6 },  // Noise watch
    { idx: 16, qty: 1,  h: 5 },  // Mokobara backpack

    // Late morning (11 AM – 1 PM)
    { idx: 0,  qty: 1,  h: 5 },  // Sony XM5 — big ticket
    { idx: 1,  qty: 5,  h: 4 },  // boAt earbuds
    { idx: 3,  qty: 3,  h: 4 },  // Anker charger
    { idx: 11, qty: 3,  h: 4 },  // Lightning cable
    { idx: 7,  qty: 1,  h: 4 },  // Apple Watch — big ticket
    { idx: 13, qty: 1,  h: 3 },  // MX Master mouse

    // Afternoon (1–4 PM)
    { idx: 1,  qty: 4,  h: 3 },  // boAt earbuds
    { idx: 6,  qty: 2,  h: 3 },  // Power bank
    { idx: 15, qty: 1,  h: 3 },  // Samsung SSD
    { idx: 10, qty: 4,  h: 2 },  // USB-C cables
    { idx: 5,  qty: 3,  h: 2 },  // Spigen case
    { idx: 17, qty: 2,  h: 2 },  // Laptop sleeve
    { idx: 8,  qty: 2,  h: 2 },  // Noise watch
    { idx: 14, qty: 1,  h: 2 },  // Keychron keyboard

    // Evening rush (4–7 PM)
    { idx: 0,  qty: 1,  h: 1 },  // Sony XM5
    { idx: 1,  qty: 6,  h: 1 },  // boAt earbuds — bestseller
    { idx: 3,  qty: 4,  h: 1 },  // Anker chargers
    { idx: 4,  qty: 1,  h: 1 },  // Belkin MagSafe dock
    { idx: 2,  qty: 1,  h: 1 },  // JBL speaker
    { idx: 9,  qty: 1,  h: 1 },  // Fitbit
    { idx: 10, qty: 3,  h: 0 },  // USB-C cable
    { idx: 1,  qty: 3,  h: 0 },  // boAt earbuds
    { idx: 16, qty: 1,  h: 0 },  // Mokobara
    { idx: 12, qty: 2,  h: 0 },  // HDMI cable
];

const sales = saleDefs.map(s => {
    const item = inventory[s.idx];
    const saleId = uid();
    return {
        userId: USER_ID,
        SaleId: saleId,
        saleId: saleId,
        itemId: item.itemId,
        ItemId: item.ItemId,
        itemName: item.name,
        quantity: s.qty,
        sellingPrice: item.sellingPrice,
        costPrice: item.costPrice,
        revenue: item.sellingPrice * s.qty,
        profit: (item.sellingPrice - item.costPrice) * s.qty,
        soldAt: hoursAgo(s.h),
    };
});

// ════════════════════════════════════════════════════════════════════════════
//  EXECUTE
// ════════════════════════════════════════════════════════════════════════════
async function seed() {
    console.log("🚀 Seeding DynamoDB with rich demo data...\n");

    // 1. User
    await doc.send(new PutCommand({ TableName: "omnisight_users", Item: user }));
    console.log("✅ Created user:  user1@gmail.com / user");

    // 2. Inventory (18 items)
    let invCount = 0;
    for (const item of inventory) {
        await doc.send(new PutCommand({ TableName: "omnisight_inventory", Item: item }));
        invCount++;
        const status = item.currentStock <= item.minStock ? "🔴 CRITICAL"
            : item.currentStock > item.maxStock ? "🟡 OVERSTOCK"
            : "🟢 HEALTHY";
        console.log(`  📦 ${item.name.padEnd(38)} Stock: ${String(item.currentStock).padStart(4)} ${status}`);
    }
    console.log(`✅ Added ${invCount} inventory items\n`);

    // 3. Sales (30 transactions)
    let totalRev = 0, totalProfit = 0;
    for (const sale of sales) {
        await doc.send(new PutCommand({ TableName: "omnisight_sales", Item: sale }));
        totalRev += sale.revenue;
        totalProfit += sale.profit;
    }
    console.log(`✅ Recorded ${sales.length} sales transactions`);
    console.log(`   💰 Total Revenue: ₹${totalRev.toLocaleString("en-IN")}`);
    console.log(`   📈 Total Profit:  ₹${totalProfit.toLocaleString("en-IN")}`);
    console.log(`   📊 Net Margin:    ${((totalProfit / totalRev) * 100).toFixed(1)}%\n`);

    console.log("═══════════════════════════════════════════════════");
    console.log("🎉 SEEDING COMPLETE!");
    console.log("═══════════════════════════════════════════════════");
    console.log("Login:    user1@gmail.com");
    console.log("Password: user");
    console.log("═══════════════════════════════════════════════════\n");

    console.log("📊 What judges will see:");
    console.log("  • 18 real products across 6 categories");
    console.log("  • 30 sales today → beautiful revenue curve");
    console.log("  • 3 CRITICAL items (triggers AI reorder alerts)");
    console.log("  • 2 OVERSTOCK items (triggers AI discount suggestions)");
    console.log("  • Big-ticket items (Sony XM5, Apple Watch) in the mix");
    console.log("  • High-velocity sellers (boAt earbuds: 22/day)");
}

seed().catch(e => {
    console.error("❌ Error:", e.message);
    if (e.name === "ResourceNotFoundException") {
        console.log("💡 Tables don't exist yet. Run 'npm run dev' first, then re-run this script.");
    }
});
