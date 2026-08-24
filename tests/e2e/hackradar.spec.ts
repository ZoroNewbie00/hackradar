import { test, expect, type Page } from "@playwright/test";

const BASE = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

// ── Helpers ───────────────────────────────────────────────────
async function gotoAndWait(page: Page, path: string) {
  await page.goto(`${BASE}${path}`);
  await page.waitForLoadState("networkidle");
}

// ── Landing page ──────────────────────────────────────────────
test.describe("Landing Page", () => {
  test("renders hero headline and CTA", async ({ page }) => {
    await gotoAndWait(page, "/");
    await expect(page.getByText("Find Your Next Hackathon")).toBeVisible();
    await expect(page.getByRole("link", { name: /Browse All Events/i })).toBeVisible();
  });

  test("shows 4 stat counters", async ({ page }) => {
    await gotoAndWait(page, "/");
    await expect(page.getByText("Events Listed")).toBeVisible();
    await expect(page.getByText("Colleges")).toBeVisible();
    await expect(page.getByText("In Prizes")).toBeVisible();
    await expect(page.getByText("Updates")).toBeVisible();
  });

  test("genre strip shows all 8 genres", async ({ page }) => {
    await gotoAndWait(page, "/");
    const genres = ["Hackathon","Ideathon","Case Study","Datathon","Design Sprint","Build Sprint","Coding Contest","Open Innovation"];
    for (const g of genres) {
      await expect(page.getByText(g).first()).toBeVisible();
    }
  });

  test("search bar opens dropdown on input", async ({ page }) => {
    await gotoAndWait(page, "/");
    const input = page.getByPlaceholder(/Search hackathons/i);
    await input.fill("SPIT");
    await expect(page.getByText("HackSPIT")).toBeVisible({ timeout: 3000 });
  });

  test("clicking featured hackathon navigates to detail", async ({ page }) => {
    await gotoAndWait(page, "/");
    await page.getByText("View Details").first().click();
    await expect(page).toHaveURL(/\/hackathons\//);
  });
});

// ── Discovery page ────────────────────────────────────────────
test.describe("Discovery Page", () => {
  test("loads hackathon cards", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    const cards = page.locator("[data-testid='hackathon-card']");
    await expect(cards.first()).toBeVisible();
    expect(await cards.count()).toBeGreaterThan(0);
  });

  test("genre filter reduces results", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    const countBefore = await page.locator("[data-testid='hackathon-card']").count();

    // Click Ideathon filter
    await page.getByRole("checkbox", { name: /Ideathon/i }).click();
    await page.waitForTimeout(400); // debounce

    const countAfter = await page.locator("[data-testid='hackathon-card']").count();
    expect(countAfter).toBeLessThanOrEqual(countBefore);
  });

  test("city filter works", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    await page.getByText("Pune").first().click();
    await page.waitForTimeout(400);

    // All visible cards should be in Pune
    const cityBadges = page.locator("[data-testid='city-badge']");
    const count = await cityBadges.count();
    for (let i = 0; i < Math.min(count, 5); i++) {
      await expect(cityBadges.nth(i)).toContainText("Pune");
    }
  });

  test("free filter shows only free events", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    await page.getByLabel("Free Only").click();
    await page.waitForTimeout(400);

    const feeBadges = page.locator("[data-testid='fee-display']");
    const count = await feeBadges.count();
    for (let i = 0; i < Math.min(count, 5); i++) {
      await expect(feeBadges.nth(i)).toContainText("Free");
    }
  });

  test("clear filters restores full list", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    const initialCount = await page.locator("[data-testid='hackathon-card']").count();

    await page.getByLabel("Free Only").click();
    await page.waitForTimeout(300);
    await page.getByRole("button", { name: /Clear All/i }).click();
    await page.waitForTimeout(300);

    const finalCount = await page.locator("[data-testid='hackathon-card']").count();
    expect(finalCount).toBe(initialCount);
  });

  test("list view toggle switches layout", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    await page.getByRole("button", { name: /List view/i }).click();
    await expect(page.locator("[data-testid='hackathon-list-item']").first()).toBeVisible();
  });

  test("clicking card navigates to detail", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    await page.locator("[data-testid='hackathon-card']").first().click();
    await expect(page).toHaveURL(/\/hackathons\/.+/);
  });
});

// ── Detail page ───────────────────────────────────────────────
test.describe("Detail Page", () => {
  test("shows hackathon title and organizer", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    const firstCard = page.locator("[data-testid='hackathon-card']").first();
    const title = await firstCard.locator("h3").innerText();
    await firstCard.click();

    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  });

  test("register button opens external URL", async ({ page, context }) => {
    await gotoAndWait(page, "/hackathons/hackspit-2026");

    const [newPage] = await Promise.all([
      context.waitForEvent("page"),
      page.getByRole("link", { name: /Register Now/i }).first().click(),
    ]);

    expect(newPage.url()).toMatch(/^https:\/\//);
    await newPage.close();
  });

  test("shows round timeline", async ({ page }) => {
    await gotoAndWait(page, "/hackathons/hackspit-2026");
    await expect(page.getByText("Competition Rounds")).toBeVisible();
    await expect(page.getByText("Round 1")).toBeVisible();
  });

  test("countdown timer ticks", async ({ page }) => {
    await gotoAndWait(page, "/hackathons/hackspit-2026");
    const timer = page.locator("[data-testid='countdown-timer']").first();
    const t1 = await timer.innerText();
    await page.waitForTimeout(1200);
    const t2 = await timer.innerText();
    expect(t1).not.toBe(t2); // Timer should have changed
  });

  test("related events panel shows same-genre events", async ({ page }) => {
    await gotoAndWait(page, "/hackathons/hackspit-2026");
    await expect(page.getByText(/More Hackathons/i)).toBeVisible();
  });
});

// ── API routes ────────────────────────────────────────────────
test.describe("API routes", () => {
  test("GET /api/hackathons returns paginated list", async ({ request }) => {
    const res = await request.get(`${BASE}/api/hackathons`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty("data");
    expect(body).toHaveProperty("meta");
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.meta).toHaveProperty("total");
  });

  test("GET /api/hackathons with genre filter", async ({ request }) => {
    const res  = await request.get(`${BASE}/api/hackathons?genres=HACKATHON`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    body.data.forEach((h: { genre: string }) => {
      expect(h.genre).toBe("HACKATHON");
    });
  });

  test("GET /api/hackathons/[id] returns single hackathon", async ({ request }) => {
    const listRes  = await request.get(`${BASE}/api/hackathons?limit=1`);
    const listBody = await listRes.json();
    const id       = listBody.data[0].id;

    const res  = await request.get(`${BASE}/api/hackathons/${id}`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.data.id).toBe(id);
    expect(body.data).toHaveProperty("rounds");
  });

  test("GET /api/hackathons/[id] with invalid id returns 404", async ({ request }) => {
    const res = await request.get(`${BASE}/api/hackathons/does-not-exist-at-all`);
    expect(res.status()).toBe(404);
  });

  test("GET /api/search returns Meilisearch results", async ({ request }) => {
    const res  = await request.get(`${BASE}/api/search?q=SPIT`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toHaveProperty("hits");
    expect(Array.isArray(body.hits)).toBe(true);
  });

  test("GET /api/search with single-char query returns 400", async ({ request }) => {
    const res = await request.get(`${BASE}/api/search?q=S`);
    expect(res.status()).toBe(400);
  });

  test("GET /api/hackathons/featured returns array", async ({ request }) => {
    const res  = await request.get(`${BASE}/api/hackathons/featured`);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);
  });

  test("POST /api/notify with valid data returns 201", async ({ request }) => {
    const listRes  = await request.get(`${BASE}/api/hackathons?limit=1`);
    const listBody = await listRes.json();
    const hackId   = listBody.data[0].id;

    const res = await request.post(`${BASE}/api/notify`, {
      data: { hackathonId: hackId, email: "test@test.com" },
    });
    expect([201, 409]).toContain(res.status()); // 409 if already subscribed
  });

  test("POST /api/notify with invalid email returns 400", async ({ request }) => {
    const res = await request.post(`${BASE}/api/notify`, {
      data: { hackathonId: "h1", email: "not-an-email" },
    });
    expect(res.status()).toBe(400);
  });
});

// ── Accessibility checks ──────────────────────────────────────
test.describe("Accessibility", () => {
  test("all buttons have accessible labels", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    const buttons = await page.getByRole("button").all();
    for (const btn of buttons.slice(0, 10)) {
      const label = await btn.getAttribute("aria-label") ?? await btn.innerText();
      expect(label.trim().length).toBeGreaterThan(0);
    }
  });

  test("register links have rel=noopener noreferrer", async ({ page }) => {
    await gotoAndWait(page, "/hackathons");
    const links = await page.getByRole("link", { name: /Register/i }).all();
    for (const link of links.slice(0, 3)) {
      const rel = await link.getAttribute("rel");
      expect(rel).toContain("noopener");
      expect(rel).toContain("noreferrer");
    }
  });

  test("page has proper heading hierarchy", async ({ page }) => {
    await gotoAndWait(page, "/");
    const h1 = await page.getByRole("heading", { level: 1 }).count();
    expect(h1).toBe(1);
  });
});
