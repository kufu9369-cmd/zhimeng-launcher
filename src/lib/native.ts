import type { GenerateRequest, JobItem, Preferences } from "@/types/domain"

type NativeApi = NonNullable<Window["native"]>

function requireNative(): NativeApi {
  const api = window.native
  if (!api) throw new Error("当前未运行在 Electron 环境")
  return api
}

export const native = {
  isAvailable: () => Boolean(window.native),
  ping: (payload?: unknown) => requireNative().ping(payload),
  preferencesGet: async () => (await requireNative().preferencesGet()) as Preferences,
  preferencesSet: async (patch: Partial<Preferences>) => (await requireNative().preferencesSet(patch)) as Preferences,
  secureGetApiKey: () => requireNative().secureGetApiKey(),
  secureSetApiKey: (value: string) => requireNative().secureSetApiKey(value),
  selectDirectory: () => requireNative().selectDirectory(),
  jobsList: async () => (await requireNative().jobsList()) as JobItem[],
  jobsCreate: (req: GenerateRequest) => requireNative().jobsCreate(req),
  jobsCancel: (jobId: string) => requireNative().jobsCancel(jobId),
  getFilePath: (file: File) => requireNative().getFilePath(file),
  onJobUpdate: (handler: (job: JobItem) => void) => requireNative().onJobUpdate((p) => handler(p as JobItem))
}

