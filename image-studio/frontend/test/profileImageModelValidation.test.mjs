import assert from "node:assert/strict";
import test from "node:test";

const validation = await import("../src/lib/profileImageModelValidation.ts");

test("an explicit undefined timestamp clears validation even when the model is unchanged", () => {
  assert.equal(validation.resolveImageModelValidatedAt(
    { imageModelValidatedAt: undefined },
    1234,
    false,
  ), undefined);
});

test("model, provider, or credential changes clear an unpatched validation timestamp", () => {
  assert.equal(validation.resolveImageModelValidatedAt({}, 1234, true), undefined);
  assert.equal(validation.resolveImageModelValidatedAt({}, 1234, false), 1234);
  assert.equal(validation.resolveImageModelValidatedAt({ imageModelValidatedAt: 5678.9 }, 1234, true), 5678);
});
