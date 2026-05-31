import { useMemo, useState } from "react"
import AssetPool from "@/components/AssetPool"
import PromptEditor from "@/components/PromptEditor"
import ControlBar from "@/components/ControlBar"
import StatusBar from "@/components/StatusBar"
import { useAssetsStore } from "@/stores/assetsStore"
import { useJobsStore } from "@/stores/jobsStore"
import { usePreferencesStore } from "@/stores/preferencesStore"
import { native } from "@/lib/native"
import type { GenerateParams, GenerateRequest } from "@/types/domain"

const defaultParams: GenerateParams = {
  model: "doubao-seedance-2-0-260128",
  aspectRatio: "16:9",
  durationSec: 6,
  generateAudio: false
}

export default function GeneratePage() {
  const assets = useAssetsStore((s) => s.assets)
  const jobs = useJobsStore((s) => s.jobs)
  const activeJobId = useJobsStore((s) => s.activeJobId)
  const createJob = useJobsStore((s) => s.createJob)
  const cancelJob = useJobsStore((s) => s.cancelJob)
  const jobsError = useJobsStore((s) => s.error)
  const prefsError = usePreferencesStore((s) => s.error)

  const [promptRaw, setPromptRaw] = useState("")
  const [params, setParams] = useState<GenerateParams>(defaultParams)

  const activeJob = useMemo(() => {
    if (!activeJobId) return null
    return jobs.find((j) => j.id === activeJobId) ?? null
  }, [jobs, activeJobId])

  const isGenerating = activeJob ? activeJob.status === "queued" || activeJob.status === "running" : false
  const nativeAvailable = native.isAvailable()

  const disabledReasonBase = useMemo(() => {
    if (!nativeAvailable) return "请用 npm run dev 启动桌面端（Electron），浏览器里无法提交生成任务"
    if (!promptRaw.trim()) return "请先填写提示词"
    if (assets.some((a) => !a.path)) return "检测到素材缺少本地路径，请在 Electron 窗口里导入素材"
    if (prefsError) return prefsError
    return ""
  }, [nativeAvailable, assets, promptRaw, prefsError])

  const disabledReason = isGenerating ? "正在生成中，可先取消" : disabledReasonBase
  const canGenerate = !disabledReasonBase && !isGenerating

  const requestPayload = useMemo((): GenerateRequest => {
    return {
      promptRaw,
      params,
      assets: assets.map((a) => ({ id: a.id, kind: a.kind, label: a.label, path: a.path }))
    }
  }, [promptRaw, params, assets])

  return (
    <div className="space-y-6">
      {!nativeAvailable ? (
        <div className="rounded-2xl border border-orange-500/20 bg-orange-500/5 p-4 text-sm text-orange-200">
          当前未连接到 Electron 主进程。请使用 npm run dev 启动桌面应用后再操作。
        </div>
      ) : null}

      {jobsError ? (
        <div className="rounded-2xl border border-orange-500/20 bg-orange-500/5 p-4 text-sm text-orange-200">
          {jobsError}
        </div>
      ) : null}

      {assets.some((a) => !a.path) ? (
        <div className="rounded-2xl border border-orange-500/20 bg-orange-500/5 p-4 text-sm text-orange-200">
          检测到素材缺少本地路径。请使用 Electron 窗口导入素材（不要在浏览器里打开该页面）。
        </div>
      ) : null}

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-5 space-y-6">
          <AssetPool />
        </div>
        <div className="col-span-7 space-y-6">
          <PromptEditor assets={assets} value={promptRaw} onChange={setPromptRaw} />
          <ControlBar
            params={params}
            onChange={(patch) => setParams((p) => ({ ...p, ...patch }))}
            canGenerate={canGenerate}
            disabledReason={disabledReason || undefined}
            isGenerating={isGenerating}
            onGenerate={() => createJob(requestPayload)}
            onCancel={() => {
              if (activeJobId) cancelJob(activeJobId)
            }}
          />
        </div>
      </div>

      <StatusBar job={activeJob} />
    </div>
  )
}
