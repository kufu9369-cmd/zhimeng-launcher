import { create } from "zustand"
import type { GenerateRequest, JobItem } from "@/types/domain"
import { native } from "@/lib/native"

type JobsState = {
  jobs: JobItem[]
  activeJobId: string | null
  isLoading: boolean
  error: string | null
  load: () => Promise<void>
  startListening: () => () => void
  createJob: (req: GenerateRequest) => Promise<string | null>
  cancelJob: (jobId: string) => Promise<void>
  setActiveJobId: (jobId: string | null) => void
}

function upsert(list: JobItem[], job: JobItem) {
  const idx = list.findIndex((j) => j.id === job.id)
  if (idx >= 0) return [...list.slice(0, idx), job, ...list.slice(idx + 1)]
  return [job, ...list]
}

export const useJobsStore = create<JobsState>((set, get) => ({
  jobs: [],
  activeJobId: null,
  isLoading: false,
  error: null,
  load: async () => {
    if (!native.isAvailable()) {
      set({ jobs: [], isLoading: false, error: "未连接到 Electron 主进程" })
      return
    }
    set({ isLoading: true, error: null })
    try {
      const jobs = await native.jobsList()
      set({ jobs, isLoading: false })
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "加载失败" })
    }
  },
  startListening: () => {
    if (!native.isAvailable()) return () => {}
    const unsubscribe = native.onJobUpdate((job) => {
      const state = get()
      const nextJobs = upsert(state.jobs, job)
      const activeJobId = state.activeJobId ?? job.id
      set({ jobs: nextJobs, activeJobId })
    })
    return unsubscribe
  },
  createJob: async (req) => {
    if (!native.isAvailable()) {
      set({ error: "未连接到 Electron 主进程" })
      return null
    }
    set({ isLoading: true, error: null })
    try {
      const id = await native.jobsCreate(req)
      set({ isLoading: false, activeJobId: id })
      return id
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "提交失败" })
      return null
    }
  },
  cancelJob: async (jobId) => {
    if (!native.isAvailable()) return
    await native.jobsCancel(jobId)
  },
  setActiveJobId: (jobId) => set({ activeJobId: jobId })
}))

