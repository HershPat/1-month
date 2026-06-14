import { test, expect, chromium } from "@playwright/test";

const url = "http://localhost:3001";

async function checkCanvas(name, viewport) {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport });

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1600);
  await page.screenshot({ path: `verified-${name}.png`, fullPage: false });

  const result = await page.evaluate(() => {
    const canvas = document.querySelector("#love-canvas");
    if (!canvas) return { found: false };

    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return { found: true, hasContext: false };

    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    const pixel = new Uint8Array(4);
    const samples = [];
    for (let y = 1; y <= 9; y += 1) {
      for (let x = 1; x <= 9; x += 1) {
        gl.readPixels(
          Math.floor((width * x) / 10),
          Math.floor((height * y) / 10),
          1,
          1,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          pixel
        );
        samples.push(Array.from(pixel));
      }
    }

    const litSamples = samples.filter(([r, g, b, a]) => a > 0 && r + g + b > 20).length;
    return { found: true, hasContext: true, width, height, samples, litSamples };
  });

  await browser.close();
  return result;
}

test("desktop 3D canvas renders pixels", async () => {
  const result = await checkCanvas("desktop", { width: 1440, height: 1000 });
  expect(result.found).toBe(true);
  expect(result.hasContext).toBe(true);
  expect(result.width).toBeGreaterThan(400);
  expect(result.height).toBeGreaterThan(300);
  expect(result.litSamples).toBeGreaterThanOrEqual(2);
});

test("mobile 3D canvas renders pixels", async () => {
  const result = await checkCanvas("mobile", { width: 390, height: 844 });
  expect(result.found).toBe(true);
  expect(result.hasContext).toBe(true);
  expect(result.width).toBeGreaterThan(250);
  expect(result.height).toBeGreaterThan(500);
  expect(result.litSamples).toBeGreaterThanOrEqual(2);
});
