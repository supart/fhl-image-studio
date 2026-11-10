import type { ImageModelDescriptorLike } from "../platform/runtime/hostTypes.ts";
import { listImageModelsFromUpstream } from "../platform/runtime/host.ts";
import type { UpstreamProfile } from "../types/domain";
import { storageKey } from "./storageNamespace.ts";

export const IMAGE_MODEL_CATALOG_VERSION = 2;
export const IMAGE_MODEL_CATALOG_LS_KEY = storageKey("fhl.image-model-catalog.v2");
export const IMAGE_MODEL_TRANSPARENT_PROMPT = "Output on a fully transparent background with real alpha transparency and clean edges. Do not add a solid backdrop, drawn checkerboard, scenery, or watermark.";

export type ImageModelCatalogEntry = {
  id: string;
  description: string;
  imageCapable: boolean;
  supportsGenerations: boolean;
  supportsEdits: boolean;
  supportsTransparency: boolean;
  available: boolean;
  disabledReason?: string;
};

export type StoredImageModelCatalog = {
  version: number;
  baseURL: string;
  fetchedAt: number;
  models: ImageModelCatalogEntry[];
};

const KNOWN_DESCRIPTIONS: Record<string, string> = {
  "gpt-image-2.5-flare": "速度优先，适合批量生成和快速迭代。",
  "gpt-image-2.5-sunburst": "高精度，适合精细编辑、复杂细节和原生透明 PNG。",
  "gpt-image-2": "兼容原有 V2.0 工作方式，支持旧版稳定流程。",
};

const IMAGE_NAME_HINT = /(?:image|dall|imagen)/i;
const NON_IMAGE_HINT = /(?:embedding|embed|audio|speech|moderation|moderation|rerank|transcri(?:be|ption)|tts|whisper)/i;
const GPT_IMAGE_2_FAMILY = /^gpt-image-2(?:\.(\d+))?(?:-[a-z0-9][a-z0-9._-]*)?$/i;

function gptImage2Minor(modelID: string): number | null {
  const match = GPT_IMAGE_2_FAMILY.exec(modelID.trim());
  if (!match) return null;
  if (!match[1]) return 0;
  const minor = Number(match[1]);
  return Number.isSafeInteger(minor) ? minor : null;
}

function isGPTImage2FamilyID(modelID: string): boolean {
  return GPT_IMAGE_2_FAMILY.test(modelID.trim());
}

function isFuzzyImage25Alias(modelID: string): boolean {
  return modelID.trim().toLowerCase() === "gpt-image-2.5";
}

function cleanBaseURL(value: string): string {
  return String(value || "").trim().replace(/\/+$/, "").replace(/\/v1$/i, "").toLowerCase();
}

function cleanModelID(value: unknown): string {
  const id = typeof value === "string" ? value.trim() : "";
  if (!id || Array.from(id).length > 128 || /\p{Cc}/u.test(id)) return "";
  return id;
}

function explicitImageCapability(model: ImageModelDescriptorLike): boolean | undefined {
  const flags = [model.imageCapable, model.supportsGenerations, model.supportsEdits]
    .filter((value): value is boolean => typeof value === "boolean");
  if (flags.length === 0) return undefined;
  return flags.some(Boolean);
}

function isCandidateModel(model: ImageModelDescriptorLike): boolean {
  const id = cleanModelID(model.id);
  if (!id || NON_IMAGE_HINT.test(id)) return false;
  if (isGPTImage2FamilyID(id)) return true;
  const explicit = explicitImageCapability(model);
  if (explicit === true) return true;
  if (explicit === false) return false;
  return IMAGE_NAME_HINT.test(id);
}

function normalizeEntry(model: ImageModelDescriptorLike): ImageModelCatalogEntry | null {
  const id = cleanModelID(model.id);
  if (!id || !isCandidateModel(model)) return null;
  const known = KNOWN_DESCRIPTIONS[id.toLowerCase()];
  const imageCapable = model.imageCapable !== false;
  const supportsGenerations = model.supportsGenerations !== false;
  const supportsEdits = model.supportsEdits !== false;
  let available = model.available !== false && imageCapable && supportsGenerations;
  let disabledReason = typeof model.disabledReason === "string" ? model.disabledReason.trim().slice(0, 160) : "";
  if (!available && !disabledReason) disabledReason = "Provider 标记为不可用";
  if (!imageCapable && !disabledReason) disabledReason = "Provider 未声明图像生成能力";
  if (imageCapable && !supportsGenerations && !disabledReason) disabledReason = "Provider 不支持图像生成";
  if (isFuzzyImage25Alias(id)) {
    available = false;
    disabledReason = "不可调用的模糊模型别名";
  }
  const minor = gptImage2Minor(id);
  const supportsTransparency = available
    && minor !== null
    && minor >= 5
    && model.supportsTransparency !== false;
  return {
    id,
    description: known || "Provider 返回的图像模型",
    imageCapable,
    supportsGenerations,
    supportsEdits,
    available,
    ...(disabledReason ? { disabledReason } : {}),
    supportsTransparency,
  };
}

export function normalizeImageModelCatalog(
  models: readonly ImageModelDescriptorLike[],
  baseURL: string,
  fetchedAt = Date.now(),
): StoredImageModelCatalog {
  const seen = new Set<string>();
  const entries: ImageModelCatalogEntry[] = [];
  for (const model of models) {
    const entry = normalizeEntry(model);
    const seenID = entry?.id.toLowerCase() || "";
    if (!entry || seen.has(seenID)) continue;
    seen.add(seenID);
    entries.push(entry);
  }
  entries.sort((a, b) => {
    const aHint = IMAGE_NAME_HINT.test(a.id) ? 0 : 1;
    const bHint = IMAGE_NAME_HINT.test(b.id) ? 0 : 1;
    return aHint - bHint;
  });
  return {
    version: IMAGE_MODEL_CATALOG_VERSION,
    baseURL: cleanBaseURL(baseURL),
    fetchedAt: Number.isFinite(fetchedAt) && fetchedAt > 0 ? Math.floor(fetchedAt) : Date.now(),
    models: entries,
  };
}

export function persistImageModelCatalog(catalog: StoredImageModelCatalog): void {
  try {
    localStorage.setItem(IMAGE_MODEL_CATALOG_LS_KEY, JSON.stringify(catalog));
  } catch {
    // Storage is best effort; the current in-memory result remains usable.
  }
}

export function loadImageModelCatalog(baseURL?: string): StoredImageModelCatalog | null {
  try {
    const raw = localStorage.getItem(IMAGE_MODEL_CATALOG_LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredImageModelCatalog;
    if (parsed?.version !== IMAGE_MODEL_CATALOG_VERSION || !Array.isArray(parsed.models)) return null;
    if (baseURL !== undefined && cleanBaseURL(parsed.baseURL) !== cleanBaseURL(baseURL)) return null;
    const catalog = normalizeImageModelCatalog(parsed.models, parsed.baseURL, parsed.fetchedAt);
    return catalog.models.length > 0 ? catalog : null;
  } catch {
    return null;
  }
}

export function clearImageModelCatalog(): void {
  try { localStorage.removeItem(IMAGE_MODEL_CATALOG_LS_KEY); } catch {}
}

export function imageModelCatalogEntry(
  catalog: StoredImageModelCatalog | null | undefined,
  modelID: string,
): ImageModelCatalogEntry | null {
  const target = cleanModelID(modelID);
  return catalog?.models.find((model) => model.id.toLowerCase() === target.toLowerCase()) ?? null;
}

export function imageModelSupportsTransparency(
  catalog: StoredImageModelCatalog | null | undefined,
  modelID: string,
): boolean {
  return imageModelCatalogEntry(catalog, modelID)?.supportsTransparency === true;
}

export function shouldFallbackToStandardBackground(
  backgroundMode: "standard" | "transparent",
  transparentAvailable: boolean,
): boolean {
  return backgroundMode === "transparent" && !transparentAvailable;
}

export function imageModelIsValidated(
  profile: Pick<UpstreamProfile, "imageModelID" | "imageModelValidatedAt"> | null | undefined,
  catalog: StoredImageModelCatalog | null | undefined,
): boolean {
  if (!profile?.imageModelValidatedAt || !Number.isFinite(profile.imageModelValidatedAt)) return false;
  const entry = imageModelCatalogEntry(catalog, profile.imageModelID);
  return profile.imageModelValidatedAt === catalog?.fetchedAt
    && entry?.available === true
    && entry.supportsGenerations === true;
}

export async function fetchFHLImageModelCatalog(
  baseURL: string,
  apiKey: string,
  proxyMode = "system",
  proxyURL = "",
  signal?: AbortSignal,
): Promise<StoredImageModelCatalog> {
  const result = await listImageModelsFromUpstream(baseURL, apiKey, proxyMode, proxyURL, signal);
  const catalog = normalizeImageModelCatalog(result.models, baseURL);
  if (catalog.models.length === 0) throw new Error("当前 Images API 未返回可用的生图模型。");
  persistImageModelCatalog(catalog);
  return catalog;
}

export function knownImageModelDescription(modelID: string): string {
  return KNOWN_DESCRIPTIONS[modelID.trim().toLowerCase()] || "Provider 返回的图像模型";
}
