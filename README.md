# 织梦启动器

> AI 视频生成桌面工具 · 多素材强控 · Electron + React

基于 Electron 构建的 AI 视频生成桌面应用，支持多素材管理、强控提示词编辑，一键生成高质量视频。

## ✨ 功能

- **多素材管理** — 图片、视频素材统一管理，拖拽导入
- **强控提示词** — 精确控制视频生成参数和风格
- **任务队列** — 批量生成，实时查看进度
- **火山引擎 API** — 国内直连，无需魔法上网
- **本地配置** — API Key 加密存储在本地，安全可靠
- **跨平台** — Windows 原生支持

## 🚀 快速开始

### 开发环境

```bash
# 安装依赖
npm install

# 启动开发模式（Vite + Electron 热重载）
npm run dev

# 单独启动 Electron（需要先 npm run build）
npm start
```

### 构建安装包

```bash
# 完整构建（编译 + 打包 NSIS 安装器）
npm run dist

# 仅构建前端
npm run build
```

安装包输出到 `release/` 目录。

## 📁 项目结构

```
织梦启动器/
├── src/                    # React 前端源码
│   ├── components/         # UI 组件
│   ├── pages/              # 页面
│   ├── stores/             # Zustand 状态管理
│   ├── hooks/              # 自定义 Hooks
│   ├── lib/                # 工具库
│   ├── types/              # TypeScript 类型
│   └── utils/              # 工具函数
├── electron/               # Electron 主进程
│   ├── main.cjs            # 主进程入口
│   ├── preload.cjs         # 预加载脚本
│   └── worker-job.cjs      # Worker 线程
├── ffmpeg/                 # FFmpeg 便携版（构建时打包）
├── public/                 # 静态资源
└── dist/                   # 前端构建输出
```

## 🛠️ 技术栈

| 层级 | 技术 |
|------|------|
| 桌面框架 | Electron 36 |
| 前端 | React 18 + TypeScript 5.8 |
| 构建 | Vite 6 + electron-builder |
| UI | Tailwind CSS 3 |
| 状态管理 | Zustand 5 |
| 图标 | Lucide React |
| 路由 | React Router 7 |
| 打包 | NSIS 安装器（中文） |

## 🔧 系统要求

- Windows 10/11 (x64)
- Node.js 18+
- 磁盘空间: ~2GB

## 📄 License

MIT

## 👤 作者

傅枯
