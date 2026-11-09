import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdvancedImageBackgroundField } from "../src/components/panel/AdvancedParameterBlocks";
import { Seg, SegItem } from "../src/components/panel/panelChrome";

vi.mock("../src/platform/context", () => ({
  usePlatform: () => ({ usesFluentUI: true }),
}));

describe("AdvancedImageBackgroundField", () => {
  afterEach(() => cleanup());

  it("keeps transparent output visible but disabled when the model is unavailable", () => {
    const onChange = vi.fn();
    render(
      <AdvancedImageBackgroundField
        imageBackgroundMode="standard"
        transparentAvailable={false}
        transparentUnavailableReason="当前模型不支持透明 PNG。"
        onChange={onChange}
        Seg={Seg}
        SegItem={SegItem}
      />,
    );

    const transparent = screen.getByRole("button", { name: "透明 PNG" });
    expect(transparent).toBeDisabled();
    expect(transparent).toHaveAttribute("title", "当前模型不支持透明 PNG。");
    expect(screen.getByText("当前模型不支持透明 PNG。"))
      .toBeInTheDocument();

    fireEvent.click(transparent);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("allows the verified transparent models to switch modes", () => {
    const onChange = vi.fn();
    render(
      <AdvancedImageBackgroundField
        imageBackgroundMode="standard"
        transparentAvailable
        onChange={onChange}
        Seg={Seg}
        SegItem={SegItem}
      />,
    );

    const transparent = screen.getByRole("button", { name: "透明 PNG" });
    expect(transparent).toBeEnabled();
    fireEvent.click(transparent);
    expect(onChange).toHaveBeenCalledWith("transparent");
  });
});
