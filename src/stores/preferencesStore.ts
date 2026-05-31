import { create } from "zustand"
import type { Preferences } from "@/types/domain"
import { native } from "@/lib/native"

type PreferencesState = {
  preferences: Preferences | null
  apiKey: string
  isLoading: boolean
  error: string | null
  load: () => Promise<void>
  savePreferences: (patch: Partial<Preferences>) => Promise<void>
  saveApiKey: (value: string) => Promise<void>
}

const emptyPrefs: Preferences = {
  downloadDir: "",
  ffmpegPath: "",
  pollIntervalMs: 4000,
  theme: "dark",
  provider: { kind: "seedance", baseUrl: "https://ark.cn-beijing.volces.com/api/v3" }
}

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  preferences: null,
  apiKey: "",
  isLoading: false,
  error: null,
  load: async () => {
    if (!native.isAvailable()) {
      set({ preferences: emptyPrefs, apiKey: "", isLoading: false, error: "未连接到 Electron 主进程" })
      return
    }
    set({ isLoading: true, error: null })
    try {
      const [preferences, apiKey] = await Promise.all([native.preferencesGet(), native.secureGetApiKey()])
      set({ preferences, apiKey, isLoading: false })
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "加载失败" })
    }
  },
  savePreferences: async (patch) => {
    if (!native.isAvailable()) {
      set({ preferences: { ...(get().preferences ?? emptyPrefs), ...patch } as Preferences })
      return
    }
    set({ isLoading: true, error: null })
    try {
      const next = await native.preferencesSet(patch)
      set({ preferences: next, isLoading: false })
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "保存失败" })
    }
  },
  saveApiKey: async (value) => {
    if (!native.isAvailable()) {
      set({ apiKey: value })
      return
    }
    set({ isLoading: true, error: null })
    try {
      await native.secureSetApiKey(value)
      set({ apiKey: value, isLoading: false })
    } catch (e) {
      set({ isLoading: false, error: e instanceof Error ? e.message : "保存失败" })
    }
  }
}))
