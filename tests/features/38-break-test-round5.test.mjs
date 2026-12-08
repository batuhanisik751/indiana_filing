// Break-test round 5 (BT111-BT154): problems seven testers and three writing reviews found on the live site at da594d9,
// fixed most important first.
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { fresh, close, inject, editHere, fieldRows } from "../lib.mjs";

let p;
before(async () => { p = await fresh(); });
after(close);
const row = async (q, label) => ((await fieldRows(q)).find(([l]) => l === label || l.startsWith(`${label} (`)) || [])[1];
const ready = q => q.waitForFunction(() => pdfState.result && !pdfState.busy, null, { timeout: 120000 });
// Opens page n of the filled form large, from "Show the pages" on the summary.
async function openPage(q, n) {
  await ready(q);
  await q.evaluate(() => { const d = document.querySelector('details[data-more="preview"]'); if (d) d.open = true; });
  await q.waitForSelector(`#preview [data-page="${n}"]`, { timeout: 60000 });
  await q.click(`#preview [data-page="${n}"]`);
  await q.waitForSelector("dialog.pageview .pvpage canvas", { timeout: 60000 });
}

describe("BT142. With Per week chosen and no hours yet, the boxes to fill them in say per week", () => {
  // Labeled "Hours per month", 160 typed as a month's hours was stored as 160 a week: the sworn motion printed 693.33
  // hours and $8,666.67 of wages instead of $2,000.
  const WEEK = { incomeKinds: "wages", expenseKinds: "none", payType: "hourly", hourlyRate: "12.50", hoursPeriod: "week", monthlyHours: "" };
  const WEEK_ROW = "Hours per week (changed into hours per month for the form)";
  test("the summary's row and its box say per week, and 40 typed there is 40 a week", async () => {
    await inject(p, "feewaiver", WEEK);
    assert.equal(await row(p, "Hours per month"), undefined);
    assert.equal(await row(p, "Hours per week"), "");
    await editHere(p, "monthlyHours");
    assert.equal(await p.getAttribute("#inEdit", "aria-label"), `${WEEK_ROW} (Verified Motion for Fee Waiver)`);
    await p.fill("#inEdit", "40");
    await p.click("#ieSave");
    assert.equal(await row(p, "Hours per month (worked out from hours per week)"), "173.33 (40 a week)");
    assert.equal(await row(p, "Wages per month (worked out for you)"), "$2,166.67");
  });
  test("the blank on the page says per week too", async () => {
    await inject(p, "feewaiver", WEEK);
    await openPage(p, 3);
    const spot = p.locator('dialog.pageview .pvspot[data-id="monthlyHours"]');
    assert.equal(await spot.count(), 1);
    assert.match(await spot.getAttribute("aria-label"), /^Change: Hours per week \(changed into hours per month for the form\)/);
    await spot.click();
    assert.equal(await p.textContent("#pvEditTitle"), WEEK_ROW);
    await p.keyboard.press("Escape");
  });
  test("edge: marked \"I'm not sure\", the hours say per week as well; per month and skipped still say per month", async () => {
    await inject(p, "feewaiver", WEEK, { monthlyHours: true });
    assert.equal(await row(p, "Hours per week"), "");
    await inject(p, "feewaiver", { ...WEEK, hoursPeriod: "month" });
    assert.equal(await row(p, "Hours per month"), "");
    await inject(p, "feewaiver", { ...WEEK, hoursPeriod: "" });
    assert.equal(await row(p, "Hours per month"), "");
  });
});
