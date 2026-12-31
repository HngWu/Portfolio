"use client"

import * as React from "react"
import { useIgniteStore } from "@/store/useIgniteStore"
import { useViewModeStore } from "@/store/useViewModeStore"
import { BentoTile } from "../BentoTile"
import { cn } from "@/lib/utils"
import { usePageTransition } from "@/hooks/usePageTransition"
import { usePathname } from "next/navigation"
import { isHexcoreBridgeActive, sendHexcoreCommand } from "@/lib/hexcore/bridge"
import {
  OSType,
  HistoryItem,
  BIO_FALLBACK,
  SKILLS_FALLBACK,
  CATEGORY_MAP,
  detectOS,
  getTerminalConfig
} from "@/lib/cli/terminalCommands"
import { Terminal } from "lucide-react"
import { TerminalHeader } from "./terminal/TerminalHeader"
import { TerminalHistory } from "./terminal/TerminalHistory"
import type { TerminalSkillGroup } from "@/types/skills-architecture"

interface TerminalTileProps {
  id: string
  size: string
  index?: number
  isDragging?: boolean
  sortableProps?: Record<string, unknown>
  bio?: string
  skillsTags?: string[]
  skillGroups?: TerminalSkillGroup[]
  projects?: { name: string; slug: string; description: string; notes?: string }[]
}

export function TerminalTile({
  id,
  size,
  index = 0,
  isDragging,
  sortableProps,
  bio,
  skillsTags,
  skillGroups,
  projects,
}: TerminalTileProps) {
  const skillsList = React.useMemo(() => {
    if (skillGroups && skillGroups.length > 0) {
      return skillGroups
    }
    if (!skillsTags || skillsTags.length === 0) {
      return SKILLS_FALLBACK
    }
    const groups: Record<string, string[]> = {
      "Languages": [],
      "Frameworks": [],
      "Databases": [],
      "Tools & Others": []
    }
    for (const tag of skillsTags) {
      const cat = CATEGORY_MAP[tag] || "Tools & Others"
      if (groups[cat]) {
        groups[cat].push(tag)
      } else {
        groups["Tools & Others"].push(tag)
      }
    }
    return Object.entries(groups)
      .filter(([, items]) => items.length > 0)
      .map(([category, items]) => ({ category, items }))
  }, [skillGroups, skillsTags])

  const [input, setInput] = React.useState("")
  const os = React.useSyncExternalStore<OSType>(
    React.useCallback(() => () => {}, []),
    () => detectOS(),
    () => "linux"
  )
  const [history, setHistory] = React.useState<HistoryItem[]>([])
  const [commandHistory, setCommandHistory] = React.useState<string[]>([])
  const [historyIndex, setHistoryIndex] = React.useState(-1)

  const [isMaximized, setIsMaximized] = React.useState(false)
  const [isHidden, setIsHidden] = React.useState(false)
  const [showCloseConfirm, setShowCloseConfirm] = React.useState(false)

  const tileScrollRef = React.useRef<HTMLDivElement | null>(null)
  const maxScrollRef = React.useRef<HTMLDivElement | null>(null)
  const tileInputRef = React.useRef<HTMLInputElement>(null)
  const maxInputRef = React.useRef<HTMLInputElement>(null)

  const handleMinimize = (e?: React.MouseEvent) => {
    e?.stopPropagation()
    setIsMaximized(false)
  }

  const handleExpand = (e?: React.MouseEvent) => {
    e?.stopPropagation()
    setIsMaximized(true)
  }

  const handleCloseClick = (e?: React.MouseEvent) => {
    e?.stopPropagation()
    setShowCloseConfirm(true)
  }

  const confirmClose = () => {
    setShowCloseConfirm(false)
    setIsMaximized(false)
    setIsHidden(true)
  }

  const { ignite, reset: resetIgnite } = useIgniteStore()
  const { navigateWithTransition } = usePageTransition()
  const pathname = usePathname()

  const mode = useViewModeStore((state) => state.mode)
  const config = React.useMemo(() => getTerminalConfig(os), [os])
  const hasUserTypedRef = React.useRef(false)

  React.useEffect(() => {
    if (!hasUserTypedRef.current) {
      const banner =
        mode === "deep"
          ? "◆ hexgate.cli // v2.6.0 — telemetry online"
          : "✦ archive.codex — type 'help' to inspect"

      setHistory([
        { type: "output", content: banner }
      ])
    }
  }, [mode])


  const scrollToBottom = React.useCallback(() => {
    if (tileScrollRef.current) {
      tileScrollRef.current.scrollTop = tileScrollRef.current.scrollHeight
    }
    if (maxScrollRef.current) {
      maxScrollRef.current.scrollTop = maxScrollRef.current.scrollHeight
    }
  }, [])

  React.useEffect(() => {
    scrollToBottom()
  }, [history, scrollToBottom])

  React.useEffect(() => {
    if (isMaximized && maxInputRef.current) {
      maxInputRef.current.focus({ preventScroll: true })
    }
    scrollToBottom()
  }, [isMaximized, scrollToBottom])

  const renderHelp = () => {
    const commonCmds = [
      { cmd: "help", desc: "Show this help menu" },
      { cmd: config.commands.clear, desc: "Clear terminal screen" },
      { cmd: `${config.commands.list} projects`, desc: "List all portfolio projects" },
      { cmd: `${config.commands.read} project/<name>`, desc: "View project details" },
      { cmd: `${config.commands.list} skills`, desc: "List technical capabilities" },
      { cmd: "whoami", desc: "Display developer bio" },
      { cmd: "open <url>", desc: "Navigate to a URL or page" },
      { cmd: "back", desc: "Return to home page" },
      { cmd: "login", desc: "Access administration portal" },
      { cmd: "sudo ignite", desc: "Initialize neural bridge" },
      { cmd: "shatter", desc: "Shatter 3D core fragments" },
      { cmd: "pulse", desc: "Emit 3D core kinetic shockwave" },
      { cmd: "antigravity <on/off>", desc: "Control 3D gravity field" },
      { cmd: "ignite <on/off>", desc: "Control thermal core overload" },
      { cmd: "lightning <on/off>", desc: "Control electrical ionization arcs" },
      { cmd: "lockdown <on/off>", desc: "Control EMP grid lockdown" },
      { cmd: "reset", desc: "Restore 3D core to default state" }
    ]

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-1 mt-2 mb-2">
        {commonCmds.map((c, i) => (
          <div key={i} className="flex gap-2">
            <span className={cn("min-w-[120px] font-mono", os === "windows" ? "text-white" : "text-lume-primary")}>{c.cmd}</span>
            <span className="text-white/40 font-sans">- {c.desc}</span>
          </div>
        ))}
      </div>
    )
  }

  const handleCommand = (cmd: string) => {
    hasUserTypedRef.current = true
    const trimmedCmd = cmd.trim().toLowerCase()
    const newHistory: HistoryItem[] = [...history, { type: "command", content: cmd }]

    if (cmd.trim() && commandHistory[commandHistory.length - 1] !== cmd) {
      setCommandHistory(prev => [...prev, cmd])
    }
    setHistoryIndex(-1)

    const isClear = trimmedCmd === "clear" || trimmedCmd === "cls"
    const isListProjects = trimmedCmd === "ls projects" || trimmedCmd === "dir projects"
    const isListSkills = trimmedCmd === "ls skills" || trimmedCmd === "dir skills"
    const isReadProject = trimmedCmd.startsWith("cat project/") || trimmedCmd.startsWith("type project/")

    if (trimmedCmd === "help") {
      setHistory([...newHistory, { type: "output", content: renderHelp() }])
    } else if (isClear) {
      setHistory([])
    } else if (trimmedCmd === "sudo ignite") {
      setHistory([...newHistory, { type: "output", content: "🔥 Root access granted. Initializing neural bridge..." }])
      ignite()
      if (isHexcoreBridgeActive()) {
        sendHexcoreCommand("ignite on")
      }
    } else if (isListProjects) {
      const projectsList = projects || []
      setHistory([
        ...newHistory,
        {
          type: "output",
          content: (
            <div className="grid gap-1 mt-1">
              {projectsList.map(p => (
                <div key={p.slug} className="flex gap-4">
                  <span className={os === "windows" ? "text-white font-bold" : "text-lume-primary"}>{p.slug}</span>
                  <span className="text-white/40">{p.name}</span>
                </div>
              ))}
            </div>
          )
        }
      ])
    } else if (isReadProject) {
      const name = trimmedCmd
        .replace("cat project/", "")
        .replace("type project/", "")
        .trim()
      const proj = (projects || []).find(p => p.slug === name)
      if (proj) {
        setHistory([
          ...newHistory,
          { type: "output", content: `Project: ${proj.name}` },
          { type: "output", content: `Description: ${proj.description}` },
          { type: "output", content: `Path: /projects/${proj.slug}` },
          { type: "output", content: `Type 'open /projects/${proj.slug}' to view.` }
        ])
      } else {
        setHistory([...newHistory, { type: "output", content: `Project not found: ${name}` }])
      }
    } else if (isListSkills) {
      setHistory([
        ...newHistory,
        {
          type: "output",
          content: (
            <div className="space-y-2 mt-1">
              {skillsList.map(s => (
                <div key={s.category}>
                  <div className={os === "windows" ? "text-white font-bold" : "text-lume-secondary uppercase text-[10px] tracking-widest"}>{s.category}</div>
                  <div className="text-white/60">{s.items.join(", ")}</div>
                </div>
              ))}
            </div>
          )
        }
      ])
    } else if (trimmedCmd === "whoami") {
      setHistory([...newHistory, { type: "output", content: bio || BIO_FALLBACK }])
    } else if (trimmedCmd.startsWith("open ")) {
      const url = cmd.trim().replace(/^open\s+/i, "")
      let targetUrl = url
      if (!targetUrl.startsWith("http")) {
        if (targetUrl.startsWith("./")) {
          targetUrl = targetUrl.slice(2)
        }
        if (!targetUrl.startsWith("/")) {
          targetUrl = "/" + targetUrl
        }
      }
      setHistory([...newHistory, { type: "output", content: `Opening ${targetUrl}...` }])
      if (targetUrl.startsWith("http")) {
        window.open(targetUrl, "_blank")
      } else {
        navigateWithTransition(targetUrl)
      }
    } else if (trimmedCmd === "back") {
      if (pathname === "/") {
        setHistory([...newHistory, { type: "output", content: "Already at root." }])
      } else {
        setHistory([...newHistory, { type: "output", content: "Returning to base..." }])
        navigateWithTransition("/")
      }
    } else if (trimmedCmd === "login") {
      setHistory([...newHistory, { type: "output", content: "Accessing administrative portal..." }])
      navigateWithTransition("/admin")
    } else if (
      trimmedCmd === "shatter" ||
      trimmedCmd === "pulse" ||
      trimmedCmd === "reset" ||
      trimmedCmd.startsWith("antigravity") ||
      trimmedCmd.startsWith("ignite") ||
      trimmedCmd.startsWith("lightning") ||
      trimmedCmd.startsWith("lockdown")
    ) {
      if (isHexcoreBridgeActive()) {
        const hexRes = sendHexcoreCommand(trimmedCmd)
        setHistory([...newHistory, { type: "output", content: hexRes }])

        if (trimmedCmd === "ignite" || trimmedCmd === "ignite on") {
          ignite()
        } else if (trimmedCmd === "ignite off" || trimmedCmd.startsWith("lockdown") || trimmedCmd === "reset") {
          resetIgnite()
        }
      } else {
        setHistory([...newHistory, { type: "output", content: "Hexcore telemetry link offline. Cannot execute command." }])
      }
    } else if (trimmedCmd !== "") {
      setHistory([...newHistory, { type: "output", content: `'${trimmedCmd}' is not recognized as an internal or external command.` }])
    } else {
      setHistory(newHistory)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleCommand(input)
    setInput("")
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowUp") {
      e.preventDefault()
      if (commandHistory.length === 0) return
      const nextIndex = historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1)
      setHistoryIndex(nextIndex)
      setInput(commandHistory[nextIndex])
    } else if (e.key === "ArrowDown") {
      e.preventDefault()
      if (historyIndex === -1) return
      const nextIndex = historyIndex + 1
      if (nextIndex >= commandHistory.length) {
        setHistoryIndex(-1)
        setInput("")
      } else {
        setHistoryIndex(nextIndex)
        setInput(commandHistory[nextIndex])
      }
    }
  }

  const renderHeaderAndBody = (maximized: boolean) => {
    const activeInputRef = maximized ? maxInputRef : tileInputRef
    const activeScrollRef = maximized ? maxScrollRef : tileScrollRef

    const handleBodyClick = () => {
      const selection = window.getSelection()
      if (!selection || selection.toString() === "") {
        activeInputRef.current?.focus()
      }
    }

    return (
      <div className="flex flex-col h-full w-full relative">
        <TerminalHeader
          headerTitle={config.headerTitle}
          isMaximized={maximized}
          onMinimize={handleMinimize}
          onExpand={handleExpand}
          onCloseClick={handleCloseClick}
          showCloseConfirm={showCloseConfirm}
          confirmClose={confirmClose}
          setShowCloseConfirm={setShowCloseConfirm}
          os={os}
        />

        {/* Terminal Body */}
        <div
          ref={activeScrollRef}
          className={cn(
            "flex-1 p-5 overflow-y-auto flex flex-col gap-1 scrollbar-none [&::-webkit-scrollbar]:hidden w-full h-full font-mono text-base md:text-sm select-text cursor-text",
            os === "windows" ? "bg-black" : "bg-transparent"
          )}
          onClick={handleBodyClick}
        >
          <TerminalHistory history={history} prompt={config.prompt} os={os} />

          <form onSubmit={handleSubmit} className="flex items-center relative min-h-[1.5rem] mt-1">
            <span className="text-white shrink-0 leading-tight font-mono text-base md:text-sm">{config.prompt}</span>
            <div className="relative flex-1 inline-flex items-center ml-0.5">
              <span className="text-white whitespace-pre-wrap break-all leading-tight font-mono text-base md:text-sm">{input}</span>
              <span className={cn(
                "inline-block w-2 h-[1.15em] ml-0.5 shrink-0",
                config.cursorColor,
                "animate-terminal-blink"
              )} />
              <input
                ref={activeInputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                className="absolute inset-0 w-full opacity-0 cursor-default text-base text-[16px]"
                spellCheck={false}
                autoComplete="off"
              />
            </div>
          </form>
        </div>
      </div>
    )
  }

  if (isHidden) {
    return (
      <BentoTile
        id={id}
        size={size}
        index={index}
        className="p-0 md:p-0 overflow-hidden h-full w-full"
        isDragging={isDragging}
        sortableProps={sortableProps}
        canDeepDive={false}
        layout={false}
        noPadding={true}
      >
        <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-6 text-center bg-black/40 border border-white/10 rounded-2xl">
          <Terminal className="w-6 h-6 text-white/40" />
          <div className="space-y-1">
            <p className="text-xs font-mono uppercase tracking-wider text-white/75">
              Terminal Session Minimized
            </p>
            <p className="text-[11px] font-mono text-white/45">
              Restore interactive portfolio shell anytime
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsHidden(false)}
            className="px-3.5 py-1.5 rounded-xl bg-mode-accent/15 hover:bg-mode-accent/25 border border-mode-accent/35 text-xs font-mono text-mode-accent-bright transition-colors cursor-pointer"
          >
            Reopen Terminal
          </button>
        </div>
      </BentoTile>
    )
  }

  return (
    <>
      <style>{`
        @keyframes terminal-blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        .animate-terminal-blink {
          animation: terminal-blink 1s step-end infinite;
        }
        .scrollbar-none {
          scrollbar-width: none;
        }
      `}</style>
      <BentoTile
        id={id}
        size={size}
        index={index}
        className="p-0 md:p-0 overflow-hidden h-full w-full border-none"
        isDragging={isDragging}
        sortableProps={sortableProps}
        canDeepDive={false}
        layout={false}
        noPadding={true}
      >
        {renderHeaderAndBody(false)}
      </BentoTile>

      {isMaximized && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xl p-4 md:p-8 flex items-center justify-center animate-in fade-in duration-300">
          <div className="w-full h-full max-w-6xl bg-[#0c0c0c] border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col relative animate-in zoom-in-95 duration-300">
            {renderHeaderAndBody(true)}
          </div>
        </div>
      )}
    </>
  )
}
