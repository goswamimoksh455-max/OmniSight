// ============================================================
// OmniSight — Data Layer
// Team Nexora | Retail & Market Intelligence
// ============================================================

export interface InventoryItem {
    id: string
    name: string
    category: string
    currentStock: number
    maxStock: number
    basePrice: number
    currentPrice: number
    dailySalesVelocity: number
    weeklyTrend: "up" | "down" | "stable"
    margin: number
    daysOfSupply: number
    supplier: string
    lastRestocked: string
}

export interface Competitor {
    competitor: string
    item: string
    theirPrice: number
    ourPrice: number
    rating: number
    platform: string
}

export const storeInfo = {
    name: "Urban Bazaar Electronics",
    location: "Connaught Place, New Delhi",
    storeId: "STORE_NX_001",
    lat: 28.6315,
    lon: 77.2167,
    type: "Electronics Retail",
    sqft: 2400,
}

export const inventory: InventoryItem[] = [
    {
        id: "SKU001",
        name: "USB-C Fast Charger",
        category: "Accessories",
        currentStock: 145,
        maxStock: 200,
        basePrice: 799,
        currentPrice: 799,
        dailySalesVelocity: 23,
        weeklyTrend: "up",
        margin: 0.62,
        daysOfSupply: 6,
        supplier: "AnkerDirect",
        lastRestocked: "2025-01-10",
    },
    {
        id: "SKU002",
        name: "Wireless Earbuds Pro",
        category: "Audio",
        currentStock: 8,
        maxStock: 50,
        basePrice: 2499,
        currentPrice: 2299,
        dailySalesVelocity: 9,
        weeklyTrend: "up",
        margin: 0.45,
        daysOfSupply: 1,
        supplier: "BoatLifestyle",
        lastRestocked: "2025-01-08",
    },
    {
        id: "SKU003",
        name: "Screen Protector Pack",
        category: "Accessories",
        currentStock: 320,
        maxStock: 300,
        basePrice: 199,
        currentPrice: 199,
        dailySalesVelocity: 15,
        weeklyTrend: "stable",
        margin: 0.78,
        daysOfSupply: 21,
        supplier: "SpigenIndia",
        lastRestocked: "2025-01-05",
    },
    {
        id: "SKU004",
        name: "Bluetooth Speaker",
        category: "Audio",
        currentStock: 35,
        maxStock: 60,
        basePrice: 1899,
        currentPrice: 1899,
        dailySalesVelocity: 5,
        weeklyTrend: "down",
        margin: 0.38,
        daysOfSupply: 7,
        supplier: "JBLIndia",
        lastRestocked: "2025-01-09",
    },
    {
        id: "SKU005",
        name: 'Laptop Sleeve 15"',
        category: "Bags",
        currentStock: 4,
        maxStock: 40,
        basePrice: 999,
        currentPrice: 899,
        dailySalesVelocity: 6,
        weeklyTrend: "up",
        margin: 0.55,
        daysOfSupply: 1,
        supplier: "AmazonBasics",
        lastRestocked: "2025-01-06",
    },
    {
        id: "SKU006",
        name: "Smart Watch Band",
        category: "Wearables",
        currentStock: 88,
        maxStock: 100,
        basePrice: 499,
        currentPrice: 499,
        dailySalesVelocity: 12,
        weeklyTrend: "stable",
        margin: 0.7,
        daysOfSupply: 7,
        supplier: "NoiseFit",
        lastRestocked: "2025-01-11",
    },
    {
        id: "SKU007",
        name: "Power Bank 20000mAh",
        category: "Accessories",
        currentStock: 22,
        maxStock: 80,
        basePrice: 1499,
        currentPrice: 1399,
        dailySalesVelocity: 11,
        weeklyTrend: "up",
        margin: 0.4,
        daysOfSupply: 2,
        supplier: "MiIndia",
        lastRestocked: "2025-01-07",
    },
    {
        id: "SKU008",
        name: "HDMI Cable 2m",
        category: "Cables",
        currentStock: 200,
        maxStock: 150,
        basePrice: 349,
        currentPrice: 349,
        dailySalesVelocity: 4,
        weeklyTrend: "down",
        margin: 0.72,
        daysOfSupply: 50,
        supplier: "BelkinIndia",
        lastRestocked: "2024-12-20",
    },
    {
        id: "SKU009",
        name: "Webcam HD 1080p",
        category: "Peripherals",
        currentStock: 15,
        maxStock: 30,
        basePrice: 2999,
        currentPrice: 2999,
        dailySalesVelocity: 3,
        weeklyTrend: "stable",
        margin: 0.35,
        daysOfSupply: 5,
        supplier: "LogitechIN",
        lastRestocked: "2025-01-04",
    },
    {
        id: "SKU010",
        name: "RGB Gaming Mouse",
        category: "Peripherals",
        currentStock: 42,
        maxStock: 50,
        basePrice: 1299,
        currentPrice: 1199,
        dailySalesVelocity: 7,
        weeklyTrend: "up",
        margin: 0.48,
        daysOfSupply: 6,
        supplier: "RazerIndia",
        lastRestocked: "2025-01-10",
    },
]

export const competitors: Competitor[] = [
    { competitor: "TechMart Online", item: "USB-C Fast Charger", theirPrice: 699, ourPrice: 799, rating: 4.2, platform: "Amazon" },
    { competitor: "GadgetZone", item: "Wireless Earbuds Pro", theirPrice: 2199, ourPrice: 2299, rating: 4.5, platform: "Flipkart" },
    { competitor: "ElectroHub", item: "Power Bank 20000mAh", theirPrice: 1299, ourPrice: 1399, rating: 4.0, platform: "Amazon" },
    { competitor: "TechMart Online", item: "Bluetooth Speaker", theirPrice: 1799, ourPrice: 1899, rating: 4.3, platform: "Flipkart" },
    { competitor: "MegaElec", item: "RGB Gaming Mouse", theirPrice: 1149, ourPrice: 1199, rating: 4.1, platform: "Amazon" },
    { competitor: "GadgetZone", item: "Webcam HD 1080p", theirPrice: 2799, ourPrice: 2999, rating: 3.9, platform: "Flipkart" },
    { competitor: "ElectroHub", item: "HDMI Cable 2m", theirPrice: 299, ourPrice: 349, rating: 4.4, platform: "Amazon" },
    { competitor: "DigitalDuniya", item: "Screen Protector Pack", theirPrice: 149, ourPrice: 199, rating: 4.0, platform: "JioMart" },
]

export const salesHistory = [
    { hour: "9AM", sales: 12, revenue: 8400 },
    { hour: "10AM", sales: 18, revenue: 14200 },
    { hour: "11AM", sales: 25, revenue: 19800 },
    { hour: "12PM", sales: 32, revenue: 28500 },
    { hour: "1PM", sales: 28, revenue: 22100 },
    { hour: "2PM", sales: 35, revenue: 31200 },
    { hour: "3PM", sales: 42, revenue: 38900 },
    { hour: "4PM", sales: 38, revenue: 33400 },
    { hour: "5PM", sales: 45, revenue: 41200 },
    { hour: "6PM", sales: 50, revenue: 47800 },
    { hour: "7PM", sales: 48, revenue: 44100 },
    { hour: "8PM", sales: 30, revenue: 26300 },
]

export function getContextSignals(): {
    icon: string
    text: string
    impact: string
}[] {
    const now = new Date()
    const day = now.getDate()
    const month = now.getMonth()
    const dow = now.getDay()
    const hour = now.getHours()
    const signals: { icon: string; text: string; impact: string }[] = []

    if (day >= 28 || day <= 5)
        signals.push({
            icon: "💰",
            text: "Salary Cycle Window",
            impact: "+25% spending capacity detected",
        })
    if (dow === 0 || dow === 6)
        signals.push({
            icon: "📅",
            text: "Weekend Mode",
            impact: "+35% footfall expected",
        })
    if (dow === 5 && hour >= 16)
        signals.push({
            icon: "🎉",
            text: "Friday Evening Rush",
            impact: "+20% impulse purchases",
        })
    if (month >= 3 && month <= 5)
        signals.push({
            icon: "☀️",
            text: "Summer Peak Season",
            impact: "Portable electronics surge +40%",
        })
    if (month >= 6 && month <= 8)
        signals.push({
            icon: "🌧️",
            text: "Monsoon Season Active",
            impact: "Indoor electronics demand up +30%",
        })
    if (month >= 9 && month <= 10)
        signals.push({
            icon: "🪔",
            text: "Festival Season",
            impact: "Premium gifting surge +55%",
        })
    if (month === 11)
        signals.push({
            icon: "🎄",
            text: "Year-End Clearance Window",
            impact: "Discount strategy activated",
        })
    if (hour >= 12 && hour <= 14)
        signals.push({
            icon: "🍽️",
            text: "Lunch Hour Lull",
            impact: "-15% walk-in traffic",
        })
    if (hour >= 17 && hour <= 20)
        signals.push({
            icon: "🔥",
            text: "Evening Peak Hours",
            impact: "Highest conversion window +45%",
        })

    if (signals.length === 0)
        signals.push({
            icon: "📊",
            text: "Standard Operating Period",
            impact: "Baseline pricing strategy active",
        })

    return signals
}