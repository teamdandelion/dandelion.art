import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const state = {
      requests: 0,
      releases: 0,
      reject: false,
      delayed: false,
      resolve: () => {},
    };
    Object.assign(window, { wakeTest: state });
    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: {
        request: async () => {
          state.requests++;
          if (state.reject) throw new Error("Battery saving");
          if (state.delayed)
            await new Promise<void>((resolve) => {
              state.resolve = resolve;
            });
          const lock = new EventTarget();
          return Object.assign(lock, {
            release: async () => {
              state.releases++;
              lock.dispatchEvent(new Event("release"));
            },
          });
        },
      },
    });
  });
});

test("songs stay awake without autoscroll; settings persist and navigation releases", async ({
  page,
}) => {
  await page.goto("/music/songs/let-it-be/");
  const requests = () =>
    page.evaluate(() => Reflect.get(window, "wakeTest").requests);
  const releases = () =>
    page.evaluate(() => Reflect.get(window, "wakeTest").releases);
  await expect.poll(requests).toBe(1);
  await page.getByRole("button", { name: /^Music settings:/ }).click();
  const toggle = page.getByRole("checkbox", {
    name: "Keep screen awake while viewing songs",
  });
  await toggle.uncheck();
  await expect.poll(releases).toBe(1);
  await page.reload();
  await expect(page.locator(".song-score")).toBeVisible();
  expect(await requests()).toBe(0);
  await page.getByRole("button", { name: /^Music settings:/ }).click();
  await toggle.check();
  await expect.poll(requests).toBe(1);
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(releases).toBe(1);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(requests).toBe(2);
  await page.getByRole("link", { name: "← Songs", exact: true }).click();
  await expect.poll(releases).toBe(2);
});

test("late requests are released after leaving; denied requests do not loop", async ({
  page,
}) => {
  await page.goto("/music/songs/");
  await page.evaluate(() => {
    Reflect.get(window, "wakeTest").delayed = true;
  });
  await page.getByRole("link", { name: /Let It Be/ }).click();
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "wakeTest").requests))
    .toBe(1);
  await page.getByRole("link", { name: "← Songs", exact: true }).click();
  await page.evaluate(() => {
    Reflect.get(window, "wakeTest").resolve();
  });
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "wakeTest").releases))
    .toBe(1);
  await page.evaluate(() => {
    Reflect.get(window, "wakeTest").reject = true;
  });
  await page.getByRole("link", { name: /Let It Be/ }).click();
  await expect(page.locator(".song-score")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "wakeTest").requests))
    .toBe(2);
  await page.waitForTimeout(200);
  expect(
    await page.evaluate(() => Reflect.get(window, "wakeTest").requests),
  ).toBe(2);
});
