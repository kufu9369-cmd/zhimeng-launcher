import { useEffect, useState } from "react"
import { CheckCircle2, Eye, EyeOff, FolderOpen, KeyRound, Moon, Sun } from "lucide-react"
import { usePreferencesStore } from "@/stores/preferencesStore"
import { native } from "@/lib/native"
import { cn } from "@/lib/utils"

function Field({
  label,
  hint,
  children
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-950/30 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-zinc-200">{label}</div>
          {hint ? <div className="mt-1 text-xs leading-relaxed text-zinc-500">{hint}</div> : null}
        </div>
      </div>
      <div className="mt-3">{children}</div>
    </div>
  )
}

export default function SettingsPage() {
  const preferences = usePreferencesStore((s) => s.preferences)
  const apiKey = usePreferencesStore((s) => s.apiKey)
  const isLoading = usePreferencesStore((s) => s.isLoading)
  const error = usePreferencesStore((s) => s.error)
  const load = usePreferencesStore((s) => s.load)
  const saveApiKey = usePreferencesStore((s) => s.saveApiKey)
  const savePreferences = usePreferencesStore((s) => s.savePreferences)
  const [apiKeyDraft, setApiKeyDraft] = useState("")
  const [apiKeyVisible, setApiKeyVisible] = useState(false)
  const [baseUrlDraft, setBaseUrlDraft] = useState("")
  const [downloadDirDraft, setDownloadDirDraft] = useState("")
  const [ffmpegPathDraft, setFfmpegPathDraft] = useState("")

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    setApiKeyDraft(apiKey)
    setApiKeyVisible(false)
  }, [apiKey])

  useEffect(() => {
    if (!preferences) return
    setBaseUrlDraft(preferences.provider.baseUrl)
    setDownloadDirDraft(preferences.downloadDir)
    setFfmpegPathDraft(preferences.ffmpegPath)
  }, [preferences])

  const canUseNative = native.isAvailable()

  return (
    <div className="space-y-5">
      <div>
        <div className="text-lg font-semibold tracking-wide text-zinc-100">设置</div>
        <div className="mt-1 text-sm text-zinc-500">密钥安全存储、下载目录、API 地址、FFmpeg 路径</div>
      </div>

      {!canUseNative ? (
        <div className="rounded-2xl border border-orange-500/20 bg-orange-500/5 p-4 text-sm text-orange-200">
          当前未运行在 Electron 环境。请使用 npm run dev 启动桌面应用。
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-orange-500/20 bg-orange-500/5 p-4 text-sm text-orange-200">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-4">
        <Field
          label="API Key"
          hint="保存在系统凭据管理器中，不落盘到项目文件。留空保存将清除。"
        >
          <div className="flex items-center gap-2">
            <div className="grid h-10 w-10 place-items-center rounded-xl border border-zinc-800/80 bg-zinc-950/40 text-emerald-300">
              <KeyRound className="h-5 w-5" />
            </div>
            <input
              type={apiKeyVisible ? "text" : "password"}
              value={apiKeyDraft}
              onChange={(e) => setApiKeyDraft(e.target.value)}
              placeholder="sk-..."
              className={cn(
                "h-11 w-full rounded-xl border border-zinc-800/80 bg-zinc-950/40 px-3 text-sm text-zinc-100",
                "outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/40 focus:ring-4 focus:ring-emerald-500/10"
              )}
            />
            <button
              type="button"
              onClick={() => setApiKeyVisible((v) => !v)}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/40 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-900/50"
            >
              {apiKeyVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {apiKeyVisible ? "隐藏" : "显示"}
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => saveApiKey(apiKeyDraft)}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-500/25 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              保存
            </button>
          </div>
        </Field>

        <Field label="API 地址" hint="火山引擎方舟平台的 API 地址，一般无需修改。">
          <div className="flex items-center gap-2">
            <input
              value={baseUrlDraft}
              onChange={(e) => setBaseUrlDraft(e.target.value)}
              placeholder="https://ark.cn-beijing.volces.com/api/v3"
              className={cn(
                "h-11 w-full rounded-xl border border-zinc-800/80 bg-zinc-950/40 px-3 text-sm text-zinc-100",
                "outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/40 focus:ring-4 focus:ring-emerald-500/10"
              )}
            />
            <button
              type="button"
              disabled={isLoading || !preferences}
              onClick={() => savePreferences({ provider: { ...preferences!.provider, baseUrl: baseUrlDraft } })}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-500/25 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              保存
            </button>
          </div>
        </Field>

        <Field label="下载目录" hint="生成成功后将视频自动下载到该目录。">
          <div className="flex items-center gap-2">
            <div className="flex h-11 w-full items-center rounded-xl border border-zinc-800/80 bg-zinc-950/40 px-3 text-sm text-zinc-300">
              {downloadDirDraft || "-"}
            </div>
            <button
              type="button"
              disabled={!canUseNative || isLoading || !preferences}
              onClick={async () => {
                const dir = await native.selectDirectory()
                if (!dir) return
                setDownloadDirDraft(dir)
                await savePreferences({ downloadDir: dir })
              }}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/40 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-900/50 disabled:opacity-60"
            >
              <FolderOpen className="h-4 w-4" />
              选择
            </button>
          </div>
        </Field>

        <Field label="主题模式" hint="切换白天/黑夜显示模式，默认黑夜。">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => savePreferences({ theme: "dark" })}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition",
                preferences?.theme === "dark"
                  ? "border-zinc-600 bg-zinc-800 text-zinc-100"
                  : "border-zinc-800/80 bg-zinc-950/40 text-zinc-400 hover:border-zinc-700"
              )}
            >
              <Moon className="h-4 w-4" />
              黑夜
            </button>
            <button
              type="button"
              onClick={() => savePreferences({ theme: "light" })}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition",
                preferences?.theme === "light"
                  ? "border-zinc-600 bg-zinc-800 text-zinc-100"
                  : "border-zinc-800/80 bg-zinc-950/40 text-zinc-400 hover:border-zinc-700"
              )}
            >
              <Sun className="h-4 w-4" />
              白天
            </button>
          </div>
        </Field>

        <Field label="FFmpeg 路径" hint='留空则使用系统 PATH 中的 "ffmpeg"。建议填入完整路径。'>
          <div className="flex items-center gap-2">
            <input
              value={ffmpegPathDraft}
              onChange={(e) => setFfmpegPathDraft(e.target.value)}
              placeholder="C:\\ffmpeg\\bin\\ffmpeg.exe"
              className={cn(
                "h-11 w-full rounded-xl border border-zinc-800/80 bg-zinc-950/40 px-3 text-sm text-zinc-100",
                "outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/40 focus:ring-4 focus:ring-emerald-500/10"
              )}
            />
            <button
              type="button"
              disabled={isLoading || !preferences}
              onClick={() => savePreferences({ ffmpegPath: ffmpegPathDraft })}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-500/25 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              保存
            </button>
          </div>
        </Field>
      </div>
    </div>
  )
}
