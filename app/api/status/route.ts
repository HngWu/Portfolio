import { NextResponse } from "next/server"
import { getPublicSystemStatus } from "@/lib/status/system-status"

export const dynamic = "force-dynamic"

export async function GET() {
  const status = await getPublicSystemStatus()
  return NextResponse.json(status, {
    headers: {
      "Cache-Control": "public, s-maxage=20, stale-while-revalidate=30",
    },
  })
}
