import { expect, test, type Page } from "@playwright/test";

const first = (page: Page) => page.getByRole("combobox", { name: "First ETF" });
const second = (page: Page) => page.getByRole("combobox", { name: "Second ETF" });
const compare = (page: Page) => page.getByRole("button", { name: "Compare", exact: true });
// Next.js keeps an alert of its own on the page.
const problem = (page: Page) => page.locator("form").getByRole("alert");

async function fill(page: Page, a: string, b: string) {
  await first(page).fill(a);
  await second(page).fill(b);
  await compare(page).click();
}

// Each test counts as its own visitor, so they don't share the request limit.
test.beforeEach(async ({ page }, info) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": info.testId });
});

test.describe("a successful comparison", () => {
  test("shows the score, moves focus to it and gets its own address", async ({ page }) => {
    await page.goto("/");
    await fill(page, "voo", "vti");

    const heading = page.getByRole("heading", { name: "VOO and VTI", exact: true });
    await expect(heading).toBeFocused();
    await expect(heading).toBeInViewport();
    await expect(page).toHaveURL("/compare/voo-vti");
    await expect(page).toHaveTitle(/^VOO vs VTI: \d+\.\d% overlap$/);
    // The number on the page is the one in the title.
    const score = (await page.title()).match(/[\d.]+%/)![0];
    await expect(page.getByText(`${score} overlap`, { exact: true })).toBeAttached();
    await expect(page.getByText("It is not financial advice.")).toBeVisible();
  });

  test("runs from an example pair", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "ARKK vs SPY" }).click();
    await expect(page.getByRole("heading", { name: "ARKK and SPY", exact: true })).toBeFocused();
  });

  test("goes back and forward between comparisons", async ({ page }) => {
    await page.goto("/");
    await fill(page, "VOO", "VTI");
    await expect(page).toHaveURL("/compare/voo-vti");
    await fill(page, "SCHD", "QQQ");
    await expect(page).toHaveURL("/compare/schd-qqq");
    await page.goBack();
    await expect(page.getByRole("heading", { name: "VOO and VTI", exact: true })).toBeVisible();
    await expect(first(page)).toHaveValue("VOO");
    await page.goForward();
    await expect(page.getByRole("heading", { name: "SCHD and QQQ", exact: true })).toBeVisible();
  });

  test("finds one company among all the shared holdings", async ({ page }) => {
    await page.goto("/compare/voo-vti");
    const list = page.getByRole("group", { name: "Shared holdings" });
    await expect(list.locator("tbody tr")).toHaveCount(10);
    await page.getByRole("button", { name: /^Show all \d+$/ }).click();
    expect(await list.locator("tbody tr").count()).toBeGreaterThan(400);
    await page.getByRole("searchbox", { name: "Search shared holdings" }).fill("coca");
    await expect(list.locator("tbody tr").first()).toContainText("Coca-Cola");
  });
});

test("a very large pair loads the rest of its holdings on request", async ({ page }) => {
  await page.goto("/compare/vt-vxus");
  await expect(page.getByText(/^Showing 10 of \d,\d{3}$/)).toBeVisible();
  await page.route("**/api/overlap", (route) => route.abort());
  await page.getByRole("button", { name: "Show 1,000 more" }).click();
  await expect(page.getByText(/Couldn't reach the server/)).toBeVisible();

  await page.unroute("**/api/overlap");
  const list = page.getByRole("group", { name: "Shared holdings" });
  await page.getByRole("searchbox", { name: "Search shared holdings" }).fill("geberit");
  await expect(list.locator("tbody tr")).toHaveCount(1);
  await expect(page.getByText(/Couldn't reach the server/)).toHaveCount(0);
});

test.describe("searching for a fund", () => {
  test("works by name with the keyboard alone", async ({ page }) => {
    await page.goto("/");
    await first(page).focus();
    await page.keyboard.type("vanguard total stock");
    await expect(page.getByRole("option", { name: /^VTI/ })).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Enter");
    await expect(first(page)).toHaveValue("VTI");

    await page.keyboard.press("Tab");
    await page.keyboard.type("qq");
    await expect(page.getByRole("option").first()).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(second(page)).toHaveValue("QQQ");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/compare/vti-qqq");
  });

  test("works by choosing from the list", async ({ page }) => {
    await page.goto("/");
    await second(page).click();
    await second(page).pressSequentially("s&p 500");
    await page.getByRole("option", { name: /^SPY / }).click();
    await expect(second(page)).toHaveValue("SPY");
  });
});

test.describe("an invalid ticker", () => {
  for (const [ticker, message] of [
    ["XEQT.TO", /trades in Canada/],
    ["some made up fund", /Choose a fund from the list/],
    ["AAPL", /the ticker for Apple, which isn't an ETF/],
    ["ZZZZ", /couldn't find ZZZZ/],
    ["BND", /holds mostly bonds/],
    ["TQQQ", /plus contracts, such as swaps and futures.*misleading/],
  ] as const) {
    test(`explains ${ticker}`, async ({ page }) => {
      await page.goto("/");
      await first(page).fill(ticker);
      await second(page).fill("SPY");
      await expect(page.getByRole("heading", { name: "SPY and VUG" })).toBeVisible();
      await compare(page).click();
      await expect(problem(page)).toHaveText(message);
      await expect(problem(page)).toBeInViewport({ ratio: 1 });
      await expect(page).toHaveURL("/");
      // The example would look like the answer.
      await expect(page.getByRole("heading", { name: "SPY and VUG" })).toBeHidden();
    });
  }

  test("is explained when it comes from a link", async ({ page }) => {
    await page.goto("/compare/xeqt.to-spy");
    await expect(problem(page)).toHaveText(/trades in Canada/);
    await expect(page.getByRole("heading", { name: "SPY and VUG" })).toBeHidden();
  });

  test("gives a clear page for an address that isn't a pair", async ({ page }) => {
    const response = await page.goto("/compare/nonsense");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "This page doesn't exist." })).toBeVisible();
  });
});

test.describe("when the server fails", () => {
  test("says so, shows no score for the pair, and works on the next try", async ({ page }) => {
    await page.goto("/");
    await page.route("**/api/overlap", (route) => route.abort());
    await fill(page, "VOO", "VTI");
    await expect(problem(page)).toHaveText(/Couldn't reach the server/);
    await expect(page.getByRole("heading", { name: "VOO and VTI", exact: true })).toHaveCount(0);

    await page.unroute("**/api/overlap");
    await compare(page).click();
    await expect(page.getByRole("heading", { name: "VOO and VTI", exact: true })).toBeVisible();
    await expect(problem(page)).toHaveCount(0);
  });

  test("passes on the server's own explanation", async ({ page }) => {
    await page.goto("/");
    await page.route("**/api/overlap", (route) =>
      route.fulfill({ status: 500, json: { error: "Something went wrong on our side." } })
    );
    await fill(page, "VOO", "VTI");
    await expect(problem(page)).toHaveText("Something went wrong on our side.");
  });

  test("still compares typed tickers when the fund list won't load", async ({ page }) => {
    await page.route("**/api/funds", (route) => route.abort());
    await page.goto("/");
    await fill(page, "VOO", "VTI");
    await expect(page).toHaveURL("/compare/voo-vti");
  });
});

test.describe("before the page's scripts load", () => {
  test.use({ javaScriptEnabled: false });

  test("a shared link already shows the real score", async ({ page }) => {
    await page.goto("/compare/voo-vti");
    const score = (await page.title()).match(/[\d.]+%/)![0];
    expect(score).not.toBe("0.0%");
    await expect(page.getByRole("region", { name: "VOO and VTI overlap", exact: true })).toContainText(score);
  });

  test("the form still compares", async ({ page }) => {
    await page.goto("/");
    await fill(page, "VOO", "VTI");
    await expect(page).toHaveURL("/compare/voo-vti");
  });
});

test("a shared link has a picture, and a title and description of its own", async ({ page, request }) => {
  await page.goto("/compare/schd-qqq");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /^SCHD vs QQQ: /);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /same stocks/);
  const picture = await page.locator('meta[property="og:image"]').getAttribute("content");
  const response = await request.get(new URL(picture!).pathname);
  expect(response.headers()["content-type"]).toBe("image/png");
});

test("hides the industry chart when too many companies have no known industry", async ({ page }) => {
  await page.goto("/compare/vt-vxus");
  await expect(page.getByText(/don't know the industry for 24% of VT and 65% of VXUS/)).toBeVisible();
  await expect(page.getByRole("group", { name: "Order industries by" })).toHaveCount(0);
});

test("search engines get a sitemap of working comparisons", async ({ request }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain("/sitemap.xml");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/compare/voo-vti</loc>");
});

test("respects reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "VOO vs VTI" }).click();
  await expect(page.getByRole("heading", { name: "VOO and VTI", exact: true })).toBeInViewport();
  await expect(page.getByRole("button", { name: /background motion/ })).toBeHidden();
});

test("nothing is cut off on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/compare/voo-vti");
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(extra).toBeLessThanOrEqual(0);
});
