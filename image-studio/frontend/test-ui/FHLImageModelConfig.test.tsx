import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const FHL_BASE_URL = "https://www.007.team";

const mocks = vi.hoisted(() => ({
  getStoredAPIKey: vi.fn(),
  listImageModelsFromUpstream: vi.fn(),
  updateProfile: vi.fn(async () => true),
  setField: vi.fn(),
  pushToast: vi.fn(),
  state: {
    profiles: [] as Array<Record<string, any>>,
    activeProfileId: "",
    proxyMode: "system",
    proxyURL: "",
    imageBackgroundMode: "standard",
  },
}));

vi.mock("../src/platform/context", () => ({
  usePlatform: () => ({ usesFluentUI: true }),
}));

vi.mock("../src/platform/runtime/host", () => ({
  GetStoredAPIKey: mocks.getStoredAPIKey,
  listImageModelsFromUpstream: mocks.listImageModelsFromUpstream,
}));

vi.mock("../src/state/studioStore", () => ({
  useStudioStore: (selector: (state: Record<string, unknown>) => unknown) => selector({
    ...mocks.state,
    updateProfile: mocks.updateProfile,
    setField: mocks.setField,
    pushToast: mocks.pushToast,
  }),
}));

import { FHLImageModelConfig } from "../src/components/panel/FHLImageModelConfig";
import { normalizeImageModelCatalog, persistImageModelCatalog } from "../src/lib/fhlImageModels";

function imageProfile(slot: number, patch: Record<string, unknown> = {}) {
  return {
    id: `slot-${slot}`,
    name: `FHL-${slot} Images`,
    apiMode: "images",
    requestPolicy: "openai",
    baseURL: FHL_BASE_URL,
    textModelID: "",
    imageModelID: "gpt-image-2",
    concurrencyLimit: 5,
    continuousPoolEnabled: true,
    fhlImagesPoolSlot: slot,
    createdAt: slot,
    ...patch,
  };
}

describe("FHLImageModelConfig", () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    mocks.getStoredAPIKey.mockReset();
    mocks.listImageModelsFromUpstream.mockReset();
    mocks.updateProfile.mockReset();
    mocks.updateProfile.mockResolvedValue(true);
    mocks.setField.mockReset();
    mocks.pushToast.mockReset();
    Object.assign(mocks.state, {
      profiles: [],
      activeProfileId: "",
      proxyMode: "system",
      proxyURL: "",
      imageBackgroundMode: "standard",
    });
  });

  it("does not fall back to another slot when the active profile is not FHL Images", () => {
    mocks.state.profiles = [
      imageProfile(1),
      {
        ...imageProfile(2),
        id: "text-profile",
        name: "FHL Text",
        apiMode: "responses",
      },
    ];
    mocks.state.activeProfileId = "text-profile";

    render(<FHLImageModelConfig active />);

    expect(screen.getByTestId("fhl-image-fetch-models")).toBeDisabled();
    expect(screen.getByText(/请先激活一个 FHL Images 槽位/)).toBeInTheDocument();
    expect(mocks.getStoredAPIKey).not.toHaveBeenCalled();
    expect(mocks.listImageModelsFromUpstream).not.toHaveBeenCalled();
  });

  it("uses only the active Images credential and updates every official pool slot", async () => {
    const first = imageProfile(1);
    const second = imageProfile(2);
    mocks.state.profiles = [
      first,
      second,
      { ...imageProfile(3), id: "other-provider", baseURL: "https://other.invalid" },
    ];
    mocks.state.activeProfileId = first.id;
    mocks.state.proxyMode = "custom";
    mocks.state.proxyURL = "http://127.0.0.1:7890";
    mocks.getStoredAPIKey.mockResolvedValue("fixture-active-images-key");
    mocks.listImageModelsFromUpstream.mockResolvedValue({
      modelCount: 3,
      models: [
        { id: "gpt-image-2.5-flare", supportsTransparency: true },
        { id: "gpt-image-2.5-sunburst", supportsTransparency: true },
        { id: "gpt-image-2.5" },
      ],
    });

    render(<FHLImageModelConfig active />);
    fireEvent.click(screen.getByTestId("fhl-image-fetch-models"));

    await waitFor(() => expect(mocks.listImageModelsFromUpstream).toHaveBeenCalledWith(
      FHL_BASE_URL,
      "fixture-active-images-key",
      "custom",
      "http://127.0.0.1:7890",
      undefined,
    ));
    const select = screen.getByTestId("fhl-image-model-select") as HTMLSelectElement;
    expect(select.value).toBe("");
    const fuzzyAlias = screen.getByRole("option", { name: /gpt-image-2\.5.*不可用/ });
    expect(fuzzyAlias).toBeDisabled();

    fireEvent.change(select, { target: { value: "gpt-image-2.5-flare" } });

    await waitFor(() => expect(mocks.updateProfile).toHaveBeenCalledTimes(2));
    const calls = mocks.updateProfile.mock.calls;
    expect(calls.map(([profileId]) => profileId)).toEqual([first.id, second.id]);
    const timestamps = calls.map(([, patch]) => patch.imageModelValidatedAt);
    expect(timestamps[0]).toBeGreaterThan(0);
    expect(timestamps[1]).toBe(timestamps[0]);
    for (const [, patch] of calls) expect(patch.imageModelID).toBe("gpt-image-2.5-flare");
  });

  it("keeps provider-disabled 2.x models visible but prevents selecting them", async () => {
    const active = imageProfile(1);
    mocks.state.profiles = [active];
    mocks.state.activeProfileId = active.id;
    mocks.getStoredAPIKey.mockResolvedValue("fixture-active-images-key-abcdefgh");
    mocks.listImageModelsFromUpstream.mockResolvedValue({
      modelCount: 3,
      models: [
        { id: "gpt-image-2.6-sunburst" },
        { id: "gpt-image-2.7-preview", supportsGenerations: false },
        { id: "gpt-image-2.5" },
      ],
    });

    render(<FHLImageModelConfig active />);
    fireEvent.click(screen.getByTestId("fhl-image-fetch-models"));
    await screen.findByRole("option", { name: /gpt-image-2\.6-sunburst/ });

    const disabled = screen.getByRole("option", { name: /gpt-image-2\.7-preview.*不可用/ });
    expect(disabled).toBeDisabled();
    expect(screen.getByRole("option", { name: /gpt-image-2\.5.*不可用/ })).toBeDisabled();

    fireEvent.change(screen.getByTestId("fhl-image-model-select"), {
      target: { value: "gpt-image-2.6-sunburst" },
    });
    await waitFor(() => expect(mocks.updateProfile).toHaveBeenCalledWith(
      active.id,
      expect.objectContaining({ imageModelID: "gpt-image-2.6-sunburst" }),
    ));
  });

  it("rejects an unsafe stored Images key before invoking the model endpoint", async () => {
    const active = imageProfile(1);
    mocks.state.profiles = [active];
    mocks.state.activeProfileId = active.id;
    mocks.getStoredAPIKey.mockResolvedValue("fixture-safe-key\nInjected: header");

    render(<FHLImageModelConfig active />);
    fireEvent.click(screen.getByTestId("fhl-image-fetch-models"));

    expect(await screen.findByTestId("fhl-image-model-error")).toHaveTextContent(/API Key/);
    expect(mocks.listImageModelsFromUpstream).not.toHaveBeenCalled();
  });

  it("switches a transparent workspace to standard after selecting an unsupported model", async () => {
    const active = imageProfile(1, { imageModelID: "gpt-image-2.5-flare" });
    mocks.state.profiles = [active];
    mocks.state.activeProfileId = active.id;
    mocks.state.imageBackgroundMode = "transparent";
    mocks.getStoredAPIKey.mockResolvedValue("fixture-active-images-key");
    mocks.listImageModelsFromUpstream.mockResolvedValue({
      modelCount: 1,
      models: [{ id: "gpt-image-2" }],
    });

    render(<FHLImageModelConfig active />);
    fireEvent.click(screen.getByTestId("fhl-image-fetch-models"));
    await screen.findByRole("option", { name: /gpt-image-2/ });
    fireEvent.change(screen.getByTestId("fhl-image-model-select"), { target: { value: "gpt-image-2" } });

    await waitFor(() => expect(mocks.setField).toHaveBeenCalledWith("imageBackgroundMode", "standard"));
    expect(await screen.findByTestId("fhl-image-model-success")).toHaveTextContent("已切回普通图像");
    expect(mocks.pushToast).toHaveBeenLastCalledWith(expect.stringContaining("已切回普通图像"), "warn", 5600);
  });

  it("rolls back an undefined validation timestamp when a later slot update fails", async () => {
    const first = imageProfile(1);
    const second = imageProfile(2);
    mocks.state.profiles = [first, second];
    mocks.state.activeProfileId = first.id;
    mocks.getStoredAPIKey.mockResolvedValue("fixture-active-images-key");
    mocks.listImageModelsFromUpstream.mockResolvedValue({
      modelCount: 1,
      models: [{ id: "gpt-image-2" }],
    });
    mocks.updateProfile
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);

    render(<FHLImageModelConfig active />);
    fireEvent.click(screen.getByTestId("fhl-image-fetch-models"));
    await screen.findByRole("option", { name: /gpt-image-2/ });
    fireEvent.change(screen.getByTestId("fhl-image-model-select"), { target: { value: "gpt-image-2" } });

    await waitFor(() => expect(mocks.updateProfile).toHaveBeenCalledTimes(3));
    const rollbackPatch = mocks.updateProfile.mock.calls[2][1];
    expect(Object.hasOwn(rollbackPatch, "imageModelValidatedAt")).toBe(true);
    expect(rollbackPatch.imageModelValidatedAt).toBeUndefined();
    expect(screen.getByTestId("fhl-image-model-select")).toHaveValue("");
    expect(screen.getByTestId("fhl-image-model-error")).toHaveTextContent("已回滚已更新的槽位");
  });

  it("requires the validation timestamp to match the current cached catalog", () => {
    const catalog = normalizeImageModelCatalog([{ id: "gpt-image-2.5-sunburst" }], FHL_BASE_URL, 1234);
    persistImageModelCatalog(catalog);
    const active = imageProfile(1, {
      imageModelID: "gpt-image-2.5-sunburst",
      imageModelValidatedAt: 1233,
    });
    mocks.state.profiles = [active];
    mocks.state.activeProfileId = active.id;

    const { rerender } = render(<FHLImageModelConfig active />);
    expect(screen.getByTestId("fhl-image-model-select")).toHaveValue("");
    expect(screen.getByText("待拉取并选择")).toBeInTheDocument();

    active.imageModelValidatedAt = catalog.fetchedAt;
    mocks.state.profiles = [{ ...active }];
    rerender(<FHLImageModelConfig active={false} />);
    rerender(<FHLImageModelConfig active />);

    expect(screen.getByTestId("fhl-image-model-select")).toHaveValue("gpt-image-2.5-sunburst");
    expect(screen.getByText("已验证")).toBeInTheDocument();
  });
});
