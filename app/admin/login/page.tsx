"use client"

import * as React from "react"
import Link from "next/link"
import { loginAction, type LoginState } from "@/app/actions/auth"
import { GlassCard } from "@/components/ui/GlassCard"
import { Layers, ArrowLeft, Eye, EyeOff, Loader2, AlertCircle } from "lucide-react"

const INITIAL_STATE: LoginState = { error: null }

export default function LoginPage() {
  const [state, formAction, isPending] = React.useActionState(loginAction, INITIAL_STATE)
  const [email, setEmail] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)

  return (
    <main className="min-h-dvh flex items-center justify-center p-4 bg-[#070707] relative overflow-hidden">
      {/* Subtle Ambient Lighting */}
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 size-[600px] bg-lume-primary/[0.045] rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-40 left-1/3 size-[500px] bg-lume-primary/[0.02] rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md space-y-5 relative z-10 animate-in fade-in duration-300">
        {/* Back Link */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-mono text-white/45 hover:text-white transition-colors rounded-lg py-1 px-1.5 -ml-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lume-primary/50"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Return to Portfolio</span>
          </Link>
        </div>

        <GlassCard
          interactive={false}
          className="p-6 sm:p-8 bg-[#0b0d0c]/85 border-white/[0.08] shadow-[0_24px_80px_rgba(0,0,0,0.75)] backdrop-blur-2xl rounded-3xl"
          contentClassName="space-y-6"
        >
          <div className="text-center space-y-2.5">
            <div className="size-12 rounded-2xl bg-lume-primary/10 border border-lume-primary/30 flex items-center justify-center text-lume-primary mx-auto shadow-[0_0_24px_color-mix(in_srgb,var(--lume-primary)_18%,transparent)]">
              <Layers className="size-6" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-display text-white tracking-tight">Admin Console</h1>
            <p className="text-xs text-white/50 font-mono">Sign in to manage portfolio content</p>
          </div>

          <form action={formAction} className="space-y-5">
            <div>
              <label
                htmlFor="login-email"
                className="block text-[11px] font-mono uppercase tracking-wider text-white/65 mb-2 font-medium"
              >
                Email Address <span className="text-lume-primary">*</span>
              </label>
              <input
                id="login-email"
                required
                name="email"
                type="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isPending}
                placeholder="admin@example.com"
                className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-2 focus:ring-lume-primary/20 disabled:opacity-60 transition-all font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[11px] font-mono uppercase tracking-wider text-white/65 mb-2 font-medium"
              >
                Access Password <span className="text-lume-primary">*</span>
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  required
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  disabled={isPending}
                  placeholder="••••••••"
                  className="w-full bg-black/50 border border-white/10 rounded-xl pl-4 pr-11 py-3 text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-lume-primary/60 focus:ring-2 focus:ring-lume-primary/20 disabled:opacity-60 transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isPending}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lume-primary/50 cursor-pointer disabled:opacity-50"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {state?.error && (
              <div
                role="alert"
                aria-live="assertive"
                className="flex items-start gap-2.5 text-red-300 text-xs font-mono bg-red-500/10 border border-red-500/25 p-3 rounded-xl animate-in fade-in duration-200 leading-relaxed"
              >
                <AlertCircle className="size-4 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{state.error}</span>
              </div>
            )}

            <button
              disabled={isPending}
              type="submit"
              aria-label={isPending ? "Authenticating admin credentials..." : "Access Dashboard"}
              className="w-full bg-lume-primary text-black font-bold py-3 rounded-xl transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-wait text-xs uppercase tracking-wider shadow-[0_0_24px_color-mix(in_srgb,var(--lume-primary)_24%,transparent)] flex items-center justify-center gap-2 mt-2 hover:bg-lume-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lume-primary/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0d0c] cursor-pointer"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin text-black" aria-hidden="true" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Access Dashboard</span>
              )}
            </button>
          </form>
        </GlassCard>
      </div>
    </main>
  )
}
