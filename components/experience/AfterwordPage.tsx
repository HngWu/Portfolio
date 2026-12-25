"use client"

import * as React from "react"
import { ArrowLeft, ArrowRight, Github, Linkedin, Mail, Send, Copy, Check } from "lucide-react"

export interface AfterwordPageProps {
  onReturnHome: () => void
  onBackToChapters?: () => void
}

const CONTACT_EMAIL = "hngwudev@gmail.com"

export function AfterwordPage({
  onReturnHome,
  onBackToChapters,
}: AfterwordPageProps) {
  const [copied, setCopied] = React.useState(false)

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-gradient-to-b from-[#0d1222]/85 via-[#070b16]/85 to-[#04060d]/90 rounded-r-3xl border-r border-y border-white/15 shadow-[-15px_0_35px_rgba(0,0,0,0.75)]">
      <div
        className="absolute inset-0 pointer-events-none transition-colors duration-500"
        style={{
          background:
            "radial-gradient(circle at center, rgba(var(--mode-glow-rgb), 0.12) 0%, transparent 70%)",
        }}
      />

      <div className="absolute inset-4 border border-white/[0.08] rounded-2xl pointer-events-none" />
      <div className="absolute top-0 bottom-0 left-0 w-10 bg-gradient-to-r from-black/80 via-black/35 to-transparent pointer-events-none z-10" />

      <div className="relative z-10 p-6 sm:p-10 pl-8 sm:pl-12 flex flex-col justify-center h-full">
        <span className="font-mono text-[11px] tracking-widest text-[var(--mode-accent-bright)] uppercase font-semibold mb-2">
          Connect
        </span>

        <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white tracking-tight mb-5">
          Let&apos;s talk.
        </h2>

        {/* Social links */}
        <div className="flex items-center gap-2 mb-4">
          <a
            href="https://github.com/HngWu"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[var(--mode-accent)]/60 hover:bg-white/[0.08] text-white/75 hover:text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)]"
          >
            <Github className="size-4" />
          </a>
          <a
            href="https://www.linkedin.com/in/tan-hng-wu-8ab093262/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[var(--mode-accent)]/60 hover:bg-white/[0.08] text-white/75 hover:text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)]"
          >
            <Linkedin className="size-4" />
          </a>
          <a
            href="https://t.me/hngwu"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Telegram"
            className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[var(--mode-accent)]/60 hover:bg-white/[0.08] text-white/75 hover:text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)]"
          >
            <Send className="size-4" />
          </a>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            aria-label="Email"
            className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[var(--mode-accent)]/60 hover:bg-white/[0.08] text-white/75 hover:text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)]"
          >
            <Mail className="size-4" />
          </a>
        </div>

        {/* Copyable email */}
        <button
          type="button"
          onClick={handleCopyEmail}
          className="inline-flex items-center gap-2 w-fit px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 hover:border-[var(--mode-accent)]/50 text-xs font-mono text-white/75 hover:text-white transition-all cursor-pointer mb-7 select-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)]"
        >
          <span>{CONTACT_EMAIL}</span>
          {copied ? (
            <Check className="size-3.5 text-[var(--mode-accent-bright)]" />
          ) : (
            <Copy className="size-3.5 text-white/40" />
          )}
        </button>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {onBackToChapters && (
            <button
              type="button"
              onClick={onBackToChapters}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.04] border border-white/15 text-white/85 hover:bg-white/[0.08] hover:text-white font-mono text-xs transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent)]"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReturnHome}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--mode-accent)] text-[#05070c] font-semibold font-mono text-xs transition-transform hover:scale-[1.02] active:scale-95 cursor-pointer shadow-[0_0_24px_rgba(var(--mode-glow-rgb),0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mode-accent-bright)]"
          >
            <span>Home</span>
            <ArrowRight className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
