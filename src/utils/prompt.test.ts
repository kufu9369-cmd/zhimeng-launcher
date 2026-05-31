import { describe, expect, it } from "vitest"
import type { AssetItem } from "@/types/domain"
import { getMentionQuery, tokenizePrompt } from "@/utils/prompt"

describe("tokenizePrompt", () => {
  it("splits prompt into text and asset tokens", () => {
    const assets: AssetItem[] = [
      { id: "a1", kind: "image", label: "@图片1", path: "x", name: "a", size: 1 },
      { id: "v1", kind: "video", label: "@视频1", path: "y", name: "b", size: 1 }
    ]
    const tokens = tokenizePrompt("让 @图片1 模仿 @视频1 的动作", assets)
    expect(tokens).toEqual([
      { type: "text", value: "让 " },
      { type: "asset", assetId: "a1", label: "@图片1" },
      { type: "text", value: " 模仿 " },
      { type: "asset", assetId: "v1", label: "@视频1" },
      { type: "text", value: " 的动作" }
    ])
  })
})

describe("getMentionQuery", () => {
  it("returns mention query near caret", () => {
    const text = "让 @图"
    const caret = text.length
    expect(getMentionQuery(text, caret)).toEqual({ start: 2, end: 4, query: "图" })
  })
})

