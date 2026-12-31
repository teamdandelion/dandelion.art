import { expect, test } from "@playwright/test";

test("voice meter follows a test microphone and stops on navigation", async ({
  page,
  browserName,
}) => {
  await page.goto("/music/voice/");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "mediaDevices", { value: {} });
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext();
      const oscillator = ctx.createOscillator();
      const output = ctx.createMediaStreamDestination();
      oscillator.frequency.value = 440;
      oscillator.connect(output);
      oscillator.start();
      await ctx.resume();
      Object.assign(window, {
        testTrack: output.stream.getAudioTracks()[0],
        testTone: oscillator,
      });
      return output.stream;
    };
  });
  const start = page.getByRole("button", { name: "Start microphone" });
  await start.click();
  await expect(page.locator(".voice-meter output")).toHaveText("A4");
  await expect(page.locator(".voice-frequency")).toContainText("In tune");
  await page.evaluate(() => {
    Reflect.get(window, "testTone").frequency.value = 225;
  });
  await expect(page.locator(".voice-meter output")).toHaveText("A3");
  await expect(page.locator(".voice-frequency")).toContainText("sharp");
  for (const width of [320, 393, 1100]) {
    await page.setViewportSize({ width, height: 852 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (width === 393)
      await page.screenshot({ path: `/tmp/voice-${browserName}.png` });
  }
  const trackState = () =>
    page.evaluate(() => Reflect.get(window, "testTrack").readyState);
  await page.getByRole("button", { name: "Stop microphone" }).click();
  expect(await trackState()).toBe("ended");
  await start.click();
  await expect(page.locator(".voice-meter output")).toHaveText("A4");
  await page.getByRole("link", { name: "Songs", exact: true }).click();
  await expect(page.locator(".songs-index")).toBeVisible();
  await expect.poll(trackState).toBe("ended");
});
test("voice requests permission only on start and handles denial", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", { value: {} });
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Blocked", "NotAllowedError");
    };
  });
  await page.goto("/music/voice/");
  await expect(page.getByText("Microphone off")).toBeVisible();
  await page.getByRole("button", { name: "Start microphone" }).click();
  await expect(page.getByRole("alert")).toContainText("blocked");
});
