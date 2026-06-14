import { chromium } from "playwright";

const url = "http://localhost:3001";

async function inspectViewport(browser, name, viewport) {
  const page = await browser.newPage({ viewport });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `${name}.png`, fullPage: false });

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

  await page.close();
  return { name, viewport, result };
}

const browser = await chromium.launch({ channel: "chrome" });
const reports = [];

reports.push(await inspectViewport(browser, "desktop", { width: 1440, height: 1000 }));
reports.push(await inspectViewport(browser, "mobile", { width: 390, height: 844 }));

await browser.close();

console.log(JSON.stringify(reports, null, 2));

if (reports.some((report) => !report.result.found || !report.result.hasContext || report.result.litSamples < 2)) {
  process.exitCode = 1;
}
