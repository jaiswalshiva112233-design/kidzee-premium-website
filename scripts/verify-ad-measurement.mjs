import assert from "node:assert/strict";
import { createHash } from "node:crypto";

// The fixture exists only in the isolated CI build. Never load real Google
// scripts or contact WhatsApp. Test the actual component and server response.
export async function verifyAdMeasurement(browser, origin, results) {
  assert.equal(origin, "http://127.0.0.1:3100");
  for (const scenario of ["granted", "denied", "withdrawn", "staff"]) {
    const allowed = scenario !== "denied";
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      userAgent: scenario === "staff" ? "HeadlessChrome" : "Mozilla/5.0 Chrome/132.0 Safari/537.36",
      serviceWorkers: "block",
    });
    try {
      await context.route("**/*", route => {
        if (new URL(route.request().url()).origin !== origin) return route.abort();
        return route.continue();
      });
      const page = await context.newPage();
      await page.addInitScript(marketing => {
        localStorage.setItem("kidzee-cookie-consent-v1", JSON.stringify({
          version: 1, analytics: false, marketing, decidedAt: new Date().toISOString(),
        }));
        window.fixtureEvents = [];
        window.addEventListener("kidzee:website-event", e => window.fixtureEvents.push(e.detail));
        document.addEventListener("click", e => {
          if (e.target.closest('a[href^="https://wa.me/"]')) e.preventDefault();
        });
      }, allowed);
      const status = page.waitForResponse(r => r.url().endsWith("/api/website/internal-status"));
      await page.goto(origin + "/website-browser-media-check?campaignReviews=tracking", { waitUntil: "networkidle" });
      assert.equal((await (await status).json()).excluded, scenario === "staff");
      if (scenario !== "staff") {
        await page.waitForFunction(() => window.dataLayer?.some(c => c[0] === "config" && c[1] === "AW-123456"));
      }
      const commands = () => page.evaluate(() => (window.dataLayer || [])
        .filter(c => c[0] === "event").map(c => [c[1], c[2]]));
      const phone = "900000008" + ["granted", "denied", "withdrawn", "staff"].indexOf(scenario);
      await page.locator("#parentName").fill("Fixture Parent");
      await page.locator("#phone").fill(phone);
      if (scenario === "withdrawn") {
        await page.route("**/api/website/enquiry", async route => {
          const response = await route.fetch();
          await page.evaluate(() => localStorage.removeItem("kidzee-cookie-consent-v1"));
          await route.fulfill({ response });
        });
      }
      const saved = page.waitForResponse(r => r.url().endsWith("/api/website/enquiry"));
      await page.locator('form button[type="submit"]').click();
      const response = await saved;
      assert.ok(response.ok(), "Isolated enquiry failed in " + scenario);
      const receipt = await response.json();
      assert.equal(receipt.canMeasure, scenario !== "staff");
      const hash = createHash("sha256").update("+91" + phone).digest("hex");
      assert.equal(receipt.parentPhoneDigest, allowed && scenario !== "staff" ? hash : undefined);
      await page.getByRole("link", { name: "Continue on WhatsApp" }).click();
      const beforeChat = await commands();
      assert.deepEqual(beforeChat.map(([name]) => name), scenario === "granted"
        ? ["form_submit", "conversion"] : scenario === "denied" ? ["conversion"] : []);
      if (scenario === "granted") {
        assert.equal(beforeChat[0][1].send_to, "AW-123456");
        assert.equal(beforeChat[1][1].send_to, "AW-123456/fixtureLead");
        assert.equal(beforeChat[1][1].transaction_id, receipt.enquiryNumber);
        for (const [, payload] of beforeChat) assert.deepEqual(payload.user_data, { sha256_phone_number: hash });
      } else {
        assert.ok(!JSON.stringify(beforeChat).includes(hash));
        assert.ok(!JSON.stringify(beforeChat).includes(receipt.enquiryNumber));
      }
      const shared = await page.evaluate(() => JSON.stringify(window.fixtureEvents));
      for (const value of [hash, phone, "Fixture Parent", "Fixture%20Parent"]) {
        assert.ok(!shared.includes(value));
      }
      assert.ok(!JSON.stringify(beforeChat).includes(phone));
      await page.locator("#fixture-chat").click();
      await page.locator("#fixture-chat").click();
      const extra = (await commands()).slice(beforeChat.length);
      assert.deepEqual(extra.map(([, payload]) => payload.send_to),
        scenario === "granted" ? ["AW-123456/fixtureWhatsApp"] : []);
      assert.ok(!JSON.stringify(extra).includes(hash));
      results.push({ scenario, conversionIsolation: "pass" });
    } finally {
      await context.close();
    }
  }
}
