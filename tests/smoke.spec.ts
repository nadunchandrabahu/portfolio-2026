import { expect, test } from "@playwright/test";

const SECTIONS = ["hero", "projects", "about", "hands-on", "skills", "experience", "education", "contact"];

test.describe("home page", () => {
  test("loads with title, one h1, every section and no console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/Nadun Chandrabahu/);
    await expect(page.locator("h1")).toHaveCount(1);
    for (const id of SECTIONS) {
      await expect(page.locator(`section#${id}`)).toHaveCount(1);
    }
    await expect(page.locator("[data-project-id]")).toHaveCount(7);
    expect(errors).toEqual([]);
  });

  test("production hides placeholders and never shows a phone number", async ({ page }) => {
    await page.goto("/");
    const text = await page.locator("body").innerText();
    expect(text).not.toContain("TODO");
    expect(text).not.toMatch(/\+?61\s?4\d{2}|04\d{2}\s?\d{3}\s?\d{3}/);
  });

  test("has no horizontal scroll", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("skip link is the first tab stop and targets main", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toHaveAttribute("href", "#main");
  });

  test("assembles the email address in the browser", async ({ page }) => {
    await page.goto("/");
    const html = await (await page.request.get("/")).text();
    expect(html).not.toMatch(/nadun\.c\.97@gmail\.com/);
    await expect(page.locator('a[href^="mailto:"]').first()).toHaveAttribute(
      "href",
      "mailto:nadun.c.97@gmail.com",
    );
  });
});

test.describe("3D gearbox", () => {
  test("starts on its own and only ever talks to this origin", async ({ page, baseURL }) => {
    const origin = new URL(baseURL ?? "http://localhost").origin;
    const external: string[] = [];
    page.on("request", (request) => {
      const url = request.url();
      if (!url.startsWith(origin) && !url.startsWith("data:") && !url.startsWith("blob:")) {
        external.push(url);
      }
    });
    await page.goto("/");
    // Either the canvas appears or, with no WebGL in this browser, the poster.
    await expect(page.locator('.gearbox-stage canvas, #hero img[src*="gearbox-poster"]')).toHaveCount(1, {
      timeout: 15_000,
    });
    await page.waitForTimeout(3000);
    expect(external).toEqual([]);
  });

  test("shows the poster when the browser has no WebGL", async ({ page }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto("/");
    await expect(page.locator('#hero img[src*="gearbox-poster"]')).toBeVisible();
    await expect(page.locator(".gearbox-stage")).toHaveCount(0);
  });
});

test.describe("scroll film", () => {
  test("follows the page from scene to scene", async ({ page }) => {
    await page.goto("/");
    const started = await page
      .locator(".gearbox-stage canvas")
      .waitFor({ state: "attached", timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!started, "no WebGL in this browser");

    const html = page.locator("html");
    await expect(html).toHaveAttribute("data-gearbox-stage", "hero", { timeout: 15_000 });
    for (const [selector, scene] of [
      ['[data-shot="project-grow365"]', "projects"],
      ['[data-shot="part-ai"]', "about"],
      ['[data-shot="hands-on"]', "hands-on"],
      ['[data-shot="finale"]', "contact"],
      ['[data-shot="hero"]', "hero"],
    ] as const) {
      await page.locator(selector).evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
      await expect(html).toHaveAttribute("data-gearbox-stage", scene, { timeout: 10_000 });
    }
  });
});

test.describe("projects", () => {
  test("Grow365 links to its website, both app stores and the public write-up", async ({ page }) => {
    await page.goto("/");
    const entry = page.locator('[data-project-id="grow365"]');
    await expect(entry.getByRole("link", { name: /App Store/ })).toHaveAttribute(
      "href",
      "https://apps.apple.com/us/app/grow365/id6849816785",
    );
    await expect(entry.getByRole("link", { name: /Google Play/ })).toHaveAttribute(
      "href",
      "https://play.google.com/store/apps/details?id=net.grow365.app",
    );
    await expect(entry.getByRole("link", { name: /Live site/ })).toHaveAttribute("href", "https://grow365.net");
    // The documentation repo, never the private source repo.
    await expect(entry.getByRole("link", { name: /GitHub/ })).toHaveAttribute(
      "href",
      "https://github.com/nadunchandrabahu/Grow365-Public",
    );
  });
});

test.describe("security and SEO", () => {
  test("sends the security headers", async ({ request }) => {
    const headers = (await request.get("/")).headers();
    const csp = headers["content-security-policy"] ?? "";
    for (const directive of [
      "default-src 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "connect-src 'self'",
    ]) {
      expect(csp).toContain(directive);
    }
    expect(csp).not.toContain("unsafe-eval");
    expect(headers["strict-transport-security"]).toContain("max-age=63072000");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["cross-origin-opener-policy"]).toBe("same-origin");
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("robots keeps crawlers off the API, and the sitemap lists the page", async ({ request }) => {
    expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /api/");
    expect(await (await request.get("/sitemap.xml")).text()).toContain("<loc>");
  });

  test("has a share image and Person structured data", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
    expect(ld).toMatchObject({ "@type": "Person", name: "Nadun Chandrabahu" });
  });
});

test.describe("chat", () => {
  test("the route only takes same-origin POSTs", async ({ request }) => {
    expect((await request.get("/api/chat")).status()).toBe(405);
    const noOrigin = await request.post("/api/chat", {
      data: { sessionId: "4f8e2b1a-3c5d-4e6f-8a9b-0c1d2e3f4a5b", message: "hi" },
    });
    expect(noOrigin.status()).toBe(403);
  });

  test("the knowledge file is public site content only", async ({ request }) => {
    const res = await request.get("/knowledge.md");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/markdown");
    const text = await res.text();
    expect(text).toContain("Field Shift");
    expect(text).not.toMatch(/TODO|Certificate slot/);
  });

  test("a suggestion chip gets a mock reply that moves the gearbox", async ({ page, isMobile }) => {
    await page.goto("/");
    const ask = isMobile
      ? page.getByRole("button", { name: "Digital twin" }).last()
      : page.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "Digital twin" });
    await ask.click();

    const dialog = page.getByRole("dialog", { name: "Digital Nadun" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("Your question")).toBeFocused();

    await dialog.getByRole("button", { name: "Take the gearbox apart" }).click();
    // The reply (not the screen-reader announcement, which repeats it).
    await expect(dialog.locator("p", { hasText: "Here it is in exploded view." }).first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(dialog.getByText("→ focus: overview · explode: 1 · spin: 8 rpm")).toBeVisible();
    // The chat now drives the gearbox, and says so.
    await expect(page.getByRole("button", { name: "Release" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(ask).toBeFocused();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("keeps the gearbox static in the hero, shows content at once, animates nothing", async ({ page }) => {
    await page.goto("/");
    await page.mouse.move(200, 200);
    await page.mouse.move(400, 300);
    await page.waitForTimeout(3000);

    // No scroll film: the still belongs to the hero and scrolls away with it.
    await expect(page.locator("html")).not.toHaveAttribute("data-gearbox-stage", /.*/);
    await expect(page.locator("body > .gearbox-stage")).toHaveCount(0);

    for (let y = 0; y < 24000; y += 1500) {
      await page.evaluate((v) => window.scrollTo(0, v), y);
    }

    // Nothing left running (breathing lamp, ticks, title reveal).
    await page.waitForTimeout(300);
    const running = await page.evaluate(
      // The scroll progress line only moves with the page, so it doesn't count.
      () => document.getAnimations().filter((a) => a.playState === "running" && a.timeline === document.timeline).length,
    );
    expect(running).toBe(0);
  });
});

test.describe("in-page navigation", () => {
  test("nav links land exactly on their section", async ({ page, viewport }) => {
    const phone = (viewport?.width ?? 0) < 1024;
    await page.goto("/");
    const padding = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop));
    for (const id of ["contact", "experience", "about", "education"]) {
      if (phone) {
        await page.getByRole("button", { name: "Open menu" }).click();
        await page.locator("#site-menu").locator(`a[href="#${id}"]`).click();
      } else {
        await page.getByRole("navigation", { name: "Primary" }).locator(`a[href="#${id}"]`).first().click();
      }
      const onTarget = () =>
        page.evaluate(
          ([i, pad]) => Math.abs(document.getElementById(i)!.getBoundingClientRect().top - pad) <= 4,
          [id, padding] as const,
        );
      await expect.poll(onTarget, { timeout: 10_000 }).toBe(true);
      // ...and it stays there once everything has settled.
      await page.waitForTimeout(1200);
      expect(await onTarget()).toBe(true);
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
    }
  });
});

test.describe("lights and rain", () => {
  test("toggle independently from the header and are remembered", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    const lights = page.getByRole("button", { name: "Lights", exact: true });
    const rain = page.getByRole("button", { name: "Rain", exact: true });
    await expect(lights).toHaveAttribute("aria-pressed", "false");
    await lights.click();
    await rain.click();
    await expect(html).toHaveAttribute("data-light", "on");
    await expect(html).toHaveAttribute("data-rain", "on");
    await page.reload();
    await expect(html).toHaveAttribute("data-light", "on");
    await expect(html).toHaveAttribute("data-rain", "on");
    await expect(lights).toHaveAttribute("aria-pressed", "true");
    await lights.click();
    await expect(html).not.toHaveAttribute("data-light");
    await expect(html).toHaveAttribute("data-rain", "on");
    await rain.click();
    await expect(html).not.toHaveAttribute("data-rain");
  });
});

test.describe("mobile menu", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) >= 1024, "desktop shows inline links");

  test("opens, navigates and closes", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    const menu = page.locator("#site-menu");
    await expect(menu).toBeVisible();
    await menu.getByRole("link", { name: /Experience/ }).click();
    await expect(menu).toBeHidden();
    await expect(page).toHaveURL(/#experience$/);
  });

  test("closes with Escape", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.locator("#site-menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#site-menu")).toBeHidden();
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("all section content is visible", async ({ page }) => {
    await page.goto("/");
    for (const id of SECTIONS) {
      const section = page.locator(`section#${id}`);
      await section.scrollIntoViewIfNeeded();
      await expect(section.locator("h1, h2").first()).toBeVisible();
    }
  });
});
