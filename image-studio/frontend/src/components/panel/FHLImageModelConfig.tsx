import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle, RefreshCw } from "lucide-react";
import { validateAPIKeyForHeader } from "../../lib/apiKey";
import { redactCredentialText } from "../../lib/credentialRedaction";
import {
  fetchFHLImageModelCatalog,
  imageModelCatalogEntry,
  imageModelIsValidated,
  loadImageModelCatalog,
  type ImageModelCatalogEntry,
  type StoredImageModelCatalog,
} from "../../lib/fhlImageModels";
import {
  FHL_BASE_URL,
  isOfficialFHLImagesProfile,
  keyringUserFor,
  mapFHLImagesProfilesToPoolSlots,
} from "../../lib/profiles";
import { usePlatform } from "../../platform/context";
import { GetStoredAPIKey } from "../../platform/runtime/host";
import { useStudioStore } from "../../state/studioStore";
import type { UpstreamProfile } from "../../types/domain";

function sourceProfileFor(
  profiles: readonly UpstreamProfile[],
  activeProfileId: string,
): UpstreamProfile | null {
  return profiles.find((profile) => (
    profile.id === activeProfileId && isOfficialFHLImagesProfile(profile)
  )) ?? null;
}
function modelLabel(entry: ImageModelCatalogEntry): string {
  return entry.available
    ? `${entry.id}  ·  ${entry.description}`
    : `${entry.id}  ·  不可用：${entry.disabledReason || "当前 provider 或 API 路由不支持"}`;
}

export function FHLImageModelConfig({ active }: { active: boolean }) {
  const { usesFluentUI } = usePlatform();
  const {
    profiles,
    activeProfileId,
    proxyMode,
    proxyURL,
    imageBackgroundMode,
    updateProfile,
    setField,
    pushToast,
  } = {
    profiles: useStudioStore((state) => state.profiles),
    activeProfileId: useStudioStore((state) => state.activeProfileId),
    proxyMode: useStudioStore((state) => state.proxyMode),
    proxyURL: useStudioStore((state) => state.proxyURL),
    imageBackgroundMode: useStudioStore((state) => state.imageBackgroundMode),
    updateProfile: useStudioStore((state) => state.updateProfile),
    setField: useStudioStore((state) => state.setField),
    pushToast: useStudioStore((state) => state.pushToast),
  };
  const [catalog, setCatalog] = useState<StoredImageModelCatalog | null>(null);
  const [selectedModelID, setSelectedModelID] = useState("");
  const [isFetching, setIsFetching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const sourceProfile = useMemo(
    () => sourceProfileFor(profiles, activeProfileId),
    [profiles, activeProfileId],
  );
  const currentModelID = sourceProfile?.imageModelID?.trim() || "";
  const selectedEntry = imageModelCatalogEntry(catalog, selectedModelID);

  useEffect(() => {
    if (!active) return;
    const cached = sourceProfile
      ? loadImageModelCatalog(sourceProfile.baseURL || FHL_BASE_URL)
      : null;
    setCatalog(cached);
    setSelectedModelID(imageModelIsValidated(sourceProfile, cached) ? currentModelID : "");
    setErrorMessage(null);
    setSuccessMessage(null);
  // Rehydrate only when the settings surface is opened or the active source changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, sourceProfile?.id, sourceProfile?.baseURL]);

  async function handleFetchModels() {
    if (isFetching || isSaving) return;
    if (!sourceProfile) {
      setErrorMessage("请先配置一个 FHL Images API 槽位。");
      return;
    }
    setIsFetching(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    let storedAPIKey = "";
    try {
      storedAPIKey = await GetStoredAPIKey(keyringUserFor(sourceProfile.id));
      if (!storedAPIKey.trim()) throw new Error("当前 FHL Images 槽位没有已保存的 API Key。");
      const apiKey = validateAPIKeyForHeader(storedAPIKey);
      const nextCatalog = await fetchFHLImageModelCatalog(
        sourceProfile.baseURL || FHL_BASE_URL,
        apiKey,
        proxyMode,
        proxyURL,
      );
      setCatalog(nextCatalog);
      // Keep a still-listed validated model; a disappeared model remains in
      // the profile as migration evidence but is removed from the choices.
      setSelectedModelID(
        imageModelIsValidated(sourceProfile, nextCatalog) ? currentModelID : "",
      );
      const availableCount = nextCatalog.models.filter((entry) => entry.available).length;
      const message = `已获取 ${nextCatalog.models.length} 个生图模型，其中 ${availableCount} 个当前可用；请选择精确模型 ID。`;
      setSuccessMessage(message);
      pushToast(message, "success", 4200);
    } catch (error: any) {
      setErrorMessage(redactCredentialText(error?.message ?? "拉取生图模型失败。", [storedAPIKey]));
    } finally {
      storedAPIKey = "";
      setIsFetching(false);
    }
  }

  async function handleModelChange(modelID: string) {
    if (!catalog || isSaving || !modelID) return;
    const entry = imageModelCatalogEntry(catalog, modelID);
    if (!entry || !entry.available) return;
    const targets = mapFHLImagesProfilesToPoolSlots(profiles)
      .filter((profile): profile is UpstreamProfile => !!profile);
    if (targets.length === 0) {
      setErrorMessage("没有可更新的 FHL profile。");
      return;
    }
    setSelectedModelID(modelID);
    setIsSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    const previous = targets.map((profile) => ({
      profile,
      imageModelID: profile.imageModelID,
      imageModelValidatedAt: profile.imageModelValidatedAt,
    }));
    const updated: UpstreamProfile[] = [];
    try {
      for (const profile of targets) {
        const ok = await updateProfile(profile.id, {
          imageModelID: entry.id,
          imageModelValidatedAt: catalog.fetchedAt,
        });
        if (!ok) {
          throw new Error(`更新 ${profile.name || profile.id} 失败。`);
        }
        updated.push(profile);
      }
      const switchedToStandard = imageBackgroundMode === "transparent" && !entry.supportsTransparency;
      if (switchedToStandard) setField("imageBackgroundMode", "standard");
      const message = switchedToStandard
        ? `已选择 ${entry.id}，FHL Images 槽位统一使用该模型。该模型不支持透明 PNG，当前工作区已切回普通图像。`
        : `已选择 ${entry.id}，FHL Images 槽位统一使用该模型。`;
      setSuccessMessage(message);
      pushToast(message, switchedToStandard ? "warn" : "success", switchedToStandard ? 5600 : 4200);
    } catch (error: any) {
      let rollbackFailed = false;
      for (const item of [...updated].reverse()) {
        try {
          const restored = await updateProfile(item.id, {
            imageModelID: item.imageModelID,
            imageModelValidatedAt: item.imageModelValidatedAt,
          });
          if (!restored) rollbackFailed = true;
        } catch {
          rollbackFailed = true;
        }
      }
      setSelectedModelID(imageModelIsValidated(previous[0]?.profile, catalog)
        ? previous[0]?.imageModelID || ""
        : "");
      const baseMessage = error?.message ?? "保存生图模型失败。";
      setErrorMessage(rollbackFailed
        ? `${baseMessage} 已更新槽位的回滚未完全成功，请重新拉取并选择。`
        : `${baseMessage} 已回滚已更新的槽位。`);
    } finally {
      setIsSaving(false);
    }
  }

  const currentValidated = imageModelIsValidated(sourceProfile, catalog);

  return (
    <section className="fhl-image-model-config flex min-w-0 flex-col gap-2.5" data-audit-id="fhl-image-model-config">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[12px] font-semibold text-zinc-900 dark:text-zinc-100">生图模型</div>
          <div className="text-[11px] leading-5 text-zinc-500 dark:text-zinc-400">
            {sourceProfile
              ? "使用当前 FHL Images Key 拉取；模型 ID 必须来自 provider 返回列表。"
              : "请先激活一个 FHL Images 槽位；不会回退使用其他槽位的凭据。"}
          </div>
        </div>
        {currentValidated ? (
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />已验证
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-amber-700 dark:text-amber-300">
            <AlertCircle className="h-3.5 w-3.5" />待拉取并选择
          </span>
        )}
      </div>
      <div className={`grid min-w-0 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto] border border-black/[0.08] bg-[var(--surface)]/75 px-3 py-2.5 dark:border-white/[0.08] ${usesFluentUI ? "rounded-[8px]" : "rounded-[12px]"}`}>
        <select
          value={selectedModelID}
          onChange={(event) => void handleModelChange(event.target.value)}
          disabled={!catalog || isFetching || isSaving}
          aria-label="FHL 生图模型"
          title="选择 provider 返回的精确生图模型 ID"
          data-testid="fhl-image-model-select"
          className={`focus-ring min-w-0 border border-black/[0.08] bg-white/80 px-2.5 py-2 text-[12px] text-zinc-900 dark:border-white/[0.08] dark:bg-zinc-900 dark:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-70 ${usesFluentUI ? "rounded-[7px]" : "rounded-[10px]"}`}
        >
          <option value="">{catalog ? "请选择生图模型" : "请先拉取生图模型"}</option>
          {catalog?.models.map((entry) => (
            <option
              key={entry.id}
              value={entry.id}
              disabled={!entry.available}
              title={entry.available ? entry.description : entry.disabledReason || "当前模型不可用"}
            >{modelLabel(entry)}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void handleFetchModels()}
          disabled={isFetching || isSaving || !sourceProfile}
          title={sourceProfile
            ? "使用当前 FHL Images Key 拉取生图模型"
            : "请先激活一个 FHL Images 槽位"}
          aria-label="拉取生图模型"
          data-testid="fhl-image-fetch-models"
          className={`focus-ring inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap border border-sky-400 bg-sky-50 px-3 text-[12px] font-medium text-sky-700 transition-colors hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-sky-400/60 dark:bg-sky-400/10 dark:text-sky-200 dark:hover:bg-sky-400/20 ${usesFluentUI ? "rounded-[8px]" : "rounded-[12px]"}`}
        >
          {isFetching ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          {isFetching ? "拉取中" : "拉取生图模型"}
        </button>
      </div>
      {selectedEntry ? (
        <div className="text-[11px] leading-5 text-zinc-500 dark:text-zinc-400" data-testid="fhl-image-model-description">
          {selectedEntry.description}
        </div>
      ) : null}
      {catalog ? (
        <div className="text-[11px] leading-5 text-emerald-700 dark:text-emerald-300" data-testid="fhl-image-model-list-success">
          已获取 {catalog.models.length} 个生图模型，其中 {catalog.models.filter((entry) => entry.available).length} 个可用；目录时间 {new Date(catalog.fetchedAt).toLocaleString()}。
        </div>
      ) : null}
      {errorMessage ? (
        <div className={`flex items-start gap-2 border border-red-300/70 bg-red-50 px-3 py-2 text-[12px] text-red-950 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-100 ${usesFluentUI ? "rounded-[8px]" : "rounded-[12px]"}`} data-testid="fhl-image-model-error">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="min-w-0 break-words">{errorMessage}</span>
        </div>
      ) : successMessage ? (
        <div className={`flex items-start gap-2 border border-emerald-300/70 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-950 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-100 ${usesFluentUI ? "rounded-[8px]" : "rounded-[12px]"}`} data-testid="fhl-image-model-success">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="min-w-0 break-words">{successMessage}</span>
        </div>
      ) : null}
    </section>
  );
}
