import { ChevronDown, Sparkles, XCircle } from "lucide-react"
import type { GenerateParams } from "@/types/domain"
import { cn } from "@/lib/utils"

const models = ["doubao-seedance-2-0-260128"] as const

function Select({
  value,
  options,
  onChange
}: {
  value: string
  options: readonly string[]
  onChange: (v: string) => void
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-11 w-full appearance-none rounded-xl border border-zinc-800/80 bg-zinc-950/40 px-3 pr-10 text-sm text-zinc-100",
          "outline-none transition focus:border-emerald-400/40 focus:ring-4 focus:ring-emerald-500/10"
        )}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
    </div>
  )
}

export default function ControlBar({
  params,
  onChange,
  canGenerate,
  disabledReason,
  isGenerating,
  onGenerate,
  onCancel
}: {
  params: GenerateParams
  onChange: (patch: Partial<GenerateParams>) => void
  canGenerate: boolean
  disabledReason?: string
  isGenerating: boolean
  onGenerate: () => void
  onCancel: () => void
}) {
  return (
    <section className="rounded-2xl border border-zinc-800/80 bg-zinc-950/30 p-4">
      <div className="grid grid-cols-12 gap-3">
        <div className="col-span-6">
          <div className="mb-2 text-xs font-medium text-zinc-400">模型</div>
          <Select value={params.model} options={models} onChange={(v) => onChange({ model: v })} />
        </div>
        <div className="col-span-3">
          <div className="mb-2 text-xs font-medium text-zinc-400">比例</div>
          <Select
            value={params.aspectRatio}
            options={["16:9", "9:16", "1:1"]}
            onChange={(v) => onChange({ aspectRatio: v as GenerateParams["aspectRatio"] })}
          />
        </div>
        <div className="col-span-3">
          <div className="mb-2 text-xs font-medium text-zinc-400">时长</div>
          <Select
            value={`${params.durationSec}秒`}
            options={["4秒", "6秒", "8秒", "10秒"]}
            onChange={(v) => onChange({ durationSec: Number(v.replace("秒", "")) as GenerateParams["durationSec"] })}
          />
        </div>
        <div className="col-span-12">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={params.generateAudio}
              onChange={(e) => onChange({ generateAudio: e.target.checked })}
              className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-emerald-500/20"
            />
            <span className="text-xs font-medium text-zinc-400">生成音频</span>
          </label>
        </div>

        <div className="col-span-12 flex items-center justify-between gap-3 pt-2">
          <div className={canGenerate ? "text-xs text-zinc-500" : "text-xs text-orange-200"}>
            {canGenerate
              ? "生成会在后台压制素材并轮询进度，完成后自动下载到设置的目录"
              : disabledReason || "请完善必要信息后再开始"}
          </div>
          {isGenerating ? (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/40 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-900/50"
            >
              <XCircle className="h-4 w-4 text-zinc-300" />
              取消
            </button>
          ) : (
            <button
              type="button"
              disabled={!canGenerate}
              onClick={onGenerate}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition",
                canGenerate
                  ? "bg-emerald-500/20 text-emerald-100 shadow-[0_0_0_1px_rgba(16,185,129,0.35),0_0_40px_rgba(16,185,129,0.12)] hover:bg-emerald-500/25"
                  : "cursor-not-allowed border border-zinc-800/80 bg-zinc-950/20 text-zinc-500"
              )}
            >
              <Sparkles className="h-4 w-4" />
              开始造梦
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
