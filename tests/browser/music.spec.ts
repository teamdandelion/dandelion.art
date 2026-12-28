import { expect, test } from "@playwright/test";

test("all chords runs through chromatic quality families on phone and desktop", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/music/chords/?view=all");
  const families = page.locator(".cs-dictionary > section");
  await expect(families.first().locator("h3")).toHaveText([
    "C",
    "D♭",
    "D",
    "E♭",
    "E",
    "F",
    "G♭",
    "G",
    "A♭",
    "A",
    "B♭",
    "B",
  ]);
  await expect(families.nth(1).locator("h3")).toHaveText([
    "Cm",
    "D♭m",
    "Dm",
    "E♭m",
    "Em",
    "Fm",
    "G♭m",
    "Gm",
    "A♭m",
    "Am",
    "B♭m",
    "Bm",
  ]);
  await expect(families.nth(2).locator("h3").first()).toHaveText("C7");
  await expect(families.nth(3).locator("h3").first()).toHaveText("Cmaj7");
  await expect(families.nth(4).locator("h3").first()).toHaveText("Cm7");
  for (const [width, columns] of [
    [390, 2],
    [1280, 3],
  ]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(
      await page
        .locator(".cs-dictionary .cs-jump a")
        .evaluateAll((links) =>
          links.every((link) => link.scrollWidth <= link.clientWidth + 1),
        ),
    ).toBe(true);
    expect(
      await families
        .first()
        .locator(".cs-chords")
        .evaluate(
          (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
        ),
    ).toBe(columns);
    expect(
      await page
        .locator(".cs-dictionary *")
        .evaluateAll((elements) =>
          elements
            .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
            .map((el) => `${el.className}: ${el.textContent?.slice(0, 30)}`),
        ),
    ).toEqual([]);
    await page.screenshot({
      path: `/tmp/chord-practice-${width}.png`,
      animations: "disabled",
    });
  }
  await page
    .getByRole("navigation", { name: "Jump to chord family" })
    .getByRole("link", { name: "Minor seventh", exact: true })
    .click();
  await expect(page).toHaveURL(/#quality-m7$/);
  const first = families.nth(4).locator(".cs-chord").first();
  const before = await first.locator(".vw-fretboard").getAttribute("href");
  await first.getByRole("button", { name: "Next Cm7 voicing" }).click();
  await expect(first.locator(".vw-fretboard")).not.toHaveAttribute(
    "href",
    before ?? "",
  );
  await page.getByRole("button", { name: "Chords settings" }).click();
  await page
    .getByRole("group", { name: "Chord families" })
    .getByRole("button", { name: "sus2", exact: true })
    .click();
  await expect(
    page
      .getByRole("region", { name: "Suspended second", exact: true })
      .locator("h3"),
  ).toHaveCount(12);
});

test("piano icons open exact voicings and restore focus on phones", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(
    "/music/chord?chord=C&instrument=guitar-eadgbe&frets=x,3,2,0,1,0",
  );
  const selected = page.getByRole("region", { name: "Selected voicing" });
  const trigger = selected.getByRole("button", {
    name: "Show C piano voicing",
  });
  await trigger.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("svg title")).toContainText("C3");
  await expect(dialog.locator("svg title")).toContainText("E4");
  const bounds = await dialog.boundingBox();
  if (!bounds) throw new Error("Missing modal bounds");
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "/tmp/piano-modal-390.png" });
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  const library = page.getByRole("region", { name: "Voicing library" });
  await expect(library.locator(".vw-piano")).toHaveCount(6);
  const widget = library.locator(".vw-widget").first();
  const title = await widget.locator(".vw-title").boundingBox();
  const diagram = await widget.locator(".vw-select").boundingBox();
  if (!title || !diagram) throw new Error("Missing card bounds");
  expect(title.y + title.height).toBeLessThanOrEqual(diagram.y);
  await widget.locator(".vw-piano").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close piano voicing" }).click();
  await page.goto("/music/chords/");
  await expect(page.locator(".vw-fretboard").first()).toBeVisible();
  await expect(page.locator(".vw-piano")).toHaveCount(0);
});

test("chord detail browses shareable voicings and fits phone and desktop", async ({
  page,
}) => {
  await page.goto(
    "/music/chord?chord=C&instrument=guitar-eadgbe&frets=x,3,2,0,1,0",
  );
  await expect(
    page.getByRole("heading", { name: "C", exact: true }).first(),
  ).toBeVisible();
  await expect(page.locator(".cd-keys")).toContainText("C major");
  const selectedWidget = page.getByRole("region", { name: "Selected voicing" });
  await expect(selectedWidget.locator(".vw-previous")).toBeVisible();
  await expect(selectedWidget.locator(".vw-fretboard svg")).toBeVisible();
  await expect(selectedWidget.locator(".vw-next")).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Voicing library" })
      .locator(".vw-previous, .vw-next"),
  ).toHaveCount(0);
  await expect(
    page
      .getByRole("region", { name: "Voicing library" })
      .locator(".vw-fretboard"),
  ).toHaveCount(6);
  await page
    .getByRole("button", { name: "Select voicing 2", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Select voicing 2", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const href = await page
    .getByRole("region", { name: "Selected voicing" })
    .getByRole("link")
    .getAttribute("href");
  if (!href) throw new Error("Missing fretboard destination");
  expect(new URL(page.url()).searchParams.get("frets")).toBe(
    new URL(href, page.url()).searchParams.get("frets"),
  );
  await page.reload();
  await expect(
    page.getByRole("region", { name: "Selected voicing" }).getByRole("link"),
  ).toHaveAttribute("href", href);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: `/tmp/chord-detail-${width}.png` });
  }
});

test("guitar deep links preserve high frets on phones", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(
    "/music/fretboard?instrument=guitar-eadgbe&frets=x,15,14,12,13,12",
  );
  await expect(
    page.getByRole("button", { name: "String 5, fret 15, C4", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "String 6, mute", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "String 5, fret 15, C4", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("chord cards open an editable exact voicing with reset and piano", async ({
  page,
}) => {
  await page.goto("/music/chords");
  const card = page.locator(".cs-chord").first();
  const link = card.getByRole("link", { name: /Explore .* chord/ });
  const href = await link.getAttribute("href");
  if (!href) throw new Error("Missing voicing link");
  const expected = new URL(href, "https://example.com").searchParams.get(
    "frets",
  );
  await link.click();
  await expect(
    page.getByRole("heading", { name: "Keys containing this chord" }),
  ).toBeVisible();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("frets"))
    .toBe(expected);
  await page.reload();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("frets"))
    .toBe(expected);
  await page
    .getByRole("region", { name: "Selected voicing" })
    .getByRole("link", { name: /Edit .* on fretboard/ })
    .click();
  await expect(page.locator(".fb-board")).toBeVisible();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("frets"))
    .toBe(expected);
  await page
    .getByRole("button", { name: "String 1, mute", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "String 1, mute", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Reset voicing", exact: true })
    .click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("frets"))
    .toBe(expected);
  await page.getByRole("button", { name: /Show .* piano voicing/ }).click();
  await expect(page.locator(".ca-piano")).toBeVisible();
  await expect(
    page.getByRole("dialog").getByRole("button", {
      name: "Hear this voicing as a synthesized chord",
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close piano voicing" }).click();
  await expect(
    page.locator("#progression-playground, #key-chords, .ca-controls"),
  ).toHaveCount(0);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: `/tmp/voicing-workbench-${width}.png` });
  }
  await page.goto(
    "/music/atlas?chord=G&instrument=baritone-dgbe&frets=x,4,3,3",
  );
  await page
    .getByRole("region", { name: "Selected voicing" })
    .getByRole("link", { name: /Edit .* on fretboard/ })
    .click();
  await expect(
    page.getByRole("button", { name: "String 4, mute", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("Explore uses three desktop columns and two phone columns", async ({
  page,
}) => {
  await page.goto("/music/chords?view=explore&theme=dark");
  for (const instrument of ["guitar-eadgbe", "baritone-dgbe"]) {
    await page
      .getByRole("combobox", { name: "Instrument", exact: true })
      .selectOption(instrument);
    for (const width of [390, 900, 1280, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      const grid = page.locator(".cs-explore .cs-chords").first();
      await expect(grid.locator(".cs-chord")).toHaveCount(7);
      const columns = width < 900 ? 2 : 3;
      await expect
        .poll(() =>
          grid.evaluate(
            (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
          ),
        )
        .toBe(columns);
      const boxes = await grid.locator(".cs-chord").evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, right: r.right };
        }),
      );
      for (let i = 1; i < columns; i++) {
        expect(Math.abs(boxes[i].y - boxes[0].y)).toBeLessThan(2);
        expect(boxes[i].x).toBeGreaterThan(boxes[i - 1].right);
      }
      expect(boxes[columns].y).toBeGreaterThan(boxes[0].y);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      if (width === 1280 && instrument === "guitar-eadgbe")
        await page.screenshot({ path: "/tmp/explore-desktop-three.png" });
    }
  }
});

test("exploration scrolls through chapters and resets for a new key", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/music/chords?view=explore");
  const home = page.getByRole("region", { name: "Your key", exact: true });
  await expect(home.locator(".cs-chord")).toHaveCount(7);
  const cards = home.locator(".cs-chord");
  const first = await cards.nth(0).boundingBox();
  const second = await cards.nth(1).boundingBox();
  if (!first || !second) throw new Error("Expected visible chord cards");
  expect(Math.abs(first.y - second.y)).toBeLessThan(2);
  await page.screenshot({ path: "/tmp/chords-explore-first-screen.png" });
  await page
    .getByRole("button", { name: "Explore more ↓" })
    .scrollIntoViewIfNeeded();
  await expect(
    page.getByRole("region", { name: "Add sevenths", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Borrow a different mood", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Borrow a different mood", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".cs-explore")).toContainText("Try:");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "/tmp/chords-explore-mobile.png",
    fullPage: true,
  });
  await page
    .getByRole("combobox", { name: "Key", exact: true })
    .selectOption("natural-minor:A");
  await expect(
    page.getByRole("region", { name: "Your key", exact: true }),
  ).toContainText("E7");
  await expect(
    page.getByRole("region", { name: "Borrow a different mood", exact: true }),
  ).toHaveCount(0);
});

test("music links to Chords and the old sheet address redirects", async ({
  page,
}) => {
  await page.goto("/music");
  await page.getByRole("link", { name: /Chords by key/ }).click();
  await expect(page).toHaveURL(/\/music\/chords\/?$/);
  await expect(page).toHaveTitle("Chords — dandelion.art");
  await page.goto("/music/cheat-sheet");
  await expect(page).toHaveURL(/\/music\/chords\/?$/);
  await expect(page.locator(".chord-sheet")).toBeVisible();
  await expect(page.getByRole("link", { name: "Chord atlas ↗" })).toHaveCount(
    0,
  );
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("music.preferences.v1"))
      localStorage.setItem(
        "music.preferences.v1",
        JSON.stringify({
          instrumentId: "baritone-dgbe",
          tonic: "G",
          mode: "major",
        }),
      );
  });
});

test("server default stays hidden until saved preferences are ready", async ({
  browser,
  page,
}) => {
  const noScript = await browser.newContext({ javaScriptEnabled: false });
  const serverPage = await noScript.newPage();
  await serverPage.goto("/music/chords?view=reference");
  await expect(serverPage.locator(".chord-sheet")).toBeHidden();
  await expect(serverPage.locator(".chord-sheet")).toHaveAttribute("inert", "");
  await noScript.close();
  await page.goto("/music/chords?view=reference");
  await expect(page.locator(".chord-sheet")).toHaveAttribute(
    "data-preferences-ready",
    "true",
  );
  await expect(page.locator(".chord-sheet")).toHaveAttribute(
    "data-instrument",
    "baritone-dgbe",
  );
  await expect(page.locator(".chord-sheet")).toBeVisible();
  await page.reload();
  await expect(page.locator(".chord-sheet")).toHaveAttribute(
    "data-preferences-ready",
    "true",
  );
  await expect(
    page.locator('.cs-title select[aria-label="Instrument"]'),
  ).toHaveValue("baritone-dgbe");
});

test("new visitors get guitar and heading selection persists", async ({
  browser,
}) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/music/chords?view=reference");
  await expect(page.locator(".chord-sheet")).toHaveAttribute(
    "data-preferences-ready",
    "true",
  );
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
  await expect(
    page.locator('.cs-title select[aria-label="Instrument"]'),
  ).toHaveValue("guitar-eadgbe");
  await page
    .locator('.cs-title select[aria-label="Instrument"]')
    .selectOption("baritone-dgbe");
  await page.reload();
  await expect(
    page.locator('.cs-title select[aria-label="Instrument"]'),
  ).toHaveValue("baritone-dgbe");
  await context.close();
});

test("fretboard chord link preserves the exact open and muted positions", async ({
  page,
}) => {
  await page.goto("/music/fretboard");
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
  await page
    .getByRole("button", { name: "String 2, mute", exact: true })
    .click();
  await expect(page).toHaveURL(/frets=0%2C0%2Cx%2C0/);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "String 2, mute", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("predictive fretboard advertises the chord that tapping produces", async ({
  page,
}) => {
  await page.goto("/music/fretboard");
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
  const fret = page.getByRole("button", {
    name: "String 1, fret 3, G4",
    exact: true,
  });
  await expect(fret).toHaveClass(/fb-in-chord/);
  await expect(fret).toHaveAttribute("title", /G\/D/);
  await fret.click();
  await expect(fret).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".fb-matches")).toContainText("G");
  await page
    .getByRole("button", { name: "Mute all strings", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Chord matches" }),
  ).toContainText("All strings muted");
  await page
    .getByRole("button", { name: "Open all strings", exact: true })
    .click();
  await page
    .getByRole("button", { name: "String 2, mute", exact: true })
    .click();
  await expect(page.locator(".fb-matches")).toContainText("fifth omitted");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("family filters persist and wrap on phone and desktop", async ({
  page,
}) => {
  await page.goto("/music/chords?view=reference");
  await expect(page.locator(".chord-sheet")).toHaveAttribute(
    "data-preferences-ready",
    "true",
  );
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
  const filters = page.getByRole("group", { name: "Chord families" });
  await expect(filters).not.toBeVisible();
  await page.getByRole("button", { name: "Chords settings" }).click();
  await filters.getByRole("button", { name: "sus2", exact: true }).click();
  await expect(
    page.locator(".cs-chord h3").filter({ hasText: "Gsus2" }).first(),
  ).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Chords settings" }).click();
  await expect(
    filters.getByRole("button", { name: "sus2", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("heading bass controls and slash link work on mobile", async ({
  page,
}) => {
  await page.goto("/music/chords?view=reference");
  await expect(page.locator(".chord-sheet")).toHaveAttribute(
    "data-preferences-ready",
    "true",
  );
  await expect(
    page.locator('astro-island[component-export="default"][ssr]'),
  ).toHaveCount(0);
  const card = page.locator(".cs-chord").first();
  await expect(card.locator("h3")).toHaveText("G");
  await card.getByRole("button", { name: "B bass for G", exact: true }).click();
  await expect(
    card.getByRole("button", { name: "B bass for G", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await card.getByRole("button", { name: "B bass for G", exact: true }).click();
  await expect(
    card.getByRole("button", { name: "B bass for G", exact: true }),
  ).toHaveAttribute("aria-pressed", "false");
  await card.getByRole("button", { name: "B bass for G", exact: true }).click();
  await expect(card.locator(".cs-card-heading .cs-bass-notes")).toBeVisible();
  await expect(
    card.getByRole("button", { name: "About major", exact: true }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await card.getByRole("link", { name: "G", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Selected voicing" }),
  ).toContainText("G/B");
});

test("compact sheet layout at phone and tablet widths", async ({ page }) => {
  await page.goto("/music/chords?view=reference");
  await expect(page.locator(".chord-sheet")).toHaveAttribute(
    "data-preferences-ready",
    "true",
  );
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
  for (const width of [390, 661]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(page.locator(".cs-family-filters")).not.toBeVisible();
    const card = page.locator(".cs-chord").first();
    await expect(card).toBeVisible();
    if (width > 640)
      expect((await card.boundingBox())?.width).toBeLessThanOrEqual(300);
    await expect
      .poll(async () => (await card.boundingBox())?.y ?? Infinity)
      .toBeLessThan(400);
    await expect(card.locator("svg circle[r='2.5']")).toHaveCount(1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: `/tmp/chord-sheet-review-${width}.png` });
  }
});

test("guitar cards use two phone columns without clipping controls", async ({
  browser,
}) => {
  const context = await browser.newContext({ isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto("/music/chords?view=reference&theme=dark");
  await expect(page.locator(".chord-sheet")).toHaveAttribute(
    "data-preferences-ready",
    "true",
  );
  await expect(
    page.locator('.cs-title select[aria-label="Instrument"]'),
  ).toHaveValue("guitar-eadgbe");
  for (const width of [375, 390, 430]) {
    await page.setViewportSize({ width, height: 760 });
    const cards = page.locator(".cs-chord");
    const grid = await page.locator(".cs-chords").first().boundingBox();
    for (const index of [0, 1]) {
      const card = cards.nth(index);
      const bounds = await card.boundingBox();
      expect(
        Math.abs((bounds?.width ?? 0) * 2 + 6 - (grid?.width ?? 0)),
      ).toBeLessThan(1);
      for (const button of await card.locator("button").all()) {
        const box = await button.boundingBox();
        expect(box?.x).toBeGreaterThanOrEqual(bounds?.x ?? 0);
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
          (bounds?.x ?? 0) + (bounds?.width ?? 0),
        );
      }
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `/tmp/guitar-mobile-${width}.png`,
      fullPage: false,
    });
  }
  await page
    .locator(".cs-chord")
    .first()
    .getByRole("button", { name: "B bass for G", exact: true })
    .tap();
  await expect(
    page
      .locator(".cs-chord")
      .first()
      .getByRole("button", { name: "B bass for G", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await context.close();
});

test("heading key selector persists key and offers all chords", async ({
  page,
}) => {
  await page.goto("/music/chords?view=reference");
  await expect(page.locator(".chord-sheet")).toHaveAttribute(
    "data-preferences-ready",
    "true",
  );
  const key = page.getByRole("combobox", { name: "Key", exact: true });
  await key.selectOption("major:C");
  await expect(page.locator(".cs-chord h3").first()).toHaveText("C");
  await page.reload();
  await expect(key).toHaveValue("major:C");
  await key.selectOption("all");
  await expect(
    page.getByRole("navigation", { name: "Jump to chord family" }),
  ).toBeVisible();
  await key.selectOption("natural-minor:C#");
  await expect(page.locator(".cs-section-heading").first()).toContainText(
    "C♯ minor",
  );
});

test("default chart follows the reference and retains alternate fingers", async ({
  page,
}) => {
  await page.goto("/music/chords/");
  const select = page.locator(".cs-title select").first();
  const cards = page.locator(".cs-chart .cs-chord");
  const names =
    "C C7 Am Am7 G G7 F F7 F7 Em Em Em7 D D7 Dm Dm7 A A7 Gm Gm7 Gm7 E E E7 B B7 Bm Bm7 B♭ B♭7 F♯m Cm G♯m C♯m".split(
      " ",
    );
  for (const id of [
    "guitar-eadgbe",
    "baritone-dgbe",
    "piano",
    "ukulele-gcea",
  ]) {
    await select.selectOption(id);
    await expect(cards.locator("h3")).toHaveText(names);
    await expect(
      cards.locator(id === "piano" ? ".ca-piano" : ".ca-uke-diagram"),
    ).toHaveCount(34);
    for (const width of [393, 1280]) {
      await page.setViewportSize({ width, height: 852 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.screenshot({ path: `/tmp/chart-${id}-${width}.png` });
    }
  }
  await expect(cards.nth(19).locator("title")).toContainText(
    "Fingers none, 3, 1, 2",
  );
  await expect(cards.nth(20).locator(".ca-barre")).toHaveCount(1);
  await cards.nth(13).locator(".vw-diagram").click();
  await expect(
    page.locator(".cd-selected .ca-uke-diagram title"),
  ).toContainText("frets 2, open, 2, open. Fingers 1, none, 2, none");
});
