export type AssetKind = "image" | "video" | "audio"

export type AssetItem = {
  id: string
  kind: AssetKind
  label: string
  path: string
  name: string
  size: number
  previewUrl?: string
}

export type GenerateParams = {
  model: string
  aspectRatio: "16:9" | "9:16" | "1:1"
  durationSec: 4 | 6 | 8 | 10
  generateAudio: boolean
}

export type PromptToken =
  | { type: "text"; value: string }
  | { type: "asset"; assetId: string; label: string }

export type Preferences = {
  downloadDir: string
  ffmpegPath: string
  pollIntervalMs: number
  theme: "dark" | "light"
  provider: { kind: "seedance"; baseUrl: string }
}

export type JobStatus = "queued" | "running" | "succeeded" | "failed"

export type JobItem = {
  id: string
  status: JobStatus
  progress: number
  createdAt: string
  promptRaw?: string
  params?: GenerateParams | null
  assets?: Array<{ id: string; kind: AssetKind; label: string; path: string }>
  stage?: string
  stageDetail?: string
  remoteJobId?: string
  outputPath?: string
  errorMessage?: string
}

export type GenerateRequest = {
  promptRaw: string
  params: GenerateParams
  assets: Array<{ id: string; kind: AssetKind; label: string; path: string }>
}

