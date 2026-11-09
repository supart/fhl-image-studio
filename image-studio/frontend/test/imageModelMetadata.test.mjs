import assert from "node:assert/strict";
import test from "node:test";

const host = await import("../src/platform/runtime/hostCredentials.ts");
const redaction = await import("../src/lib/credentialRedaction.ts");

test("browser model metadata accepts output generation but not input-only image capability", () => {
  const output = host.normalizeImageModelDescriptor({
    id: "vendor-render-pro",
    output_modalities: ["image"],
    input_modalities: ["text", "image"],
    secret_provider_payload: { ignored: true },
  });
  assert.deepEqual(output, {
    id: "vendor-render-pro",
    imageCapable: true,
  });

  const inputOnly = host.normalizeImageModelDescriptor({
    id: "vendor-image-input-only",
    input_modalities: ["image"],
  });
  assert.deepEqual(inputOnly, { id: "vendor-image-input-only", imageCapable: false });

  const text = host.normalizeImageModelDescriptor({ id: "vendor-image-helper", type: "text" });
  assert.deepEqual(text, { id: "vendor-image-helper", imageCapable: false });
});

test("browser model metadata recognizes nested generation capability and keeps safe flags only", () => {
  const model = host.normalizeImageModelDescriptor({
    id: "vendor-art-pro",
    description: " Provider model ",
    capabilities: { image_generation: true, private_routing: "do-not-copy" },
    supports_edits: false,
    supports_transparency: true,
    api_key: "sk-never-persist-this",
  });
  assert.deepEqual(model, {
    id: "vendor-art-pro",
    imageCapable: true,
    supportsEdits: false,
    supportsTransparency: true,
  });
  assert.doesNotMatch(JSON.stringify(model), /private_routing|api_key|sk-never/);
});

test("credential redaction removes exact, sk/msk, and bearer values", () => {
  const raw = "provider echoed custom-secret, sk-provider-secret, msk-another-secret and Bearer opaque-token";
  const safe = redaction.redactCredentialText(raw, ["custom-secret"]);
  assert.equal(safe.includes("custom-secret"), false);
  assert.equal(safe.includes("sk-provider-secret"), false);
  assert.equal(safe.includes("msk-another-secret"), false);
  assert.equal(safe.includes("opaque-token"), false);
  assert.match(safe, /\[redacted\]/);
});
