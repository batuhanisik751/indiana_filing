// Feature: what a review of the tool by first-time users found (2026-12-04). Four people with no court experience
// (sued over a debt, starting a case without the fee, can't make a hearing, small claims papers) used the live site.
// What the tool now says about the law comes only from the official instructions and the courts' and Indiana Legal
// Help's pages, with each source named.
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { fresh, close, reset, pick, walk, inject, step } from "../lib.mjs";

let p;
before(async () => { p = await fresh({ viewport: { width: 1280, height: 800 } }); });
after(close);
const nextStep = (title) => p.evaluate(t => nextSteps(sitKey, visibleAnswers()).find(x => x.title === t), title);

describe("Starting a case: the forms that start it are named, and there's a way in from the first screen", () => {
  test("the first screen has a card for starting a case without the fee, and it opens the fee waiver", async () => {
    await reset(p);
    const card = p.locator("#startCase");
    assert.equal(await card.isVisible(), true, "among the first choices, not behind My situation is different");
    assert.match(await card.textContent(), /I'm starting a case and can't afford the filing fee/);
    assert.match(await card.textContent(), /like a small claims Notice of Claim, come from the clerk's office/);
    await card.click();
    assert.equal(await p.evaluate(() => sitKey), "feewaiver");
  });
  test("the first question says this tool fills only the fee waiver, and names the Notice of Claim, with its source", async () => {
    assert.equal(await step(p), "county");
    assert.match(await p.textContent("#qhelp"), /^This tool fills only the fee waiver forms, which you file with the forms that start your case\. For a small claims case, the Small Claims Manual says that's a Notice of Claim, available from the clerk's office without charge\./);
  });
  test("What to do next starts with getting the forms that start the case, naming the Notice of Claim, with sources", async () => {
    await inject(p, "feewaiver");
    const titles = await p.evaluate(() => nextSteps(sitKey, visibleAnswers()).map(x => x.title));
    assert.ok(titles.indexOf("Get the forms that start your case") === titles.indexOf("File these with the forms that start your case") - 1, titles.join(" / "));
    const s = await nextStep("Get the forms that start your case");
    assert.equal(s.short, "Besides the fee waiver, you need the forms that start your case, which this tool doesn't fill. For small claims, the Small Claims Manual says the case starts with a Notice of Claim form, free from the clerk's office.");
    assert.match(s.body, /^This tool fills only the fee waiver forms, which you file with the forms that start your case\. For a small claims case, the Indiana courts' Small Claims Manual says/);
    assert.deepEqual(s.links.map(l => l.href), ["https://www.in.gov/courts/files/small-claims-manual.pdf", "https://indianalegalhelp.org/info/"]);
  });
  test("edge: only on the fee waiver", async () => {
    for (const form of ["respond", "appearance", "continuance"]) {
      await inject(p, form);
      assert.equal(await nextStep("Get the forms that start your case"), undefined, form);
    }
  });
});

describe("\"My situation is different\" shows what it opened", () => {
  test("on a computer, the choices it opens are brought into view", async () => {
    await reset(p);
    // As the review found it: the button at the bottom of the window, so what it opens starts below the window.
    await p.evaluate(() => window.scrollBy(0, document.getElementById("moreToggle").getBoundingClientRect().bottom - window.innerHeight + 8));
    const before = await p.evaluate(() => document.getElementById("moreToggle").getBoundingClientRect().bottom);
    assert.ok(before > 700 && before <= 800, `the button sits at the bottom (${before}px)`);
    await p.click("#moreToggle");
    const top = await p.evaluate(() => document.getElementById("moreTitle").getBoundingClientRect().top);
    assert.ok(top >= -1 && top < 800 - 120, `the choices' heading is in view (at ${top}px)`); // -1: sub-pixel rounding
  });
  test("edge: when the choices open already in view, the page doesn't move", async () => {
    const q = await fresh({ viewport: { width: 1280, height: 2400 } });
    await q.click("#moreToggle");
    assert.equal(await q.evaluate(() => window.scrollY), 0);
    await q.context().close();
  });
});
