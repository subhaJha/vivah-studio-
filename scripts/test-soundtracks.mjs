import assert from "node:assert/strict";
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";

const base = process.env.TEST_BASE_URL || "http://localhost:3000";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--no-sandbox"],
});

async function checkPlayback(page) {
  const player = page.locator("audio");
  await player.scrollIntoViewIfNeeded();
  await player.focus();
  await page.keyboard.press("Shift");
  await player.evaluate(async audio => { await audio.play(); });
  await page.waitForFunction(() => document.querySelector("audio")?.currentTime > 0.1);
  await player.evaluate(audio => audio.pause());
}

try {
  for (const [theme, track] of [["nouka-bilas","river-at-dawn"],["deepabali","festival-lights"]]) {
    const page = await browser.newPage({ignoreHTTPSErrors: Boolean(process.env.TEST_PROXY_TLS)});
    await page.goto(base+"/editor?template="+theme);
    await page.getByRole("button",{name:"Music",exact:true}).click();
    await page.getByLabel("Invitation soundtrack").selectOption(track);
    await checkPlayback(page);
    await page.getByRole("button",{name:"Get preview link"}).click();
    const guest = await browser.newPage({ignoreHTTPSErrors: Boolean(process.env.TEST_PROXY_TLS)});
    await guest.goto(await page.getByLabel("Shareable preview link").inputValue());
    assert.equal(await guest.locator("audio").getAttribute("src"),"/music/"+track+".mp3");
    await checkPlayback(guest);
    await guest.close();
    await page.getByRole("button",{name:"Music",exact:true}).click();
    await page.getByLabel("Background music (MP3)").setInputFiles(fileURLToPath(new URL("../public/music/river-at-dawn.mp3",import.meta.url)));
    await page.getByLabel("Play river-at-dawn.mp3").waitFor();
    await page.getByRole("button",{name:"Save draft",exact:true}).click();
    await page.reload();
    await page.getByLabel("Play river-at-dawn.mp3").waitFor();
    await checkPlayback(page);
    await page.close();
    console.log(theme+" passed editor playback, shared playback, and upload restoration");
  }
} finally { await browser.close(); }
