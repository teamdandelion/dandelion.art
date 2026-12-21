import { expect, test } from "@playwright/test";
import { bars, deck, measure } from "../../src/lib/music/satie";

test("engraved measures fit on phones with either theme", async ({ page }) => {
  await page.goto("/music/piano/");
  await expect(page.locator(".pr-system")).toHaveCount(39);
  await expect(page.locator(".pr-beats button")).toHaveCount(234);
  for (const bar of [1, 2, 5, 22, 25, 37, 38, 78]) {
    await page.setViewportSize({ width: bar === 25 ? 320 : 393, height: 852 });
    await page.evaluate(
      (theme) => {
        document.documentElement.dataset.theme = theme;
      },
      bar % 2 ? "dark" : "light",
    );
    await page
      .getByRole("combobox", { name: "Measure" })
      .selectOption(String(bar - 1));
    const panel = page.locator(".pr-system").nth(Math.floor((bar - 1) / 2));
    await expect(panel.locator("button")).toHaveCount(6);
    await expect(panel.locator("[aria-pressed=true]")).toBeInViewport();
    expect(
      await panel.locator("svg").evaluate((svg) => {
        const bounds = svg.getBoundingClientRect();
        return [...svg.querySelectorAll("tspan")].every((t) => {
          const box = t.getBoundingClientRect();
          return box.top >= bounds.top && box.bottom <= bounds.bottom;
        });
      }),
    ).toBe(true);
    expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );
    await panel.screenshot({ path: `/tmp/study-bar-${bar}.png` });
  }
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(page.locator(".pr-system")).toHaveCount(20);
  await expect(
    page.locator(".pr-system").first().locator("button"),
  ).toHaveCount(12);
  await expect(page.locator(".pr-system").last().locator("button")).toHaveCount(
    6,
  );
});

test("Satie has both endings and correct held pitches", () => {
  expect(bars.length).toBe(78);
  expect(measure(0).active(2)).toEqual([43, 59, 62, 66]);
  expect(measure(1).active(1)).toEqual([38, 57, 61, 66]);
  expect(measure(33).beats[1].right).toEqual([69]);
  expect(bars[38][0]).toBe("D");
  expect(bars[77][0]).toBe("Dm");
  for (const bass of [true, false])
    for (let i = 0; i < 4; i++) expect(deck(i, bass).length).toBeGreaterThan(2);
});
test("piano practice and cards work on mobile", async ({ page }) => {
  await page.goto("/music/piano/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(page.getByText("Gmaj7", { exact: true }).first()).toBeVisible();
  await button("Bar 1, beat 2").click();
  await expect(
    page.getByRole("img", { name: "G2, B3, D4, F♯4" }),
  ).toBeVisible();
  await page.screenshot({ path: "/tmp/pianoread.png" });
  await button("Bar 2, beat 1").click();
  await expect(page.getByText("Dmaj7", { exact: true }).first()).toBeVisible();
  await button("Notes").click();
  await expect(page.locator(".pr-score tspan")).toHaveCount(0);
  await button("▶ Play").click();
  await expect(button("Bar 2, beat 2")).toHaveAttribute("aria-pressed", "true");
  await button("Ⅱ Pause").click();
  await button("Flashcards").click();
  await button("B · D · F♯").click();
  await expect(page.getByText("1 / 1 correct")).toBeVisible();
  await button("Next →").click();
  await page.setViewportSize({ width: 320, height: 700 });
  for (const level of ["0", "1", "2", "3"]) {
    await page.getByLabel("Deck", { exact: true }).selectOption(level);
    await page.getByLabel("Clef", { exact: true }).selectOption("0");
    await button("Reveal").click();
    await expect(button("Next →")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  }
});
