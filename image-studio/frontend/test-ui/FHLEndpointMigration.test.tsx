import { expect, it, vi } from "vitest";
import { PROFILES_LS_KEY, ACTIVE_PROFILE_LS_KEY, makeFHLImagesProfile } from "../src/lib/profiles";
import { loadStoredProfiles } from "../src/state/studioStore.shared";
import { FHL_REGISTER_URL } from "../src/lib/fhlAPI";

it("moves only managed profile bases before parsing slots, and writes once", () => {
  const old = "https://www.fhl.mom";
  const current = "https://www.007.team";
  const builtin = { ...makeFHLImagesProfile(), baseURL: old, imageModelID: "gpt-image-2.6-preview" };
  const slot = { ...builtin, id: "slot-uuid", name: "我的十号槽", fhlImagesPoolSlot: 10,
    baseURL: "  HTTPS://WWW.FHL.MOM/v1/ ", fhlImagesPoolKeyHint: "1234", unknownFutureField: 7 };
  const pair = { ...builtin, id: "pair-uuid", name: "FHL-2 Responses", apiMode: "responses" };
  const arbitraryOfficialProfile = { ...builtin, id: "custom-id", name: "我的官方配置", baseURL: old };
  const untouched = [
    { ...builtin, id: "custom-relay", name: "我的中转", baseURL: "https://images.example.test" },
    ...[`${old}/custom`, `${old}:8443`, `${old}.example`, `${old}?tenant=abc`, "https://custom.example"]
      .map((baseURL) => ({ ...builtin, baseURL })),
    { ...builtin, apiMode: "apimart" }, { ...builtin, apiMode: "runninghub" },
  ];
  localStorage.setItem(PROFILES_LS_KEY, JSON.stringify([builtin, slot, pair, arbitraryOfficialProfile, ...untouched]));
  localStorage.setItem(ACTIVE_PROFILE_LS_KEY, slot.id);
  const spy = vi.spyOn(Storage.prototype, "setItem");
  try {
    const parsed = loadStoredProfiles();
    expect(parsed[1]).toMatchObject({ id: slot.id, baseURL: current, fhlImagesPoolSlot: 10,
      fhlImagesPoolKeyHint: "1234", imageModelID: builtin.imageModelID });
    expect(JSON.parse(localStorage.getItem(PROFILES_LS_KEY)!)).toEqual([
      ...[builtin, slot, pair, arbitraryOfficialProfile].map(row => ({ ...row, baseURL: current })), ...untouched,
    ]);
    expect(loadStoredProfiles()).toEqual(parsed);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(ACTIVE_PROFILE_LS_KEY)).toBe(slot.id);
    expect(FHL_REGISTER_URL).toBe(`${old}/register?aff=LPUH6EEHGK3R`);
  } finally {
    spy.mockRestore();
    localStorage.removeItem(PROFILES_LS_KEY);
    localStorage.removeItem(ACTIVE_PROFILE_LS_KEY);
  }
});
