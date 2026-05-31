const { workerData, parentPort } = require("worker_threads");
const path = require("path");
const fs = require("fs");
const fsp = require("fs/promises");
const { spawn } = require("child_process");
const { pipeline } = require("stream/promises");
const { Readable } = require("stream");

function postJob(job) {
  parentPort?.postMessage({ type: "job:update", job });
}

function extLower(p) {
  return path.extname(p || "").toLowerCase();
}

function guessMimeType(filePath, kind) {
  const ext = extLower(filePath);
  if (kind === "image") {
    if (ext === ".png") return "image/png";
    if (ext === ".webp") return "image/webp";
    return "image/jpeg";
  }
  if (kind === "audio") {
    if (ext === ".wav") return "audio/wav";
    if (ext === ".m4a") return "audio/mp4";
    return "audio/mpeg";
  }
  if (kind === "video") {
    if (ext === ".mov") return "video/quicktime";
    if (ext === ".webm") return "video/webm";
    return "video/mp4";
  }
  return "application/octet-stream";
}

async function fileToBase64(filePath) {
  const buf = await fsp.readFile(filePath);
  return buf.toString("base64");
}

async function downloadToFile(url, outPath) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`下载失败: HTTP ${res.status}`);
  }
  await fsp.mkdir(path.dirname(outPath), { recursive: true });
  const nodeStream = Readable.fromWeb(res.body);
  await pipeline(nodeStream, fs.createWriteStream(outPath));
}

function runFfmpeg(ffmpegPath, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegPath, args, { windowsHide: true });
    let stderr = "";
    proc.stderr.on("data", (d) => {
      if (stderr.length < 8000) stderr += d.toString();
    });
    proc.on("error", (e) => reject(e));
    proc.on("close", (code) => {
      if (code === 0) resolve(true);
      else reject(new Error(stderr || `FFmpeg 退出码: ${code}`));
    });
  });
}

async function preprocessAsset(asset, assetsDir, ffmpegPath) {
  const id = asset.id;
  const inPath = asset.path;
  const kind = asset.kind;
  const baseName = `${id}_${Date.now()}`;
  const outDir = path.join(assetsDir, id);
  await fsp.mkdir(outDir, { recursive: true });

  if (kind === "image") {
    const outPath = path.join(outDir, `${baseName}.jpg`);
    await runFfmpeg(ffmpegPath, ["-y", "-i", inPath, "-vf", "scale='min(1920,iw)':-2", "-q:v", "3", outPath]);
    return { ...asset, processedPath: outPath };
  }

  if (kind === "video") {
    const outPath = path.join(outDir, `${baseName}.mp4`);
    await runFfmpeg(ffmpegPath, [
      "-y",
      "-i",
      inPath,
      "-vf",
      "scale=-2:720",
      "-r",
      "30",
      "-an",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "28",
      outPath
    ]);
    return { ...asset, processedPath: outPath };
  }

  if (kind === "audio") {
    const outPath = path.join(outDir, `${baseName}.mp3`);
    await runFfmpeg(ffmpegPath, ["-y", "-i", inPath, "-vn", "-b:a", "128k", "-ar", "44100", outPath]);
    return { ...asset, processedPath: outPath };
  }

  return asset;
}

async function createTask(baseUrl, apiKey, payload) {
  const res = await fetch(`${baseUrl.replace(/\/$/, "")}/contents/generations/tasks`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify(payload)
  });
  const text = await res.text();
  if (!res.ok) throw new Error(text || `创建任务失败: ${res.status}`);
  const parsed = JSON.parse(text);
  const taskId = parsed.id || parsed.taskId || parsed.data?.id;
  if (!taskId) throw new Error("创建任务失败: 未返回任务 ID");
  return String(taskId);
}

async function getTaskStatus(baseUrl, apiKey, taskId) {
  const res = await fetch(`${baseUrl.replace(/\/$/, "")}/contents/generations/tasks/${taskId}`, {
    headers: { authorization: `Bearer ${apiKey}` }
  });
  const text = await res.text();
  if (!res.ok) throw new Error(text || `查询任务失败: ${res.status}`);
  const parsed = JSON.parse(text);
  return parsed;
}

async function run() {
  const { job, request, preferences, apiKey, paths } = workerData;
  const baseUrl = preferences?.provider?.baseUrl ? String(preferences.provider.baseUrl) : "";
  const ffmpegPath = preferences?.ffmpegPath ? String(preferences.ffmpegPath) : "ffmpeg";

  let current = { ...job };

  const update = (patch) => {
    current = { ...current, ...patch };
    postJob(current);
  };

  update({ status: "running", progress: 1 });

  if (!apiKey) {
    update({ status: "failed", errorMessage: "未设置 API Key（设置页保存后再试）" });
    return;
  }

  if (!baseUrl) {
    update({ status: "failed", errorMessage: "未设置 Provider Base URL（设置页配置后再试）" });
    return;
  }

  const assets = Array.isArray(request?.assets) ? request.assets : [];
  const totalAssets = assets.length;

  update({ status: "running", progress: 3, stage: "preprocess" });

  const processed = [];
  for (let i = 0; i < assets.length; i++) {
    const a = assets[i];
    update({ status: "running", progress: Math.min(20, 3 + Math.round(((i + 1) / Math.max(1, totalAssets)) * 17)), stage: "preprocess", stageDetail: `正在压制素材 ${i + 1}/${totalAssets}` });
    const p = await preprocessAsset(a, paths.assetsDir, ffmpegPath);
    processed.push(p);
  }

  update({ status: "running", progress: 22, stage: "upload" });

  const maxBytes = 25 * 1024 * 1024;
  const contentItems = [{ type: "text", text: String(request?.promptRaw ?? "") }];

  for (let i = 0; i < processed.length; i++) {
    const p = processed[i];
    const usePath = p.processedPath || p.path;
    const stat = await fsp.stat(usePath);
    if (stat.size > maxBytes) throw new Error(`素材过大（超过 25MB），请缩短视频或降低分辨率`);
    const contentBase64 = await fileToBase64(usePath);
    const mimeType = guessMimeType(usePath, p.kind);

    if (p.kind === "image") {
      contentItems.push({
        type: "image_url",
        image_url: { url: `data:${mimeType};base64,${contentBase64}` },
        role: "reference_image"
      });
    } else if (p.kind === "video") {
      contentItems.push({
        type: "video_url",
        video_url: { url: `data:${mimeType};base64,${contentBase64}` },
        role: "reference_video"
      });
    } else if (p.kind === "audio") {
      contentItems.push({
        type: "audio_url",
        audio_url: { url: `data:${mimeType};base64,${contentBase64}` },
        role: "reference_audio"
      });
    }

    update({
      status: "running",
      progress: Math.min(45, 22 + Math.round(((i + 1) / Math.max(1, processed.length)) * 23)),
      stage: "upload",
      stageDetail: `正在组装素材 ${i + 1}/${processed.length}`
    });
  }

  const params = request?.params ?? {};
  const payload = {
    model: params.model || "doubao-seedance-2-0-260128",
    content: contentItems,
    generate_audio: params.generateAudio ?? false,
    ratio: params.aspectRatio || "16:9",
    duration: params.durationSec || 6,
    watermark: false
  };

  update({ status: "running", progress: 50, stage: "submit" });
  const taskId = await createTask(baseUrl, apiKey, payload);

  update({ status: "running", progress: 55, stage: "poll", remoteJobId: taskId });

  const pollIntervalMs = Math.max(3000, Math.min(5000, Number(preferences?.pollIntervalMs ?? 4000)));
  const startedAt = Date.now();

  while (true) {
    await new Promise((r) => setTimeout(r, pollIntervalMs));
    const status = await getTaskStatus(baseUrl, apiKey, taskId);

    const s = String(status.status || status.state || status.data?.status || "running");
    const progress = Number(status.progress ?? status.data?.progress ?? NaN);
    const normalized = Number.isFinite(progress)
      ? Math.max(0, Math.min(100, Math.round(progress)))
      : undefined;

    if (s === "failed" || s === "error") {
      const msg =
        status.errorMessage ||
        status.message ||
        status.data?.errorMessage ||
        status.error?.message ||
        "生成失败";
      update({
        status: "failed",
        progress: normalized ?? current.progress,
        errorMessage: String(msg)
      });
      return;
    }

    if (s === "succeeded" || s === "success" || s === "completed") {
      const resultUrl =
        status.content?.video_url ||
        status.resultUrl ||
        status.url ||
        status.data?.resultUrl ||
        status.data?.url ||
        status.result?.video_url ||
        status.data?.result?.video_url;
      if (!resultUrl) {
        update({ status: "failed", errorMessage: "生成成功但未返回下载地址" });
        return;
      }
      update({ status: "running", progress: 95, stage: "download" });
      const outName = `${job.id}.mp4`;
      const outPath = path.join(String(preferences?.downloadDir || ""), outName);
      await downloadToFile(String(resultUrl), outPath);
      update({ status: "succeeded", progress: 100, outputPath: outPath, stage: "done" });
      return;
    }

    update({
      status: "running",
      progress: normalized ?? Math.min(94, Math.max(55, (Date.now() - startedAt) / 1000)),
      stage: "poll",
      stageDetail: "视频生成中..."
    });
  }
}

run().catch((e) => {
  const msg = e?.message ? String(e.message) : "未知错误";
  const job = workerData?.job;
  postJob({ ...job, status: "failed", errorMessage: msg });
});

