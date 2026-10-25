import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { writeFile } from "node:fs/promises";

const port = 9224;
const chrome = spawn("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", [
  "--headless=new", "--no-sandbox", "--disable-gpu-sandbox", "--enable-unsafe-swiftshader",
  "--use-angle=swiftshader", "--disable-features=Vulkan", "--no-first-run",
  `--user-data-dir=${resolve(".tools/chrome-cdp-audit")}`,
  "--window-size=390,1100", `--remote-debugging-port=${port}`,
  "http://127.0.0.1:5174/?demo=1",
], { stdio: "ignore" });

let targets;
for (let attempt = 0; attempt < 30; attempt += 1) {
  try {
    targets = await fetch(`http://127.0.0.1:${port}/json`).then((response) => response.json());
    break;
  } catch {
    await new Promise((resolveWait) => setTimeout(resolveWait, 250));
  }
}
if (!targets) throw new Error("Chrome DevTools não ficou disponível.");
const target = targets.find((item) => item.type === "page" && item.url.includes("127.0.0.1:5174"));
if (!target) throw new Error("Página não encontrada no Chrome DevTools.");

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

let id = 0;
function command(method, params = {}) {
  return new Promise((resolve, reject) => {
    const requestId = ++id;
    const onMessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.id !== requestId) return;
      socket.removeEventListener("message", onMessage);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    };
    socket.addEventListener("message", onMessage);
    socket.send(JSON.stringify({ id: requestId, method, params }));
  });
}

await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 1100, deviceScaleFactor: 1, mobile: false });
await command("Page.reload", { ignoreCache: true });
await new Promise((resolveWait) => setTimeout(resolveWait, 2500));

async function evaluate(expression) {
  const response = await command("Runtime.evaluate", { expression, returnByValue: true });
  return response.result.value;
}

const report = await evaluate(`JSON.stringify({
  viewport: { innerWidth, clientWidth: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth },
  bodyText: document.body.innerText.slice(0, 180),
  offenders: [...document.querySelectorAll('*')].map(el => {
    const r = el.getBoundingClientRect();
    return { tag: el.tagName, cls: el.className?.toString?.().slice(0,120), left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), scrollWidth: el.scrollWidth };
  }).filter(x => x.right > document.documentElement.clientWidth + 1 || x.left < -1).sort((a,b) => b.right-a.right).slice(0,25)
})`);
console.log(JSON.stringify(JSON.parse(report), null, 2));
const screenshot = await command("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: false });
await writeFile(resolve(".qa/mobile-demo-cdp.png"), Buffer.from(screenshot.data, "base64"));
const activityRect = JSON.parse(await evaluate(`JSON.stringify((() => {
  const rect = document.querySelector('.uf-activity-wrap')?.getBoundingClientRect();
  return rect ? { x: 0, y: rect.top + scrollY - 90, width: 375, height: 650, scale: 1 } : null;
})())`));
if (activityRect) {
  const activityScreenshot = await command("Page.captureScreenshot", { format: "png", fromSurface: true, captureBeyondViewport: true, clip: activityRect });
  await writeFile(resolve(".qa/uf-activity-mobile.png"), Buffer.from(activityScreenshot.data, "base64"));
}
socket.close();
chrome.kill();

