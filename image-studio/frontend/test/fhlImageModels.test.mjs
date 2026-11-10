import assert from "node:assert/strict";
import test from "node:test";

const models = await import("../src/lib/fhlImageModels.ts");

test("image model catalog keeps the GPT Image 2 family and disables the fuzzy alias", () => {
  const catalog = models.normalizeImageModelCatalog([
    { id: "gpt-image-2" },
    { id: "gpt-image-2.5-flare" },
    { id: "gpt-image-2.5-sunburst", supportsTransparency: true },
    { id: "gpt-image-2.5" },
    { id: "GPT-IMAGE-2.5" },
    { id: "gpt-image-1" },
    { id: "gpt-5.6-sol" },
    { id: "text-embedding-3-large" },
    { id: "vendor-art-model", type: "image_generation" },
    { id: "gpt-image-2.5-flare" },
    { id: "bad\u0000model" },
  ], "https://provider.invalid/v1", 123);

  assert.deepEqual(catalog.models.map((item) => item.id), [
    "gpt-image-2",
    "gpt-image-2.5-flare",
    "gpt-image-2.5-sunburst",
    "gpt-image-2.5",
    "gpt-image-1",
  ]);
  assert.equal(catalog.models[1].supportsTransparency, true);
  assert.equal(catalog.models[2].description, "高精度，适合精细编辑、复杂细节和原生透明 PNG。");
  assert.equal(catalog.models[3].available, false);
  assert.match(catalog.models[3].disabledReason, /模糊模型别名/);
  assert.equal(catalog.models[4].supportsTransparency, false);
  assert.equal(catalog.baseURL, "https://provider.invalid");
  assert.equal(catalog.fetchedAt, 123);
});

test("transparent capability is limited to verified catalog entries", () => {
  const catalog = models.normalizeImageModelCatalog([
    { id: "gpt-image-2", supportsTransparency: true },
    { id: "vendor-image", supportsTransparency: false },
  ], "https://provider.invalid");
  assert.equal(models.imageModelSupportsTransparency(catalog, "gpt-image-2"), false);
  assert.equal(models.imageModelSupportsTransparency(catalog, "vendor-image"), false);
  assert.equal(models.imageModelIsValidated({ imageModelID: "gpt-image-2", imageModelValidatedAt: catalog.fetchedAt }, catalog), true);
  assert.equal(models.imageModelIsValidated({ imageModelID: "gpt-image-2", imageModelValidatedAt: catalog.fetchedAt - 1 }, catalog), false);
  assert.equal(models.imageModelIsValidated({ imageModelID: "gpt-image-2", imageModelValidatedAt: undefined }, catalog), false);
});

test("transparent mode falls back when the validated catalog is unavailable", () => {
  assert.equal(models.shouldFallbackToStandardBackground("transparent", false), true);
  assert.equal(models.shouldFallbackToStandardBackground("transparent", true), false);
  assert.equal(models.shouldFallbackToStandardBackground("standard", false), false);
});

test("catalog load rejects a different base URL without exposing credentials", () => {
  const original = globalThis.localStorage;
  const data = new Map();
  globalThis.localStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
  try {
    const catalog = models.normalizeImageModelCatalog([{ id: "gpt-image-2.5-flare" }], "https://provider.invalid", 10);
    models.persistImageModelCatalog(catalog);
    assert.ok(models.loadImageModelCatalog("https://provider.invalid/v1"));
    assert.equal(models.loadImageModelCatalog("https://other.invalid"), null);
    assert.doesNotMatch(data.get(models.IMAGE_MODEL_CATALOG_LS_KEY), /sk-|Bearer|token/i);
  } finally {
    globalThis.localStorage = original;
  }
});
