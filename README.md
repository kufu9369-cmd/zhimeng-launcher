# 织梦启动器

> 基于 Seedance 2.0 的 AI 视频生成桌面工具 · Electron + React · 火山引擎

**织梦启动器** 是国内首款基于[火山引擎 Seedance 2.0](https://www.volcengine.com/product/seedance) 多模态音视频生成大模型的桌面应用。支持多素材智能管理、强控提示词编辑、批量任务队列，让每个人都能用 AI 拍电影。

Seedance 2.0 在 2026 年戛纳电影节首次亮相即引发轰动——15 人团队用 14 天制作出全球首部 95 分钟 AI 长片，成本不到传统方式的 1%。

## ✨ 功能

- **Seedance 2.0 驱动** — 接入火山引擎最新多模态视频生成模型
- **多素材管理** — 图片、视频素材统一管理，拖拽导入
- **强控提示词** — 精确控制画面构图、运镜、风格和时长
- **任务队列** — 批量提交生成任务，实时查看进度和日志
- **本地安全** — API Key 加密存储在系统密钥链，不上传云端
- **开箱即用** — NSIS 安装包，选目录→安装→开始生成

## 🚀 快速开始

### 下载安装

从 [Releases](../../releases) 下载 `织梦启动器 Setup x.x.x.exe`，双击安装。

### 开发环境

```bash
# 安装依赖
npm install

# 启动开发模式（Vite + Electron 热重载）
npm run dev

# 单独启动 Electron
npm start
```

### 构建安装包

```bash
# 完整构建（编译 + NSIS 安装器）
npm run dist

# 仅构建前端
npm run build
```

输出到 `release/` 目录。

### 获取 API Key

1. 注册 [火山引擎](https://console.volcengine.com/)
2. 开通 Seedance 2.0 服务
3. 在应用中填入 API Key

## 📁 项目结构

```
织梦启动器/
├── src/                    # React 前端源码
│   ├── components/         # UI 组件（素材池、提示词编辑器等）
│   ├── pages/              # 页面（生成/任务/设置）
│   ├── stores/             # Zustand 状态管理
│   ├── hooks/              # 自定义 Hooks
│   ├── types/              # TypeScript 类型定义
│   └── utils/              # 工具函数 + 提示词解析
├── electron/               # Electron 主进程
│   ├── main.cjs            # 窗口管理 + IPC + FFmpeg 调度
│   ├── preload.cjs         # 安全桥接层
│   └── worker-job.cjs      # 生成任务 Worker 线程
├── ffmpeg/                 # FFmpeg 便携版（构建时打包）
├── public/                 # 静态资源
└── dist/                   # 前端构建输出
```

## 🛠️ 技术栈

| 层级 | 技术 |
|------|------|
| AI 模型 | 火山引擎 Seedance 2.0 |
| 桌面框架 | Electron 36 |
| 前端 | React 18 + TypeScript 5.8 |
| 构建 | Vite 6 + electron-builder |
| UI | Tailwind CSS 3 |
| 状态管理 | Zustand 5 |
| 图标 | Lucide React |
| 路由 | React Router 7 |
| 视频处理 | FFmpeg |
| 打包 | NSIS 安装器（中文） |

## 🔧 系统要求

- Windows 10/11 (x64)
- 磁盘空间: ~2GB
- 火山引擎账号（Seedance 2.0 API）

## 📄 License

MIT

## 👤 作者

傅枯
