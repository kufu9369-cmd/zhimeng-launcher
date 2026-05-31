## 1. 架构设计

```mermaid
flowchart LR
  R["Renderer(React UI)"] -->| "IPC" | M["Main(Electron 主进程)"]
  M --> W["Worker Threads(压制/上传/轮询)"]
  R -->| "读取/写入偏好" | FS["本地文件系统(AppData)"]
  M -->| "安全存储" | KT["系统凭据(Keytar)"]
  W -->| "调用" | FF["FFmpeg(本地二进制)"]
  W -->| "HTTP(S)" | API["外部视频生成 API(Seedance 2.0 等)"]
  W -->| "下载" | FS
```

## 2. 技术说明
- 桌面壳：Electron（Renderer + Main + IPC）
- 前端：React@18 + TypeScript + tailwindcss@3 + zustand（状态管理）
- 构建：Vite（用于 React/Tailwind 开发构建），Electron 打包阶段再集成（MVP 以开发态为主）
- 本地安全存储：keytar（API Key 写入系统凭据管理器/钥匙串）
- 本地媒体处理：FFmpeg（主进程调度，Worker 执行），支持路径自动探测与设置页手动指定
- 后台并发：Node.js worker_threads（压制、上传、轮询、下载均在 Worker 内执行，避免阻塞 UI）
- 数据持久化：本地 JSON 文件（任务记录、下载目录、最近使用的模型参数等），存放于 AppData

## 3. 路由定义
| 路由 | 用途 |
|------|------|
| /generate | 造梦台：素材池、提示词编辑器、参数控制、状态栏 |
| /jobs | 任务列表：历史任务、失败原因、重试、打开文件 |
| /settings | 设置：API Key、下载目录、FFmpeg 路径、自检 |

## 4. 外部 API 适配定义（无自建后端）
说明：不同供应商的字段可能不同，MVP 采用“适配层”将 UI 侧统一模型映射到具体供应商请求。

### 4.1 TypeScript 类型（统一领域模型）

```ts
export type AssetKind = "image" | "video" | "audio";

export type AssetRecord = {
  id: string;
  kind: AssetKind;
  label: string;
  originalPath: string;
  processedPath?: string;
  meta?: {
    width?: number;
    height?: number;
    durationSec?: number;
  };
};

export type PromptToken =
  | { type: "text"; value: string }
  | { type: "asset"; assetId: string; label: string };

export type GenerateParams = {
  model: string;
  aspectRatio: "16:9" | "9:16" | "1:1";
  durationSec: 4 | 6 | 8 | 10;
};

export type GenerateJobCreateRequest = {
  tokens: PromptToken[];
  assets: Array<{
    id: string;
    kind: AssetKind;
    contentBase64: string;
    mimeType: string;
  }>;
  params: GenerateParams;
};

export type GenerateJobCreateResponse = {
  jobId: string;
};

export type GenerateJobStatus =
  | { status: "queued"; progress?: number }
  | { status: "running"; progress?: number }
  | { status: "succeeded"; progress: 100; resultUrl: string }
  | { status: "failed"; errorMessage: string };
```

### 4.2 适配层职责
- 请求组装：将 `PromptToken[] + assets[] + params` 映射为供应商所需 JSON（含多模态字段）
- 上传策略：大文件优先使用供应商的“先上传后引用”接口（如存在）；否则走 Base64（MVP 可先实现）
- 轮询策略：3–5 秒一次；失败重试与超时上限；取消时停止轮询并中止后续下载

## 5. 数据模型（本地）

### 5.1 ER 图（本地概念模型）

```mermaid
erDiagram
  ASSET ||--o{ JOB_ASSET : "used_in"
  JOB ||--o{ JOB_ASSET : "references"

  ASSET {
    string id
    string kind
    string label
    string originalPath
    string processedPath
  }

  JOB {
    string id
    string status
    string promptRaw
    string model
    string aspectRatio
    int durationSec
    int progress
    string outputPath
    string errorMessage
    string createdAt
  }

  JOB_ASSET {
    string jobId
    string assetId
  }
```

### 5.2 本地存储约定
- `assets/`：预处理后的素材缓存（按 assetId 分目录或文件名）
- `jobs.json`：任务列表与状态快照（仅存必要字段，避免敏感信息）
- `preferences.json`：下载目录、默认模型参数、FFmpeg 路径等
- API Key：仅存系统凭据，不落盘到 JSON
