import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import {
  INVALID_TRANSPARENT_OUTPUT,
  validateTransparentPNGBase64,
} from "../src/platform/runtime/remote-kernel/transparentOutput.ts";

const realCreateImageBitmap = globalThis.createImageBitmap;
const realOffscreenCanvas = globalThis.OffscreenCanvas;
const realFetch = globalThis.fetch;

async function pngFixture(width, height, channels, pixels) {
  return sharp(Buffer.from(pixels), { raw: { width, height, channels } }).png().toBuffer();
}

function installPNGDecoder() {
  globalThis.createImageBitmap = async (blob) => {
    const decoded = await sharp(Buffer.from(await blob.arrayBuffer()))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    return {
      width: decoded.info.width,
      height: decoded.info.height,
      pixels: new Uint8ClampedArray(decoded.data),
      close() {},
    };
  };
  globalThis.OffscreenCanvas = class FakeOffscreenCanvas {
    constructor(width, height) {
      this.width = width;
      this.height = height;
      this.bitmap = null;
    }

    getContext(kind) {
      if (kind !== "2d") return null;
      return {
        clearRect() {},
        drawImage: (bitmap) => { this.bitmap = bitmap; },
        getImageData: (x, y, width, height) => {
          const data = new Uint8ClampedArray(width * height * 4);
          for (let row = 0; row < height; row += 1) {
            const sourceStart = ((y + row) * this.bitmap.width + x) * 4;
            const sourceEnd = sourceStart + width * 4;
            data.set(this.bitmap.pixels.subarray(sourceStart, sourceEnd), row * width * 4);
          }
          return { data };
        },
      };
    }
  };
}

async function withBrowserPNGDecoder(run) {
  try {
    installPNGDecoder();
    return await run();
  } finally {
    globalThis.createImageBitmap = realCreateImageBitmap;
    globalThis.OffscreenCanvas = realOffscreenCanvas;
    globalThis.fetch = realFetch;
  }
}

async function expectInvalid(buffer, reasonPattern) {
  await assert.rejects(
    () => validateTransparentPNGBase64(buffer.toString("base64"), "memory://transparent-response"),
    (error) => {
      assert.equal(error.errorCode, INVALID_TRANSPARENT_OUTPUT);
      assert.equal(error.rawPath, "memory://transparent-response");
      assert.match(error.message, /^invalid_transparent_output:/);
      assert.match(error.message, reasonPattern);
      return true;
    },
  );
}

test("transparent output validation accepts a PNG with visible and transparent pixels", async () => {
  await withBrowserPNGDecoder(async () => {
    const valid = await pngFixture(2, 1, 4, [255, 0, 0, 0, 0, 0, 255, 255]);
    await validateTransparentPNGBase64(valid.toString("base64"));
  });
});

test("transparent output validation rejects RGB and fully opaque PNGs", async () => {
  await withBrowserPNGDecoder(async () => {
    const rgb = await pngFixture(2, 1, 3, [255, 0, 0, 0, 0, 255]);
    const opaqueRGBA = await pngFixture(2, 1, 4, [255, 0, 0, 255, 0, 0, 255, 255]);
    await expectInvalid(rgb, /不包含真实透明像素/);
    await expectInvalid(opaqueRGBA, /不包含真实透明像素/);
  });
});

test("transparent output validation rejects a fully transparent PNG", async () => {
  await withBrowserPNGDecoder(async () => {
    const empty = await pngFixture(2, 1, 4, [255, 0, 0, 0, 0, 0, 255, 0]);
    await expectInvalid(empty, /所有像素均为全透明/);
  });
});

test("transparent output validation rejects a drawn checkerboard without alpha", async () => {
  await withBrowserPNGDecoder(async () => {
    const checkerboard = await pngFixture(2, 2, 3, [
      255, 255, 255, 180, 180, 180,
      180, 180, 180, 255, 255, 255,
    ]);
    await expectInvalid(checkerboard, /不包含真实透明像素/);
  });
});

test("transparent output validation rejects non-PNG bytes before browser decode", async () => {
  await withBrowserPNGDecoder(async () => {
    await expectInvalid(Buffer.from("not a png"), /不是 PNG 文件/);
  });
});

test("transparent output validation rejects a corrupt PNG after signature check", async () => {
  await withBrowserPNGDecoder(async () => {
    const corrupt = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    await expectInvalid(corrupt, /PNG 解码失败/);
  });
});

test("remote Images and Responses routes reject invalid transparent final output", async () => {
  await withBrowserPNGDecoder(async () => {
    const opaque = await pngFixture(1, 1, 4, [40, 80, 120, 255]);
    const imageB64 = opaque.toString("base64");
    const submittedBodies = [];
    globalThis.fetch = async (url, init) => {
      const body = JSON.parse(init.body);
      submittedBodies.push({ url: String(url), body });
      if (String(url).endsWith("/v1/images/generations")) {
        return new Response(JSON.stringify({ data: [{ b64_json: imageB64 }] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }
      return new Response(JSON.stringify({
        output: [{ type: "image_generation_call", result: imageB64 }],
      }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    };
    const kernel = await import(`../src/platform/runtime/remoteKernel.ts?transparent=${Date.now()}`);
    const basePayload = {
      apiKey: "offline-key",
      mode: "generate",
      prompt: "transparent subject",
      size: "1024x1024",
      quality: "medium",
      outputFormat: "png",
      imageBackgroundMode: "transparent",
      imagePaths: [],
      imagePath: "",
      maskB64: "",
      seed: 0,
      negativePrompt: "",
      baseURL: "https://offline.example",
      textModelID: "gpt-5.6-sol",
      imageModelID: "gpt-image-2.5-flare",
      requestPolicy: "openai",
      noPromptRevision: true,
      partialImages: 0,
    };
    for (const apiMode of ["images", "responses"]) {
      await assert.rejects(
        () => kernel.runRemoteImageJob(
          { payload: { ...basePayload, apiMode } },
          { signal: new AbortController().signal },
        ),
        (error) => error.errorCode === INVALID_TRANSPARENT_OUTPUT,
      );
    }
    assert.equal(submittedBodies.length, 2);
    assert.equal(submittedBodies[0].body.background, "transparent");
    assert.equal(submittedBodies[1].body.tools[0].background, "transparent");
  });
});
