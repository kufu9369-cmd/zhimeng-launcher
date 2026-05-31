import { useCallback, useMemo, useRef, useState } from "react"
import { Plus, UploadCloud } from "lucide-react"
import AssetCard from "@/components/AssetCard"
import { useAssetsStore } from "@/stores/assetsStore"
import { cn } from "@/lib/utils"

export default function AssetPool() {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const { assets, addFiles, remove } = useAssetsStore()
  const [isDropping, setIsDropping] = useState(false)

  const onPick = useCallback(() => {
    inputRef.current?.click()
  }, [])

  const onFiles = useCallback(
    (fileList: FileList | null) => {
      if (!fileList) return
      addFiles(Array.from(fileList))
    },
    [addFiles]
  )

  const counts = useMemo(() => {
    const c = { image: 0, video: 0, audio: 0 }
    for (const a of assets) c[a.kind] += 1
    return c
  }, [assets])

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-sm font-semibold tracking-wide text-zinc-100">素材池</div>
          <div className="mt-1 text-xs text-zinc-500">
            图片 {counts.image} · 视频 {counts.video} · 音频 {counts.audio}
          </div>
        </div>
        <button
          type="button"
          onClick={onPick}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/40 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-900/40"
        >
          <Plus className="h-4 w-4 text-emerald-300" />
          添加素材
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          accept="image/*,video/*,audio/*"
          onChange={(e) => onFiles(e.target.files)}
        />
      </div>

      <div
        onDragEnter={(e) => {
          e.preventDefault()
          setIsDropping(true)
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setIsDropping(true)
        }}
        onDragLeave={(e) => {
          e.preventDefault()
          setIsDropping(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          setIsDropping(false)
          onFiles(e.dataTransfer.files)
        }}
        className={cn(
          "rounded-2xl border border-zinc-800/80 bg-zinc-950/30 p-4 transition",
          isDropping ? "border-emerald-400/50 bg-emerald-500/5" : "hover:border-zinc-700"
        )}
      >
        {assets.length === 0 ? (
          <button type="button" onClick={onPick} className="flex w-full items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-2xl border border-zinc-800/80 bg-zinc-950/60 text-emerald-300">
                <UploadCloud className="h-5 w-5" />
              </div>
              <div className="text-left">
                <div className="text-sm font-medium text-zinc-200">拖拽素材到这里</div>
                <div className="mt-1 text-xs text-zinc-500">或点击选择文件（图片 / 视频 / 音频）</div>
              </div>
            </div>
            <div className="text-xs text-zinc-500">支持 1–12 个素材混合引用</div>
          </button>
        ) : (
          <div className="grid grid-cols-3 gap-4">
            {assets.map((asset) => (
              <AssetCard key={asset.id} asset={asset} onRemove={remove} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

