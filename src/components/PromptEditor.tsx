import { useEffect, useMemo, useRef, useState } from "react"
import { AtSign } from "lucide-react"
import type { AssetItem } from "@/types/domain"
import { escapeHtmlWithNewlines } from "@/utils/escape"
import { getMentionQuery, tokenizePrompt } from "@/utils/prompt"
import { cn } from "@/lib/utils"

type SuggestState =
  | { open: false }
  | { open: true; start: number; query: string; active: number; items: AssetItem[] }

export default function PromptEditor({
  assets,
  value,
  onChange
}: {
  assets: AssetItem[]
  value: string
  onChange: (next: string) => void
}) {
  const taRef = useRef<HTMLTextAreaElement | null>(null)
  const overlayRef = useRef<HTMLDivElement | null>(null)
  const [composing, setComposing] = useState(false)
  const [suggest, setSuggest] = useState<SuggestState>({ open: false })

  const highlightHtml = useMemo(() => {
    const tokens = tokenizePrompt(value, assets)
    return tokens
      .map((t) => {
        if (t.type === "text") return escapeHtmlWithNewlines(t.value)
        return `<span class="prompt-mention">${escapeHtmlWithNewlines(t.label)}</span>`
      })
      .join("")
  }, [value, assets])

  useEffect(() => {
    const ta = taRef.current
    const overlay = overlayRef.current
    if (!ta || !overlay) return
    overlay.scrollTop = ta.scrollTop
    overlay.scrollLeft = ta.scrollLeft
  }, [value])

  function syncScroll() {
    const ta = taRef.current
    const overlay = overlayRef.current
    if (!ta || !overlay) return
    overlay.scrollTop = ta.scrollTop
    overlay.scrollLeft = ta.scrollLeft
  }

  function openSuggest() {
    if (composing) return
    const ta = taRef.current
    if (!ta) return
    const caret = ta.selectionStart ?? 0
    const info = getMentionQuery(value, caret)
    if (!info) {
      setSuggest({ open: false })
      return
    }

    const q = info.query.trim().toLowerCase()
    const items = assets
      .filter((a) => (q ? a.label.toLowerCase().includes(q) || a.name.toLowerCase().includes(q) : true))
      .slice(0, 10)
    if (items.length === 0) {
      setSuggest({ open: false })
      return
    }

    setSuggest({ open: true, start: info.start, query: info.query, active: 0, items })
  }

  function insertTextAtCaret(text: string) {
    const ta = taRef.current
    if (!ta) return
    const caret = ta.selectionStart ?? value.length
    const next = value.slice(0, caret) + text + value.slice(caret)
    onChange(next)
    requestAnimationFrame(() => {
      const pos = caret + text.length
      ta.setSelectionRange(pos, pos)
      ta.focus()
    })
  }

  function openPicker() {
    if (assets.length === 0) return
    const ta = taRef.current
    if (!ta) return
    const caret = ta.selectionStart ?? value.length
    const next = value.slice(0, caret) + "@" + value.slice(caret)
    onChange(next)
    requestAnimationFrame(() => {
      ta.setSelectionRange(caret + 1, caret + 1)
      ta.focus()
    })
    setSuggest({ open: true, start: caret, query: "", active: 0, items: assets.slice(0, 10) })
  }

  function insertMention(asset: AssetItem) {
    const ta = taRef.current
    if (!ta) return

    const caret = ta.selectionStart ?? value.length
    if (!suggest.open) return

    const before = value.slice(0, suggest.start)
    const after = value.slice(caret)
    const insert = `${asset.label} `
    const next = before + insert + after
    onChange(next)

    requestAnimationFrame(() => {
      const pos = before.length + insert.length
      ta.setSelectionRange(pos, pos)
      ta.focus()
    })

    setSuggest({ open: false })
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (!suggest.open) return
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSuggest({ ...suggest, active: Math.min(suggest.active + 1, suggest.items.length - 1) })
      return
    }
    if (e.key === "ArrowUp") {
      e.preventDefault()
      setSuggest({ ...suggest, active: Math.max(suggest.active - 1, 0) })
      return
    }
    if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault()
      const item = suggest.items[suggest.active]
      if (item) insertMention(item)
      return
    }
    if (e.key === "Escape") {
      e.preventDefault()
      setSuggest({ open: false })
    }
  }

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-sm font-semibold tracking-wide text-zinc-100">提示词</div>
          <div className="mt-1 text-xs text-zinc-500">输入 @ 唤起素材标签，然后用自然语言描述你的镜头与控制逻辑</div>
        </div>
        <button
          type="button"
          onClick={openPicker}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/40 px-3 py-2 text-xs text-zinc-400 transition hover:border-zinc-700 hover:bg-zinc-900/50"
        >
          <AtSign className="h-4 w-4 text-emerald-300" />
          插入素材
        </button>
      </div>

      <div
        className="relative"
        onDragOver={(e) => {
          e.preventDefault()
          e.dataTransfer.dropEffect = "copy"
        }}
        onDrop={(e) => {
          e.preventDefault()
          const raw = e.dataTransfer.getData("application/x-multiasset")
          if (raw) {
            const parsed = (() => {
              try {
                return JSON.parse(raw) as { id?: string; label?: string }
              } catch {
                return null
              }
            })()
            const asset = parsed?.id ? assets.find((a) => a.id === parsed.id) : null
            if (asset) {
              insertTextAtCaret(`${asset.label} `)
              setSuggest({ open: false })
              return
            }
          }
          const label = e.dataTransfer.getData("text/plain")
          if (label && assets.some((a) => a.label === label)) {
            insertTextAtCaret(`${label} `)
            setSuggest({ open: false })
          }
        }}
      >
        <div
          ref={overlayRef}
          className={cn(
            "pointer-events-none absolute inset-0 overflow-auto rounded-2xl border border-transparent p-4 text-[15px] leading-7",
            "font-mono text-transparent [white-space:pre-wrap] [word-break:break-word]"
          )}
          dangerouslySetInnerHTML={{ __html: highlightHtml }}
        />

        <textarea
          ref={taRef}
          value={value}
          spellCheck={false}
          onScroll={syncScroll}
          onKeyDown={handleKeyDown}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text")
            if (text === "@") {
              e.preventDefault()
              openPicker()
            }
          }}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => {
            setComposing(false)
            openSuggest()
          }}
          onChange={(e) => {
            onChange(e.target.value)
            requestAnimationFrame(openSuggest)
          }}
          className={cn(
            "relative h-56 w-full resize-none rounded-2xl border border-zinc-800/80 bg-zinc-950/20 p-4 text-[15px] leading-7",
            "font-mono text-zinc-100 outline-none transition placeholder:text-zinc-600",
            "focus:border-emerald-400/40 focus:bg-zinc-950/30 focus:ring-4 focus:ring-emerald-500/10"
          )}
          placeholder='例：让 @图片1 模仿 @视频1 的动作，镜头从近景缓慢推到中景，整体风格偏赛博工业质感。'
        />

        {suggest.open ? (
          <div className="absolute left-4 top-4 z-20 w-[360px] overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-950/95 shadow-[0_20px_80px_rgba(0,0,0,0.55)] backdrop-blur">
            <div className="border-b border-zinc-800/80 px-4 py-3 text-xs text-zinc-400">
              选择素材（Enter / Tab 插入，Esc 关闭）
            </div>
            <div className="max-h-64 overflow-auto">
              {suggest.items.map((a, idx) => (
                <button
                  type="button"
                  key={a.id}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    insertMention(a)
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm transition",
                    idx === suggest.active ? "bg-emerald-500/10 text-emerald-100" : "text-zinc-200 hover:bg-zinc-900/60"
                  )}
                >
                  <div className="min-w-0">
                    <div className="font-semibold">{a.label}</div>
                    <div className="mt-0.5 truncate text-xs text-zinc-500">{a.name}</div>
                  </div>
                  <div className="rounded-lg bg-zinc-900/60 px-2 py-1 text-[11px] text-zinc-400">{a.kind === "image" ? "图片" : a.kind === "video" ? "视频" : "音频"}</div>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}
