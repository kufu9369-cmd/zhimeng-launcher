import { useEffect, useMemo, useState } from "react"
import { NavLink } from "react-router-dom"
import { Coffee, ExternalLink, Film, ListVideo, Settings2, Sparkles, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { useJobsStore } from "@/stores/jobsStore"
import { usePreferencesStore } from "@/stores/preferencesStore"

const navItems = [
  { to: "/generate", label: "造梦台", icon: Sparkles },
  { to: "/jobs", label: "任务", icon: ListVideo },
  { to: "/settings", label: "设置", icon: Settings2 }
] as const

export default function AppShell({ children }: { children: React.ReactNode }) {
  const loadJobs = useJobsStore((s) => s.load)
  const startListening = useJobsStore((s) => s.startListening)
  const loadPrefs = usePreferencesStore((s) => s.load)
  const jobs = useJobsStore((s) => s.jobs)
  const preferences = usePreferencesStore((s) => s.preferences)
  const [donateOpen, setDonateOpen] = useState(false)

  useEffect(() => {
    const html = document.documentElement
    if (preferences?.theme === "light") {
      html.classList.add("light")
    } else {
      html.classList.remove("light")
    }
  }, [preferences?.theme])

  const usage = useMemo(() => {
    const succeeded = jobs.filter((j) => j.status === "succeeded")
    const totalSeconds = succeeded.reduce((sum, j) => {
      const d = j.params?.durationSec ?? 5
      return sum + d
    }, 0)
    return { count: succeeded.length, totalSeconds }
  }, [jobs])

  useEffect(() => {
    loadPrefs()
    loadJobs()
    const unsub = startListening()
    return () => unsub()
  }, [loadPrefs, loadJobs, startListening])

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto grid min-h-screen grid-cols-[260px_1fr]">
        <aside className="border-r border-zinc-800/80 bg-zinc-950/60 p-5">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl border border-emerald-400/30 bg-emerald-500/10 text-emerald-300 shadow-[0_0_0_1px_rgba(16,185,129,0.15),0_0_40px_rgba(16,185,129,0.08)]">
              <Film className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <div className="font-semibold tracking-wide">织梦启动器</div>
            </div>
          </div>

          <nav className="mt-8 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                      "hover:bg-zinc-900/60 hover:text-zinc-50",
                      isActive
                        ? "bg-emerald-500/10 text-emerald-200 shadow-[inset_0_0_0_1px_rgba(16,185,129,0.25)]"
                        : "text-zinc-300"
                    )
                  }
                >
                  <Icon className="h-4 w-4 opacity-90" />
                  <span className="tracking-wide">{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          <div className="mt-8 rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-4">
            <div className="text-xs font-medium text-zinc-300">提示</div>
            <div className="mt-2 text-xs leading-relaxed text-zinc-400">
              拖入素材后在提示词里输入 @ 选择标签，再点击"开始造梦"。
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-orange-500/20 bg-orange-500/5 p-4">
            <div className="text-xs font-medium text-orange-300">注意额度消耗</div>
            <div className="mt-2 text-xs leading-relaxed text-orange-200">
              该用法消耗金币很多！新手学习 AI 视频慎用！
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-zinc-800/80 bg-zinc-950/40 p-4">
            <div className="text-xs font-medium text-zinc-300">用量统计</div>
            <div className="mt-2 space-y-1 text-xs text-zinc-400">
              <div className="flex justify-between">
                <span>已完成任务</span>
                <span className="font-mono text-zinc-200">{usage.count} 次</span>
              </div>
              <div className="flex justify-between">
                <span>累计生成时长</span>
                <span className="font-mono text-zinc-200">{usage.totalSeconds} 秒</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                window.open("https://console.volcengine.com/ark/billing/overview", "_blank")
              }}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700/80 bg-zinc-900/40 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-900/60"
            >
              <ExternalLink className="h-3 w-3" />
              跳转控制台查看余额
            </button>
          </div>

          <button
            type="button"
            onClick={() => setDonateOpen(true)}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs font-semibold text-amber-200 transition hover:border-amber-400/50 hover:bg-amber-500/20"
          >
            <Coffee className="h-4 w-4" />
            打赏
          </button>
        </aside>

        <main className="p-6">{children}</main>
      </div>

      {donateOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="relative mx-4 w-full max-w-sm overflow-hidden rounded-2xl border border-zinc-700/80 bg-zinc-950 p-6 shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
            <button
              type="button"
              onClick={() => setDonateOpen(false)}
              className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-xl border border-zinc-700/80 bg-zinc-900/60 text-zinc-400 transition hover:border-zinc-600 hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="text-center">
              <img
                src="./收款码.jpg"
                alt="收款码"
                className="mx-auto h-64 w-64 rounded-xl object-cover"
              />
              <p className="mt-4 text-sm leading-relaxed text-zinc-300">
                这个软件如果能帮助你，我很高兴！一杯奶茶钱让我回回本，感谢您的支持！
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
