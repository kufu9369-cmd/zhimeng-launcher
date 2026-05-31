import type { JobItem } from "@/types/domain"
import { cn } from "@/lib/utils"

export default function StatusBar({ job }: { job: JobItem | null }) {
  const statusText = job
    ? job.status === "queued"
      ? "已排队"
      : job.status === "running"
        ? "执行中"
        : job.status === "succeeded"
          ? "已完成"
          : "失败"
    : "就绪"

  const detail = job
    ? job.errorMessage
      ? job.errorMessage
      : job.stageDetail
        ? job.stageDetail
        : job.stage === "preprocess"
          ? "正在压缩素材..."
          : job.stage === "upload"
            ? "正在上传素材..."
            : job.stage === "poll"
              ? "视频生成中..."
              : job.stage === "download"
                ? "正在下载..."
                : ""
    : "导入素材并开始编写提示词"

  const progress = job ? Math.max(0, Math.min(100, Math.round(job.progress ?? 0))) : 0

  return (
    <div className="sticky bottom-0 mt-6 overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-950/40">
      <div className="flex items-center justify-between gap-4 px-4 py-3">
        <div className="min-w-0">
          <div className="text-xs font-semibold tracking-wide text-zinc-200">{statusText}</div>
          <div className="mt-1 truncate text-xs text-zinc-500">{detail}</div>
        </div>
        <div className="text-xs text-zinc-500">{job ? `${progress}%` : ""}</div>
      </div>
      <div className="h-1.5 bg-zinc-900/80">
        <div
          className={cn(
            "h-full transition-[width] duration-300",
            job?.status === "failed" ? "bg-orange-500/70" : "bg-emerald-400/70"
          )}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  )
}

