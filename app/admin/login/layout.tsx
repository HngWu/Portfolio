import * as React from "react"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { validateSession } from "@/lib/auth/session"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function AdminLoginLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const token = cookieStore.get("admin_session")?.value

  if (token) {
    const { valid } = await validateSession(token)
    if (valid) {
      redirect("/admin")
    }
  }

  return <>{children}</>
}
