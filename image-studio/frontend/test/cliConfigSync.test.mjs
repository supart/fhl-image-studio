import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const realWindow = globalThis.window;
const realFetch = globalThis.fetch;

const sync = await import("../src/lib/cliConfigSync.ts");

function installWindow(hostname) {
  globalThis.window = { location: { hostname } };
}

test.afterEach(() => {
  globalThis.window = realWindow;
  globalThis.fetch = realFetch;
});

test("syncCLIConfig posts full FHL defaults to local endpoint", async () => {
  installWindow("127.0.0.1");
  let captured = null;
  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    return { ok: true };
  };

  assert.equal(await sync.syncCLIConfig({ apiKey: "test-key" }), true);
  assert.equal(captured.url, "/__image-studio-local-config/cli-env");
  assert.equal(captured.options.method, "POST");
  const body = JSON.parse(captured.options.body);
  assert.equal(body.storageNamespace, "default");
  delete body.storageNamespace;
  assert.deepEqual(body, {
    apiKey: "test-key",
    clearAPIKey: false,
    baseURL: "https://www.007.team",
    apiMode: "images",
    requestPolicy: "openai",
    imagesNewAPICompat: true,
    textModelID: "gpt-5.5",
    imageModelID: "gpt-image-2",
    outputFormat: "png",
    quality: "medium",
    size: "1024x1024",
    partialImages: 1,
    backgroundMode: "standard",
    validatedAt: "",
    catalogBaseURL: "",
  });
});

test("syncCLIConfig forwards APIMart profile fields", async () => {
  installWindow("localhost");
  let captured = null;
  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    return { ok: true };
  };

  await sync.syncCLIConfig({
    apiKey: "sk-apimart",
    baseURL: "https://api.apib.ai",
    apiMode: "apimart",
    requestPolicy: "openai",
    imagesNewAPICompat: false,
    textModelID: "gpt-4o-mini",
    imageModelID: "gpt-image-2",
    outputFormat: "webp",
    quality: "high",
    size: "9:16@2k",
    partialImages: 0,
    backgroundMode: "standard",
    validatedAt: "",
    catalogBaseURL: "",
  });

  const body = JSON.parse(captured.options.body);
  delete body.storageNamespace;
  assert.deepEqual(body, {
    apiKey: "sk-apimart",
    clearAPIKey: false,
    baseURL: "https://api.apib.ai",
    apiMode: "apimart",
    requestPolicy: "openai",
    imagesNewAPICompat: false,
    textModelID: "gpt-4o-mini",
    imageModelID: "gpt-image-2",
    outputFormat: "webp",
    quality: "high",
    size: "9:16@2k",
    partialImages: 0,
    backgroundMode: "standard",
    validatedAt: "",
    catalogBaseURL: "",
  });
});

test("syncCLIConfig forwards validated transparent image-model metadata", async () => {
  installWindow("localhost");
  let captured = null;
  globalThis.fetch = async (_url, options) => {
    captured = JSON.parse(options.body);
    return { ok: true };
  };

  await sync.syncCLIConfig({
    imageModelID: "gpt-image-2.5-flare",
    backgroundMode: "transparent",
    validatedAt: "1730860000000",
    catalogBaseURL: "https://www.007.team",
  });

  assert.equal(captured.imageModelID, "gpt-image-2.5-flare");
  assert.equal(captured.backgroundMode, "transparent");
  assert.equal(captured.validatedAt, "1730860000000");
  assert.equal(captured.catalogBaseURL, "https://www.007.team");
});

test("Vite CLI env writer preserves validation metadata and background mode", async () => {
  const source = await readFile(new URL("../vite.config.ts", import.meta.url), "utf8");
  assert.match(source, /backgroundMode: oneOf\(body\?\.backgroundMode, \["standard", "transparent"\], "standard"\)/);
  assert.match(source, /validatedAt: cleanEnvValue\(body\?\.validatedAt, ""\)/);
  assert.match(source, /catalogBaseURL: cleanEnvValue\(body\?\.catalogBaseURL, ""\)/);
  assert.match(source, /IMAGE_STUDIO_BACKGROUND_MODE=\$\{input\.backgroundMode\}/);
  assert.match(source, /IMAGE_STUDIO_IMAGE_MODEL_VALIDATED_AT=\$\{input\.validatedAt\}/);
  assert.match(source, /IMAGE_STUDIO_IMAGE_MODEL_CATALOG_BASE_URL=\$\{input\.catalogBaseURL\}/);
});

test("syncCLIConfig only runs on local preview hosts", async () => {
  installWindow("example.com");
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    return { ok: true };
  };

  assert.equal(await sync.syncCLIConfig(), false);
  assert.equal(called, false);
});

test("syncCLIConfig uses the native Wails bridge outside localhost", async () => {
  let captured = null;
  let fetchCalls = 0;
  globalThis.window = {
    location: { hostname: "wails.localhost" },
    go: {
      backend: {
        DesktopAPI: {
          SyncCLIConfig: async (payload) => { captured = payload; },
        },
      },
    },
  };
  globalThis.fetch = async () => {
    fetchCalls += 1;
    return { ok: true };
  };

  assert.equal(await sync.syncCLIConfig({ apiKey: "native-test-key", size: "1:1@2k" }), true);
  assert.equal(captured.apiKey, "native-test-key");
  assert.equal(captured.size, "1:1@2k");
  assert.equal(fetchCalls, 0);
});

test("syncCLIConfig forwards RunningHub bridge profile without API key", async () => {
  installWindow("127.0.0.1");
  let captured = null;
  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    return { ok: true };
  };

  assert.equal(await sync.syncCLIConfig({
    apiMode: "runninghub",
    baseURL: "http://127.0.0.1:8117",
    apiKey: "should-not-be-written",
    imageModelID: "banana2",
    size: "16:9@1k",
  }), true);
  assert.equal(captured.url, "/__image-studio-local-config/cli-env");
  const body = JSON.parse(captured.options.body);
  delete body.storageNamespace;
  assert.deepEqual(body, {
    apiKey: "",
    clearAPIKey: false,
    baseURL: "http://127.0.0.1:8117",
    apiMode: "runninghub",
    requestPolicy: "openai",
    imagesNewAPICompat: false,
    textModelID: "gpt-5.5",
    imageModelID: "banana2",
    outputFormat: "png",
    quality: "medium",
    size: "16:9@1k",
    partialImages: 1,
    backgroundMode: "standard",
    validatedAt: "",
    catalogBaseURL: "",
  });
});
