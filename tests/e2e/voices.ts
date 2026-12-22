// npx tsx tests/e2e/voices.ts
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createServer } from "vite";
import { CONFIG } from "../../src/core/config";
import { speechBeats } from "../../src/systems/voiceMath";
import { checkRenderer, launchBrowser } from "./browser";

const samples = [
  { name: "player", seed: 0, text: "Wait, where are you headed?" },
  { name: "chancellor", seed: 1, text: "Bold choice of route. Very ambitious." },
  { name: "mr-c", seed: 2, text: "Game day energy. On a Tuesday!" },
  { name: "student-103", seed: 103, text: "Okay, I see you. Do not stop on my account." },
  { name: "student-108", seed: 108, text: "Is there music, or is this a you thing?" },
  { name: "student-104", seed: 104, text: "Everyone on this lawn is pretending to study. Are you?" },
];
const rate = 48000, out = resolve("tests/e2e/out/voices"), voice = CONFIG.audio.voice;

function wav(data: number[]): Buffer {
  const size = data.length * 2, buf = Buffer.alloc(44 + size);
  buf.write("RIFF");
  buf.writeUInt32LE(36 + size, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM, mono
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(size, 40);
  data.forEach((x, i) => buf.writeInt16LE(Math.round(x * 32767), 44 + 2 * i));
  return buf;
}

await mkdir(out, { recursive: true });
const server = await createServer({ server: { port: 0, hmr: false }, logLevel: "warn" });
try {
  await server.listen();
  const browser = await launchBrowser();
  const timeout = setTimeout(() => void browser.close(), 60_000);
  try {
    const page = await browser.newPage();
    await checkRenderer(page);
    await page.route("**/voices.html", route => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
    await page.goto(server.resolvedUrls!.local[0]! + "voices.html");
    for (const group of [...samples.map(s => [s]), samples]) {
      const name = group.length === 1 ? group[0]!.name : "all together";
      const lines = group.map(s => speechBeats(s.text, s.seed));
      const seconds = Math.max(...lines.map(l => l.sec));
      const data = await page.evaluate(async ({ lines, rate, gain, seconds }) => {
        const path = "/src/systems/playerAudio.ts";
        const { scheduleVoice }: typeof import("../../src/systems/playerAudio") = await import(path);
        const ctx = new OfflineAudioContext(1, Math.ceil((seconds + 0.05) * rate), rate);
        for (const line of lines) scheduleVoice(ctx.destination, line, gain);
        return Array.from((await ctx.startRendering()).getChannelData(0));
      }, { lines, rate, gain: voice.gain, seconds });
      let peak = 0, step = 0, length = 0;
      for (const [i, x] of data.entries()) {
        peak = Math.max(peak, Math.abs(x));
        step = Math.max(step, Math.abs(x - (data[i - 1] ?? 0)));
        if (Math.round(x * 32767) !== 0) length = i + 1;
      }
      console.log(name, { seconds: length / rate, peak, maxSampleStep: step });
      assert(peak > 0 && peak < 1 && step < 0.1 && length <= rate * voice.maxSec);
      if (group.length === 1) {
        let end = 0;
        for (const word of lines[0]!.words) {
          const start = Math.ceil(word.at * rate);
          assert(data.slice(end + 1, start).every(x => x === 0), "sound between words");
          end = Math.ceil(word.end * rate);
          assert(data.slice(start, end).some(x => Math.abs(x) > 0.001), "silent word");
        }
        await writeFile(resolve(out, name + ".wav"), wav(data.slice(0, length + 1)));
      }
    }
  } finally {
    clearTimeout(timeout);
    await browser.close();
  }
} finally { await server.close(); }
