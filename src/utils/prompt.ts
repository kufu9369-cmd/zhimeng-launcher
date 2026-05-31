import type { AssetItem, PromptToken } from "@/types/domain"

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export function tokenizePrompt(promptRaw: string, assets: AssetItem[]): PromptToken[] {
  const labels = assets.map((a) => a.label).filter(Boolean)
  if (labels.length === 0) return [{ type: "text", value: promptRaw }]

  const sorted = [...labels].sort((a, b) => b.length - a.length)
  const re = new RegExp(sorted.map(escapeRegExp).join("|"), "g")

  const byLabel = new Map(assets.map((a) => [a.label, a]))
  const out: PromptToken[] = []

  let lastIdx = 0
  for (const match of promptRaw.matchAll(re)) {
    const idx = match.index ?? 0
    const label = match[0]
    const asset = byLabel.get(label)
    if (!asset) continue

    if (idx > lastIdx) out.push({ type: "text", value: promptRaw.slice(lastIdx, idx) })
    out.push({ type: "asset", assetId: asset.id, label: asset.label })
    lastIdx = idx + label.length
  }

  if (lastIdx < promptRaw.length) out.push({ type: "text", value: promptRaw.slice(lastIdx) })
  if (out.length === 0) return [{ type: "text", value: promptRaw }]
  return out
}

export function getMentionQuery(text: string, caret: number) {
  const end = caret
  let i = end - 1
  while (i >= 0 && isMentionChar(text[i])) i--
  const startToken = i + 1

  if (startToken <= 0 || text[startToken - 1] !== "@") return null

  const at = startToken - 1
  if (at > 0 && !isBoundary(text[at - 1])) return null

  const query = text.slice(startToken, end)
  return { start: at, end, query }
}

export function isMentionChar(ch: string) {
  return /[0-9A-Za-z_\u4e00-\u9fa5]/.test(ch)
}

export function isBoundary(ch: string) {
  return /\s|[(){}[\],.!?;:'"“”‘’<>，。！？；：、]/.test(ch)
}

