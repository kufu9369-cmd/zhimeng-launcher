import { create } from "zustand"
import type { AssetItem, AssetKind } from "@/types/domain"
import { native } from "@/lib/native"

function randomId() {
  return `asset_${crypto.getRandomValues(new Uint32Array(2)).join("_")}`
}

function extLower(name: string) {
  const idx = name.lastIndexOf(".")
  return idx >= 0 ? name.slice(idx).toLowerCase() : ""
}

function detectKind(file: File): AssetKind | null {
  if (file.type.startsWith("image/")) return "image"
  if (file.type.startsWith("video/")) return "video"
  if (file.type.startsWith("audio/")) return "audio"
  const ext = extLower(file.name)
  if ([".png", ".jpg", ".jpeg", ".webp"].includes(ext)) return "image"
  if ([".mp4", ".mov", ".webm", ".mkv"].includes(ext)) return "video"
  if ([".mp3", ".wav", ".m4a", ".aac", ".flac"].includes(ext)) return "audio"
  return null
}

function nextLabel(kind: AssetKind, nextIndex: number) {
  if (kind === "image") return `@图片${nextIndex}`
  if (kind === "video") return `@视频${nextIndex}`
  return `@音频${nextIndex}`
}

type AssetsState = {
  assets: AssetItem[]
  counters: Record<AssetKind, number>
  addFiles: (files: File[]) => void
  remove: (id: string) => void
  clear: () => void
}

export const useAssetsStore = create<AssetsState>((set, get) => ({
  assets: [],
  counters: { image: 0, video: 0, audio: 0 },
  addFiles: (files) => {
    const state = get()
    let counters = { ...state.counters }

    const toAdd: AssetItem[] = []
    for (const f of files) {
      const kind = detectKind(f)
      if (!kind) continue
      const nextIndex = counters[kind] + 1
      counters = { ...counters, [kind]: nextIndex }

      const id = randomId()
      const label = nextLabel(kind, nextIndex)
      const path = native.isAvailable() ? native.getFilePath(f) : ((f as unknown as { path?: string }).path ?? "")
      const previewUrl = f.type.startsWith("image/") || f.type.startsWith("video/") ? URL.createObjectURL(f) : undefined
      toAdd.push({
        id,
        kind,
        label,
        path,
        name: f.name,
        size: f.size,
        previewUrl
      })
    }

    if (toAdd.length === 0) return
    set({ assets: [...toAdd, ...state.assets], counters })
  },
  remove: (id) => {
    const state = get()
    const next = state.assets.filter((a) => a.id !== id)
    const removed = state.assets.find((a) => a.id === id)
    if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl)
    set({ assets: next })
  },
  clear: () => {
    const state = get()
    for (const a of state.assets) {
      if (a.previewUrl) URL.revokeObjectURL(a.previewUrl)
    }
    set({ assets: [], counters: { image: 0, video: 0, audio: 0 } })
  }
}))

