import { cookies } from "next/headers"
import { validateSession } from "@/lib/auth/session"

/**
 * Verifies the caller holds a valid admin session cookie.
 * Throws "Unauthorized" when missing or invalid so mutating server actions
 * cannot be invoked directly without authentication.
 */
export async function requireAdmin(): Promise<{ userId: string }> {
  const cookieStore = await cookies()
  const token = cookieStore.get("admin_session")?.value
  if (!token) {
    throw new Error("Unauthorized: Admin authentication required.")
  }

  const { valid, userId } = await validateSession(token)
  if (!valid || !userId) {
    throw new Error("Unauthorized: Admin session expired or invalid.")
  }

  return { userId }
}
