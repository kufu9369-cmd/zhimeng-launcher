import { FileAudio, FileImage, FileVideo, Trash2 } from "lucide-react"
import type { AssetItem } from "@/types/domain"

const kindIcon = {
  image: FileImage,
  video: FileVideo,
  audio: FileAudio
} as const

export default function AssetCard({ asset, onRemove }: { asset: AssetItem; onRemove: (id: string) => void }) {
  const Icon = kindIcon[asset.kind]
  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("application/x-multiasset", JSON.stringify({ id: asset.id, label: asset.label }))
        e.dataTransfer.setData("text/plain", asset.label)
        e.dataTransfer.effectAllowed = "copy"
      }}
      className="group relative overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-950/40"
    >
      <div className="absolute right-3 top-3 z-10 rounded-lg bg-emerald-500/15 px-2 py-1 text-[11px] font-semibold tracking-wide text-emerald-200 shadow-[0_0_0_1px_rgba(16,185,129,0.25)]">
        {asset.label}
      </div>

      <button
        type="button"
        onClick={() => onRemove(asset.id)}
        className="absolute left-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-xl border border-zinc-800/80 bg-zinc-950/70 text-zinc-300 opacity-0 transition hover:border-zinc-700 hover:bg-zinc-900/80 hover:text-zinc-100 group-hover:opacity-100"
      >
        <Trash2 className="h-4 w-4" />
      </button>

      <div className="aspect-[4/3] bg-gradient-to-b from-zinc-900/50 to-zinc-950/30">
        {asset.previewUrl && asset.kind === "image" ? (
          <img src={asset.previewUrl} alt={asset.name} className="h-full w-full object-cover opacity-90" />
        ) : asset.previewUrl && asset.kind === "video" ? (
          <video src={asset.previewUrl} className="h-full w-full object-cover opacity-90" muted playsInline />
        ) : (
          <div className="grid h-full w-full place-items-center">
            <div className="grid place-items-center gap-2 text-zinc-400">
              <Icon className="h-8 w-8" />
              <div className="text-xs">{asset.kind === "image" ? "图片" : asset.kind === "video" ? "视频" : "音频"}</div>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-1 p-4">
        <div className="line-clamp-1 text-sm font-medium text-zinc-200">{asset.name}</div>
        <div className="text-xs text-zinc-500">{Math.max(1, Math.round(asset.size / 1024))} KB</div>
      </div>
    </div>
  )
}
