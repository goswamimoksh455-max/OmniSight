import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET() {
    try {
        const res = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=28.6315&longitude=77.2167&current_weather=true&daily=temperature_2m_max,temperature_2m_min,weathercode,precipitation_probability_max,windspeed_10m_max&timezone=Asia/Kolkata`,
            { 
                next: { revalidate: 1800 },
                signal: AbortSignal.timeout(2000)
            }
        )

        if (!res.ok) throw new Error("Weather API failed")

        const data = await res.json()

        return NextResponse.json({
            current: {
                temperature: data.current_weather.temperature,
                windspeed: data.current_weather.windspeed,
                weathercode: data.current_weather.weathercode,
            },
            daily: {
                time: data.daily.time,
                tempMax: data.daily.temperature_2m_max,
                tempMin: data.daily.temperature_2m_min,
                weathercode: data.daily.weathercode,
                precipProb: data.daily.precipitation_probability_max,
                windMax: data.daily.windspeed_10m_max,
            },
        })
    } catch (error) {
        console.warn("Forecast API unavailable or timed out, returning fallback mock data.")
        return NextResponse.json({
            current: { temperature: 34, windspeed: 12, weathercode: 2 },
            daily: {
                time: Array.from({ length: 7 }, (_, i) => {
                    const d = new Date()
                    d.setDate(d.getDate() + i)
                    return d.toISOString().split("T")[0]
                }),
                tempMax: [35, 34, 36, 33, 31, 34, 35],
                tempMin: [24, 23, 25, 22, 21, 23, 24],
                weathercode: [2, 1, 3, 61, 61, 2, 0],
                precipProb: [10, 5, 20, 75, 80, 15, 5],
                windMax: [12, 8, 15, 22, 18, 10, 7],
            },
        })
    }
}