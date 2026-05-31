import { useMemo } from "react"
import { FolderOpen, RefreshCcw, XCircle } from "lucide-react"
import { useJobsStore } from "@/stores/jobsStore"
import { cn } from "@/lib/utils"

function statusText(status: string) {
  if (status === "succeeded") return "已完成"
  if (status === "failed") return "失败"
  if (status === "queued") return "排队中"
  return "执行中"
}

function statusStyle(status: string) {
  if (status === "succeeded") return "bg-emerald-500/15 text-emerald-200"
  if (status === "failed") return "bg-orange-500/15 text-orange-200"
  if (status === "queued") return "bg-zinc-800/60 text-zinc-200"
  return "bg-blue-500/15 text-blue-200"
}

export default function JobsPage() {
  const { jobs, activeJobId, setActiveJobId } = useJobsStore()

  const sorted = useMemo(() => {
    return [...jobs].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  }, [jobs])

  return (
    <div className="space-y-5">
      <div>
        <div className="text-lg font-semibold tracking-wide text-zinc-100">任务</div>
        <div className="mt-1 text-sm text-zinc-500">查看历史任务状态、失败原因与输出路径</div>
      </div>

      <div className="grid gap-4">
        {sorted.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/30 p-8 text-sm text-zinc-500">
            还没有任务记录
          </div>
        ) : (
          sorted.map((j) => (
            <button
              key={j.id}
              type="button"
              onClick={() => setActiveJobId(j.id)}
              className={cn(
                "w-full rounded-2xl border border-zinc-800/80 bg-zinc-950/30 p-4 text-left transition hover:border-zinc-700 hover:bg-zinc-950/40",
                activeJobId === j.id ? "shadow-[inset_0_0_0_1px_rgba(16,185,129,0.18)]" : ""
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className={cn("rounded-lg px-2 py-1 text-xs font-semibold", statusStyle(j.status))}>
                      {statusText(j.status)}
                    </div>
                    <div className="text-sm font-semibold text-zinc-200">{j.id}</div>
                    <div className="text-xs text-zinc-500">{new Date(j.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="mt-2 line-clamp-2 text-sm text-zinc-400">{j.promptRaw}</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-xs text-zinc-500">{Math.round(j.progress ?? 0)}%</div>
                  <div className="mt-1 h-1.5 w-40 overflow-hidden rounded-full bg-zinc-900/80">
                    <div
                      className={cn("h-full", j.status === "failed" ? "bg-orange-500/70" : "bg-emerald-400/70")}
                      style={{ width: `${Math.max(0, Math.min(100, Math.round(j.progress ?? 0)))}%` }}
                    />
                  </div>
                </div>
              </div>

              {j.errorMessage ? (
                <div className="mt-3 rounded-xl border border-orange-500/20 bg-orange-500/5 px-3 py-2 text-xs text-orange-200">
                  {j.errorMessage}
                </div>
              ) : null}

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                {j.outputPath ? (
                  <span className="rounded-lg border border-zinc-800/80 bg-zinc-950/40 px-2 py-1 text-zinc-300">
                    输出：{j.outputPath}
                  </span>
                ) : null}
                {j.remoteJobId ? (
                  <span className="rounded-lg border border-zinc-800/80 bg-zinc-950/40 px-2 py-1 text-zinc-400">
                    Remote：{j.remoteJobId}
                  </span>
                ) : null}
              </div>

              <div className="mt-4 flex items-center justify-end gap-2">
                {j.status === "running" || j.status === "queued" ? (
                  <span className="inline-flex items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/40 px-3 py-2 text-xs text-zinc-300">
                    <XCircle className="h-4 w-4" />
                    <span>可在生成页取消</span>
                  </span>
                ) : null}
                {j.status === "failed" ? (
                  <span className="inline-flex items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/40 px-3 py-2 text-xs text-zinc-300">
                    <RefreshCcw className="h-4 w-4" />
                    <span>可返回造梦台重试</span>
                  </span>
                ) : null}
                {j.outputPath ? (
                  <span className="inline-flex items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/40 px-3 py-2 text-xs text-zinc-300">
                    <FolderOpen className="h-4 w-4" />
                    <span>输出已落盘</span>
                  </span>
                ) : null}
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  )
}
