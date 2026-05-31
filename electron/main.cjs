const { app, BrowserWindow, ipcMain, dialog, Menu } = require("electron");
const path = require("path");
const fs = require("fs");
const fsp = require("fs/promises");
const os = require("os");
const crypto = require("crypto");
const { Worker } = require("worker_threads");

const keytar = require("keytar");

const APP_SERVICE = "multi-asset-video-generator";
const ACCOUNT_API_KEY = "apiKey";

const userDataDir = app.getPath("userData");
const dataDir = path.join(userDataDir, "data");
const assetsDir = path.join(dataDir, "assets");
const preferencesPath = path.join(dataDir, "preferences.json");
const jobsPath = path.join(dataDir, "jobs.json");
const disclaimerPath = path.join(dataDir, ".disclaimer_accepted");

function resolveFfmpegPath(preferences) {
  const configured = preferences?.ffmpegPath ? String(preferences.ffmpegPath) : "";
  if (configured && fs.existsSync(configured)) return configured;

  const exeName = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
  const candidates = [];

  if (app.isPackaged) {
    candidates.push(path.join(process.resourcesPath, "ffmpeg", exeName));
    candidates.push(path.join(process.resourcesPath, "ffmpeg", "bin", exeName));
    candidates.push(path.join(process.resourcesPath, "ffmpeg", "ffmpeg", "bin", exeName));
  } else {
    candidates.push(path.join(process.cwd(), "ffmpeg", exeName));
    candidates.push(path.join(process.cwd(), "ffmpeg", "bin", exeName));
    candidates.push(path.join(process.cwd(), "ffmpeg", "ffmpeg", "bin", exeName));
  }

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }

  return "ffmpeg";
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function ensureDirs() {
  await fsp.mkdir(assetsDir, { recursive: true });
}

async function readJson(filePath, fallback) {
  try {
    const text = await fsp.readFile(filePath, "utf-8");
    const parsed = safeJsonParse(text);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

async function writeJson(filePath, value) {
  await fsp.mkdir(path.dirname(filePath), { recursive: true });
  await fsp.writeFile(filePath, JSON.stringify(value, null, 2), "utf-8");
}

function randomId(prefix) {
  return `${prefix}_${crypto.randomBytes(8).toString("hex")}`;
}

function getDefaultPreferences() {
  return {
    downloadDir: path.join(os.homedir(), "Downloads"),
    ffmpegPath: "",
    pollIntervalMs: 4000,
    theme: "dark",
    provider: {
      kind: "seedance",
      baseUrl: "https://ark.cn-beijing.volces.com/api/v3"
    }
  };
}

async function getPreferences() {
  const prefs = await readJson(preferencesPath, getDefaultPreferences());
  return { ...getDefaultPreferences(), ...prefs };
}

async function setPreferences(patch) {
  const current = await getPreferences();
  const next = { ...current, ...patch, provider: { ...current.provider, ...(patch.provider ?? {}) } };
  await writeJson(preferencesPath, next);
  return next;
}

async function getJobs() {
  return await readJson(jobsPath, []);
}

async function upsertJob(job) {
  const list = await getJobs();
  const idx = list.findIndex((j) => j.id === job.id);
  const next = idx >= 0 ? [...list.slice(0, idx), job, ...list.slice(idx + 1)] : [job, ...list];
  await writeJson(jobsPath, next);
}

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    backgroundColor: "#0b0f14",
    icon: path.join(__dirname, "..", "public", "icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }

  mainWindow.webContents.on("did-finish-load", () => {
    setTimeout(async () => {
      await showDisclaimerIfNeeded();
    }, 500);
  });
}

async function showDisclaimerIfNeeded() {
  try {
    await fsp.access(disclaimerPath, fs.constants.F_OK);
    return; // already accepted
  } catch {
    // file doesn't exist, show disclaimer
  }

  if (!mainWindow || mainWindow.isDestroyed()) return;

  const result = await dialog.showMessageBox(mainWindow, {
    type: "info",
    title: "用户声明与免责条款",
    message: "请仔细阅读以下声明，使用本软件即表示同意：",
    detail: [
      "1. 本软件仅为火山引擎 Seedance 2.0 API 的调用客户端，AI 视频生成服务由火山引擎提供，所有生成内容由火山引擎负责处理。",
      "2. 用户需确保输入内容（文字、图片、视频）为合法授权内容，不得用于生成违法、违规、侵权内容，否则后果自负。",
      "3. API 调用费用由火山引擎按量收取，本软件不额外收费，用户需自行管理账户余额与额度，最终费用以火山引擎账单为准。",
      "4. 本软件不对生成内容的准确性、合规性、版权做任何保证，因使用生成内容产生的一切纠纷与损失，由用户自行承担。",
      "5. 本软件不存储用户的 API Key 与生成内容，仅在调用 API 时传输必要数据，传输过程遵守火山引擎隐私政策。",
      "6. 若火山引擎 API 服务中断、调整或下线，本软件的视频生成功能将受影响，本软件不承担任何损失。"
    ].join("\n\n"),
    buttons: ["同意并继续", "退出"],
    defaultId: 0,
    cancelId: 1,
    noLink: true
  });

  if (result.response === 0) {
    await fsp.mkdir(path.dirname(disclaimerPath), { recursive: true });
    await fsp.writeFile(disclaimerPath, String(Date.now()), "utf-8");
  } else {
    app.quit();
  }
}

function sendToRenderer(channel, payload) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send(channel, payload);
}

async function startJobWorker(payload) {
  const workerPath = path.join(__dirname, "worker-job.cjs");
  const worker = new Worker(workerPath, { workerData: payload });
  worker.on("message", async (msg) => {
    if (msg?.type === "job:update") {
      await upsertJob(msg.job);
      sendToRenderer("job:update", msg.job);
    }
  });
  worker.on("error", async (err) => {
    const job = {
      id: payload.job.id,
      status: "failed",
      progress: 0,
      errorMessage: err?.message ? String(err.message) : "Worker error",
      createdAt: payload.job.createdAt
    };
    await upsertJob(job);
    sendToRenderer("job:update", job);
  });
  return worker;
}

const activeWorkers = new Map();

async function registerIpc() {
  ipcMain.handle("app:ping", async (_event, payload) => {
    return { ok: true, echo: payload ?? null, ts: Date.now() };
  });

  ipcMain.handle("preferences:get", async () => {
    await ensureDirs();
    return await getPreferences();
  });

  ipcMain.handle("preferences:set", async (_event, patch) => {
    await ensureDirs();
    return await setPreferences(patch ?? {});
  });

  ipcMain.handle("secure:getApiKey", async () => {
    const v = await keytar.getPassword(APP_SERVICE, ACCOUNT_API_KEY);
    return v ?? "";
  });

  ipcMain.handle("secure:setApiKey", async (_event, value) => {
    const v = value ? String(value) : "";
    if (!v) {
      await keytar.deletePassword(APP_SERVICE, ACCOUNT_API_KEY);
      return true;
    }
    await keytar.setPassword(APP_SERVICE, ACCOUNT_API_KEY, v);
    return true;
  });

  ipcMain.handle("dialog:selectDirectory", async () => {
    const r = await dialog.showOpenDialog({ properties: ["openDirectory", "createDirectory"] });
    if (r.canceled) return "";
    return r.filePaths?.[0] ?? "";
  });

  ipcMain.handle("jobs:list", async () => {
    await ensureDirs();
    return await getJobs();
  });

  ipcMain.handle("jobs:create", async (_event, req) => {
    await ensureDirs();
    const prefs = await getPreferences();
    const apiKey = await keytar.getPassword(APP_SERVICE, ACCOUNT_API_KEY);

    const id = randomId("job");
    const job = {
      id,
      status: "queued",
      progress: 0,
      createdAt: new Date().toISOString(),
      params: req?.params ?? null,
      promptRaw: req?.promptRaw ?? "",
      assets: req?.assets ?? []
    };

    await upsertJob(job);
    sendToRenderer("job:update", job);

    const workerPayload = {
      job,
      request: req ?? {},
      preferences: { ...prefs, ffmpegPath: resolveFfmpegPath(prefs) },
      apiKey: apiKey ?? "",
      paths: { assetsDir }
    };

    const worker = await startJobWorker(workerPayload);
    activeWorkers.set(id, worker);
    worker.on("exit", () => {
      activeWorkers.delete(id);
    });

    return id;
  });

  ipcMain.handle("jobs:cancel", async (_event, jobId) => {
    const id = jobId ? String(jobId) : "";
    const worker = activeWorkers.get(id);
    if (worker) {
      worker.terminate();
      activeWorkers.delete(id);
    }
    const jobs = await getJobs();
    const existing = jobs.find((j) => j.id === id);
    if (existing && existing.status !== "succeeded" && existing.status !== "failed") {
      const next = { ...existing, status: "failed", errorMessage: "已取消" };
      await upsertJob(next);
      sendToRenderer("job:update", next);
    }
    return true;
  });
}

const menuTemplate = [
  {
    label: "文件",
    submenu: [
      { label: "退出", accelerator: "Alt+F4", role: "quit" }
    ]
  },
  {
    label: "编辑",
    submenu: [
      { label: "撤销", accelerator: "Ctrl+Z", role: "undo" },
      { label: "重做", accelerator: "Ctrl+Y", role: "redo" },
      { type: "separator" },
      { label: "剪切", accelerator: "Ctrl+X", role: "cut" },
      { label: "复制", accelerator: "Ctrl+C", role: "copy" },
      { label: "粘贴", accelerator: "Ctrl+V", role: "paste" },
      { label: "全选", accelerator: "Ctrl+A", role: "selectAll" }
    ]
  },
  {
    label: "视图",
    submenu: [
      { label: "刷新", accelerator: "Ctrl+R", role: "reload" },
      { label: "开发者工具", accelerator: "F12", role: "toggleDevTools" }
    ]
  },
  {
    label: "窗口",
    submenu: [
      { label: "最小化", role: "minimize" },
      { label: "关闭", role: "close" }
    ]
  },
  {
    label: "帮助",
    submenu: [
      {
        label: "关于织梦启动器",
        click: () => {
          const { dialog } = require("electron");
          dialog.showMessageBox({ message: "织梦启动器 v1.0.0", detail: "请去 QQ 群 1106223281" });
        }
      }
    ]
  }
];

const menu = Menu.buildFromTemplate(menuTemplate);
Menu.setApplicationMenu(menu);

app.whenReady().then(async () => {
  await ensureDirs();
  await registerIpc();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
