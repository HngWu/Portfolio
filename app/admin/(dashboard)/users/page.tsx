"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  getAdminUsers,
  getCurrentAdminUserId,
  unlockAdminAccount,
  deleteAdminAccount,
  type SafeAdminUser,
} from "@/app/actions/admin-users"
import { GlassCard } from "@/components/ui/GlassCard"
import {
  Plus,
  Trash2,
  Key,
  Unlock,
  ShieldCheck,
  ShieldAlert,
  Search,
  X,
  Calendar,
  UserCheck,
} from "lucide-react"
import { useToastStore } from "@/store/useToastStore"
import { useConfirmStore } from "@/store/useConfirmStore"

function formatCreatedDate(raw: string | null | undefined): string {
  if (!raw) return "Unknown"
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return "Unknown"
  return date.toLocaleDateString()
}

export default function AdminUsersPage() {
  const router = useRouter()
  const { addToast } = useToastStore()
  const { confirm } = useConfirmStore()

  const [users, setUsers] = React.useState<SafeAdminUser[]>([])
  const [currentUserId, setCurrentUserId] = React.useState<string | null>(null)
  const [nowMs, setNowMs] = React.useState(0)
  const [isLoading, setIsLoading] = React.useState(true)
  const [searchQuery, setSearchQuery] = React.useState("")

  const fetchUsers = React.useCallback(async () => {
    const [data, myId] = await Promise.all([getAdminUsers(), getCurrentAdminUserId()])
    return { users: data || [], myId, ts: Date.now() }
  }, [])

  React.useEffect(() => {
    let isMounted = true
    const run = async () => {
      try {
        const res = await fetchUsers()
        if (isMounted) {
          setUsers(res.users)
          setCurrentUserId(res.myId)
          setNowMs(res.ts)
        }
      } catch (err) {
        if (isMounted) {
          addToast(
            err instanceof Error ? err.message : "Failed to load admin users.",
            "error"
          )
        }
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    void run()
    return () => {
      isMounted = false
    }
  }, [fetchUsers, addToast])

  const reloadUsers = React.useCallback(async () => {
    const res = await fetchUsers()
    setUsers(res.users)
    setCurrentUserId(res.myId)
    setNowMs(res.ts)
  }, [fetchUsers])

  const handleUnlock = async (id: string, email: string) => {
    const shouldUnlock = await confirm({
      title: "Unlock Admin Account?",
      message: `Unlock admin access and clear failed login attempts for "${email}"?`,
      confirmText: "Unlock Account",
      cancelText: "Cancel",
      isDestructive: false,
    })

    if (!shouldUnlock) return

    try {
      await unlockAdminAccount(id)
      addToast(`Admin account "${email}" unlocked`, "success")
      await reloadUsers()
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to unlock account.",
        "error"
      )
    }
  }

  const handleDelete = async (id: string, email: string) => {
    const shouldDelete = await confirm({
      title: "Delete Admin Account?",
      message: `Are you sure you want to permanently remove admin user "${email}"? This action cannot be undone.`,
      confirmText: "Delete Account",
      cancelText: "Cancel",
      isDestructive: true,
    })

    if (!shouldDelete) return

    try {
      await deleteAdminAccount(id)
      addToast(`Admin user "${email}" deleted`, "success")
      await reloadUsers()
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to delete user.",
        "error"
      )
    }
  }

  const displayedUsers = users.filter((user) =>
    user.email.toLowerCase().includes(searchQuery.toLowerCase().trim())
  )

  const isLockedOut = (user: SafeAdminUser) => {
    if (!user.lockout_until || nowMs === 0) return false
    const lockMs = new Date(user.lockout_until).getTime()
    return !Number.isNaN(lockMs) && lockMs > nowMs
  }

  return (
    <div className="space-y-6 pb-36 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center flex-wrap gap-2">
            <h1 className="text-2xl font-display text-white">Admin User Management</h1>
            <span className="text-xs font-mono text-white/40 bg-white/5 px-2.5 py-0.5 rounded-full border border-white/5 tabular-nums">
              {displayedUsers.length}
              {searchQuery.trim() ? ` / ${users.length}` : " Admins"}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-white/50 mt-1">
            Manage local SQLite administrative accounts, rotate passwords, and clear security lockouts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.push("/admin/users/new")}
          aria-label="Add new admin user"
          className="flex items-center gap-2 px-5 py-2.5 bg-lume-primary text-black rounded-xl hover:bg-lume-primary/90 transition-all active:scale-95 shadow-[0_0_20px_color-mix(in_srgb,var(--lume-primary)_22%,transparent)] text-xs font-bold uppercase tracking-wider cursor-pointer"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span>Add Admin</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center justify-between p-2 bg-white/[0.02] border border-white/5 rounded-2xl backdrop-blur-xl">
        <div className="relative w-full max-w-md">
          <Search
            className="size-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="search-users"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search admin accounts by email..."
            aria-label="Search admin accounts by email"
            className="w-full h-[42px] bg-black/50 border border-white/10 rounded-xl pl-9 pr-8 py-2.5 text-xs text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-1 focus:ring-lume-primary/20 transition-all font-mono"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-white/30 hover:text-white transition-colors cursor-pointer"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Users List */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="size-8 border-2 border-lume-primary/20 border-t-lume-primary rounded-full animate-spin" />
          <span className="text-xs font-mono text-white/45">Loading admin accounts...</span>
        </div>
      ) : (
        <div className="grid gap-3">
          {displayedUsers.map((user) => {
            const locked = isLockedOut(user)
            const isSelf = currentUserId === user.id
            const canDelete = !isSelf && users.length > 1

            return (
              <GlassCard
                key={user.id}
                interactive={false}
                className="p-4 sm:p-5 group hover:border-lume-primary/30 transition-all duration-200 bg-white/[0.015] border-white/5 rounded-2xl"
                contentClassName="sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start sm:items-center gap-4 overflow-hidden min-w-0">
                  <div
                    className={`size-10 rounded-xl flex items-center justify-center text-xs font-mono transition-colors shrink-0 ${
                      locked
                        ? "bg-red-500/20 text-red-400 border border-red-500/30"
                        : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                    }`}
                  >
                    {locked ? (
                      <ShieldAlert className="size-5" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="size-5" aria-hidden="true" />
                    )}
                  </div>

                  <div className="overflow-hidden space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-white/95 font-mono truncate">
                        {user.email}
                      </span>
                      {isSelf && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded uppercase tracking-wider border bg-lume-primary/10 text-lume-primary border-lume-primary/25">
                          You
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase tracking-wider border ${
                          locked
                            ? "bg-red-500/10 text-red-400 border-red-500/20"
                            : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                        }`}
                      >
                        {locked ? "Locked Out" : "Active"}
                      </span>
                    </div>

                    <div className="text-[11px] text-white/45 font-mono flex items-center flex-wrap gap-3">
                      <span className="flex items-center gap-1 tabular-nums">
                        <Calendar className="size-3 text-white/30" aria-hidden="true" />
                        <span>Created: {formatCreatedDate(user.created_at)}</span>
                      </span>
                      {user.failed_attempts > 0 && (
                        <span className="text-amber-400/85">
                          • {user.failed_attempts} failed attempt(s)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t sm:border-t-0 border-white/5 pt-3 sm:pt-0 shrink-0">
                  {locked && (
                    <button
                      type="button"
                      onClick={() => handleUnlock(user.id, user.email)}
                      aria-label={`Unlock account for ${user.email}`}
                      className="flex items-center gap-1.5 px-3 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 rounded-xl transition-all border border-amber-500/20 text-xs font-semibold cursor-pointer"
                      title="Unlock Account"
                    >
                      <Unlock className="size-3.5" aria-hidden="true" />
                      <span>Unlock</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => router.push(`/admin/users/${user.id}`)}
                    aria-label={`Reset password for ${user.email}`}
                    className="flex items-center gap-1.5 px-3 py-2 bg-white/5 hover:bg-white/10 text-white/75 hover:text-white rounded-xl text-xs font-semibold transition-all border border-white/5 cursor-pointer"
                    title="Change Password"
                  >
                    <Key className="size-3.5 text-lume-primary" aria-hidden="true" />
                    <span>Reset Key</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canDelete}
                    onClick={() => handleDelete(user.id, user.email)}
                    aria-label={
                      isSelf
                        ? "Cannot delete your own logged-in account"
                        : users.length <= 1
                        ? "Cannot delete the last remaining admin account"
                        : `Delete admin account ${user.email}`
                    }
                    className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400/75 hover:text-red-400 rounded-xl transition-all border border-red-500/20 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    title={
                      isSelf
                        ? "You cannot delete your active session account"
                        : users.length <= 1
                        ? "At least one admin account is required"
                        : "Delete Account"
                    }
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </GlassCard>
            )
          })}

          {displayedUsers.length === 0 && (
            <div className="text-center py-20 bg-white/[0.01] rounded-3xl border border-dashed border-white/10 p-6 sm:p-8">
              <UserCheck className="size-8 text-white/20 mx-auto mb-2" aria-hidden="true" />
              <p className="text-xs font-mono text-white/40">
                No admin accounts found matching your query.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
