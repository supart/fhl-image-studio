import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { migrateLegacyFHLProfile } from "../src/lib/providerPolicy.ts";

test("saved exact legacy FHL profiles migrate once and preserve profile settings", async () => {
  const legacyProfile = {
    id: "fhl-images-1",
    name: "FHL-1 Images",
    apiMode: "images",
    requestPolicy: "openai",
    baseURL: "https://www.fhl.mom/v1/",
    textModelID: "",
    imageModelID: "gpt-image-2.5-flare",
    imageModelValidatedAt: 123,
    concurrencyLimit: 5,
    continuousPoolEnabled: true,
    imagesNewAPICompat: true,
    fhlImagesPoolSlot: 1,
    fhlImagesPoolKeyHint: "sk-abc...1234",
    createdAt: 456,
    lastUsedAt: 789,
  };
  const migrated = migrateLegacyFHLProfile(legacyProfile);
  const customProfile = {
    ...legacyProfile,
    id: "custom",
    name: "Custom provider",
    baseURL: "https://custom.example/v1",
    fhlImagesPoolSlot: undefined,
    fhlImagesPoolKeyHint: undefined,
  };
  assert.equal(migrated.baseURL, "https://www.007.team");
  assert.equal(migrated.imageModelID, legacyProfile.imageModelID);
  assert.equal(migrated.imageModelValidatedAt, legacyProfile.imageModelValidatedAt);
  assert.equal(migrated.fhlImagesPoolSlot, legacyProfile.fhlImagesPoolSlot);
  assert.equal(migrated.fhlImagesPoolKeyHint, legacyProfile.fhlImagesPoolKeyHint);
  assert.equal(migrated.lastUsedAt, legacyProfile.lastUsedAt);
  assert.equal(migrateLegacyFHLProfile(migrated), migrated);
  assert.equal(migrateLegacyFHLProfile(customProfile), customProfile);

  const apimartProfile = { ...legacyProfile, apiMode: "apimart" };
  assert.equal(migrateLegacyFHLProfile(apimartProfile), apimartProfile);

  const sharedSource = await readFile(new URL("../src/state/studioStore.shared.ts", import.meta.url), "utf8");
  assert.match(sharedSource, /const migrated = migrateLegacyFHLProfile\(profile\)/);
  assert.match(sharedSource, /if \(migratedLegacyFHLURL\) persistProfiles\(profiles\)/);
});
