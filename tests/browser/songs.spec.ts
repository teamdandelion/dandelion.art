import { expect, test } from "@playwright/test";
import { SONGS } from "../../src/lib/music/songs";

test("new songs are linked, have chord dialogs and cold-open offline", async ({
  page,
  context,
}) => {
  test.setTimeout(90000);
  const songs = [
    { id: "chariot", title: "Chariot", chord: "Cm", count: 8 },
    { id: "count-on-me", title: "Count on Me", chord: "Dm", count: 9 },
    {
      id: "dont-let-me-down",
      title: "Don’t Let Me Down",
      chord: "D#",
      count: 10,
    },
    { id: "eleanor-rigby", title: "Eleanor Rigby", chord: "Em6", count: 7 },
    {
      id: "everything-i-wanted",
      title: "Everything I Wanted",
      chord: "C#7",
      count: 9,
    },
    { id: "i-see-fire", title: "I See Fire", chord: "Am", count: 8 },
    {
      id: "i-will-follow-you-into-the-dark",
      title: "I Will Follow You into the Dark",
      chord: "Fm",
      count: 7,
    },
    {
      id: "nothing-else-matters",
      title: "Nothing Else Matters",
      chord: "B7",
      count: 11,
    },
    { id: "riptide", title: "Riptide", chord: "Am", count: 11 },
    { id: "let-it-be", title: "Let It Be", chord: "Am7/G", count: 11 },
    { id: "stitches", title: "Stitches", chord: "Em", count: 9 },
    {
      id: "fly-me-to-the-moon",
      title: "Fly Me to the Moon",
      chord: "Dm7",
      count: 4,
    },
    {
      id: "hey-there-delilah",
      title: "Hey There Delilah",
      chord: "C",
      count: 8,
    },
  ];
  for (const song of songs) {
    await page.goto("/music/songs/");
    await page.getByRole("link", { name: new RegExp(song.title) }).click();
    await expect(
      page.getByRole("heading", { name: song.title, exact: true }),
    ).toBeVisible();
    await expect(page.locator(".song-score section")).toHaveCount(song.count);
    await page
      .getByRole("button", { name: `Show ${song.chord} voicing`, exact: true })
      .first()
      .click();
    await expect(
      page.getByRole("dialog", { name: `${song.chord} voicing`, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("dialog").locator(".vw-fretboard"),
    ).toHaveAttribute("href", /frets=/);
    await page.keyboard.press("Escape");
    await page.screenshot({ path: `/tmp/song-${song.id}-390.png` });
  }
  await expect(page.locator(".music-offline output")).toHaveText(
    "Available offline",
  );
  await context.setOffline(true);
  await page.close();
  const offline = await context.newPage();
  for (const song of songs) {
    await offline.goto(`/music/songs/${song.id}/`);
    await expect(
      offline.getByRole("heading", { name: song.title, exact: true }),
    ).toBeVisible();
    await offline
      .getByRole("button", { name: `Show ${song.chord} voicing`, exact: true })
      .first()
      .click();
    await expect(
      offline.getByRole("dialog", {
        name: `${song.chord} voicing`,
        exact: true,
      }),
    ).toBeVisible();
    await offline.keyboard.press("Escape");
  }
});

test("songs omit filler copy while retaining useful chart notes", async ({
  page,
}) => {
  await page.goto("/music/songs/");
  await expect(page.getByText("A few songs to spend time with.")).toHaveCount(
    0,
  );
  await expect(page.getByText("Practice library")).toHaveCount(0);
  await page.getByRole("link", { name: /Hallelujah/ }).click();
  await expect(page.getByText(/Arrangement from/)).toHaveCount(0);
  await expect(page.getByText(/no capo for the original studio/)).toBeVisible();
  await expect(page.locator(".song-eyebrow")).toHaveText("Jeff Buckley");
});

test("long song lines wrap on phones with no internal scrollbars", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  test.setTimeout(90000);
  for (const song of SONGS.map((s) => s.id)) {
    await page.goto(`/music/songs/${song}/`);
    for (const width of [320, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      await expect
        .poll(() =>
          page
            .locator(".song-line")
            .evaluateAll(
              (rows) =>
                rows.length > 0 &&
                rows.every((row) => row.scrollWidth <= row.clientWidth + 1),
            ),
        )
        .toBe(true);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
  }
  await page.goto("/music/songs/hallelujah/");
  await page.setViewportSize({ width: 390, height: 844 });
  const chorus = page.locator(".song-score section").nth(2);
  await expect
    .poll(() =>
      chorus
        .locator(".song-word")
        .evaluateAll(
          (words) =>
            new Set(
              words.map((word) => Math.round(word.getBoundingClientRect().top)),
            ).size,
        ),
    )
    .toBeGreaterThan(1);
  await chorus.scrollIntoViewIfNeeded();
  await chorus.screenshot({ path: "/tmp/hallelujah-wrapped-chorus.png" });
  await chorus
    .getByRole("button", { name: "Show Am voicing", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("dialog", { name: "Am voicing", exact: true }),
  ).toBeVisible();
});

test("Hallelujah is linked, responsive, playable and available offline", async ({
  page,
  context,
}) => {
  await page.goto("/music/songs/");
  await page.getByRole("link", { name: /Hallelujah/ }).click();
  await expect(
    page.getByRole("heading", { name: "Hallelujah", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".song-score section")).toHaveCount(11);
  await expect(page.getByText(/no capo for the original studio/)).toBeVisible();
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.screenshot({
      path: `/tmp/song-hallelujah-${width}.png`,
      animations: "disabled",
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page
    .getByRole("button", { name: "Show E7 voicing", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("dialog", { name: "E7 voicing", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("dialog").locator(".vw-fretboard"),
  ).toHaveAttribute("href", /frets=/);
  await page.keyboard.press("Escape");
  await expect(page.locator(".music-offline output")).toHaveText(
    "Available offline",
  );
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Hallelujah", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Start autoscroll" }).click();
  await expect(
    page.getByRole("button", { name: "Pause autoscroll" }),
  ).toBeVisible();
});

test("autoscroll has slower defaults and bounded discrete speed buttons", async ({
  page,
}) => {
  await page.goto("/music/songs/ocean-eyes/");
  const speed = page.getByLabel("Scroll speed level");
  const slower = page.getByRole("button", { name: "Slower autoscroll" });
  const faster = page.getByRole("button", { name: "Faster autoscroll" });
  await expect(speed).toHaveText("6");
  await expect(page.getByRole("slider")).toHaveCount(0);
  await slower.click();
  await expect(speed).toHaveText("5");
  await slower.click();
  await expect(speed).toHaveText("4");
  await slower.click();
  await expect(speed).toHaveText("3");
  await slower.click();
  await expect(speed).toHaveText("2");
  await expect(slower).toBeDisabled();
  for (let value = 6; value <= 60; value += 2) {
    await faster.click();
    await expect(speed).toHaveText(`${value / 2}`);
  }
  await expect(faster).toBeDisabled();
  await page.getByRole("button", { name: "Start autoscroll" }).click();
  await slower.click();
  await expect(
    page.getByRole("button", { name: "Pause autoscroll" }),
  ).toBeVisible();
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("all instruments use the original chart and obsolete baritone overrides are discarded", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      "music.song-shapes.v1:ocean-eyes:baritone-dgbe",
      JSON.stringify({
        "occurrence:1:4:0": "10,12,12,12",
        Cmaj7: "10,12,12,12",
      }),
    ),
  );
  await page.goto("/music/songs/ocean-eyes/");
  const instrument = page.getByRole("combobox", { name: "Song instrument" });
  for (const value of await instrument
    .locator("option")
    .evaluateAll((options) =>
      options
        .map((option) => option.getAttribute("value") ?? "")
        .filter(Boolean),
    )) {
    await instrument.selectOption(value);
    const trigger = page
      .getByRole("button", { name: "Show G/B voicing", exact: true })
      .first();
    await expect(trigger).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Show Cmaj7 voicing", exact: true }),
    ).toHaveCount(0);
    await trigger.click();
    await expect(
      page.getByRole("dialog", { name: "G/B voicing", exact: true }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
  }
  expect(
    await page.evaluate(() =>
      JSON.parse(
        localStorage.getItem("music.song-shapes.v1:ocean-eyes:baritone-dgbe") ??
          "{}",
      ),
    ),
  ).toEqual({});
});

test("song chart has responsive lyrics, persistent voicings, piano and exact fretboard links", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/music/songs/");
  await page.getByRole("link", { name: /Ocean Eyes/ }).click();
  await expect(page.getByRole("heading", { name: "Ocean Eyes" })).toBeVisible();
  await expect(page.locator(".song-score section")).toHaveCount(7);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `/tmp/song-ocean-eyes-${width}.png`,
      animations: "disabled",
    });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const trigger = page
    .getByRole("button", { name: "Show G/B voicing", exact: true })
    .first();
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "G/B voicing", exact: true });
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole("button", { name: "Next G voicing", exact: true })
    .click();
  const href = await dialog.locator(".vw-fretboard").getAttribute("href");
  await dialog.locator(".vw-piano").click();
  await expect(page.getByRole("dialog", { name: "G · piano" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.reload();
  await trigger.click();
  await expect(dialog.locator(".vw-fretboard")).toHaveAttribute(
    "href",
    href ?? "",
  );
  await dialog.locator(".vw-fretboard").click();
  await expect(
    page.getByRole("region", { name: "Fretboard", exact: true }),
  ).toBeVisible();
});

test("songs cold-open offline and autoscroll continues after manual correction", async ({
  page,
  context,
}) => {
  await page.goto("/music/chords/");
  await expect(page.locator(".music-offline output")).toHaveText(
    "Available offline",
  );
  await context.setOffline(true);
  await page.close();
  const song = await context.newPage();
  await song.goto("/music/songs/ocean-eyes/");
  await expect(song.getByRole("heading", { name: "Ocean Eyes" })).toBeVisible();
  await expect(
    song.locator(".song-lyric").filter({ hasText: "been" }).first(),
  ).toBeVisible();
  await song.getByRole("button", { name: "Start autoscroll" }).click();
  const before = await song.evaluate(() => scrollY);
  await expect
    .poll(() => song.evaluate(() => scrollY))
    .toBeGreaterThan(before + 5);
  await song.mouse.wheel(0, 40);
  await expect(
    song.getByRole("button", { name: "Pause autoscroll" }),
  ).toBeVisible();
  await song
    .getByRole("button", { name: "Show C voicing", exact: true })
    .first()
    .click();
  await expect(
    song.getByRole("dialog", { name: "C voicing", exact: true }),
  ).toBeVisible();
});

test("transpose and zoom update the song and remember preferences", async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/music/songs/ocean-eyes/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true }).first();
  const size = () =>
    page
      .locator(".song-line")
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  await button("Transpose up one half step").click();
  await expect(button("Show A♭/C voicing")).toBeVisible();
  const original = await size();
  await button("Zoom in").click();
  expect(await size()).toBeGreaterThan(original);
  await page.screenshot({ path: "/tmp/song-adjustments.png" });
  await page.reload();
  await button("Show A♭/C voicing").click();
  await expect(
    page.getByRole("dialog", { name: "A♭/C voicing" }),
  ).toBeVisible();
  await button("Close chord voicing").click();
  await button("Reset transpose, currently +1").click();
  await expect(button("Show G/B voicing")).toBeVisible();
  await button("Zoom out").click();
  expect(await size()).toBe(original);
  await button("Transpose down one half step").click();
  await expect(button("Show G♭/B♭ voicing")).toBeVisible();
  for (let i = 0; i < 8; i++) await button("Zoom in").click();
  await page.setViewportSize({ width: 320, height: 700 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
