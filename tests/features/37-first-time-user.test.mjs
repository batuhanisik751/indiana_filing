// Feature: what a review of the tool by first-time users found (2026-12-04). Four people with no court experience
// (sued over a debt, starting a case without the fee, can't make a hearing, small claims papers) used the live site.
// What the tool now says about the law comes only from the official instructions and the courts' and Indiana Legal
// Help's pages, with each source named.
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { fresh, close, reset, pick, walk, inject, step, answer } from "../lib.mjs";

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

describe("Continuance: not having spoken to the other party yet, and the proof the instructions ask for", () => {
  // Item 6 of the form says you spoke to the other party on a date, and whether they agreed. Someone who hadn't yet
  // had no honest answer, and the instructions' line about proof was only in Before you start.
  test("the reason question quotes the instructions on a good reason shown by proof, like a written statement", async () => {
    await reset(p); await pick(p, "continuance"); await walk(p, "reason");
    assert.match(await p.textContent("#qhelp"), /Indiana Legal Help's instructions say you can ask for a continuance "if you have a good reason, which you need to show by giving proof, like a written statement," that these forms give you the place to provide the written statement/);
  });
  test("before the date, it asks whether you've spoken to them, quoting item 6", async () => {
    await walk(p, "spokeYet");
    assert.equal(await p.textContent("#q"), "Have you spoken to the other party about filing this continuance?");
    assert.match(await p.textContent("#qhelp"), /Item 6 of the form says: "I spoke to the other party involved in this case about filing this continuance with the court on" a date, and then asks whether they agreed\. It has no choice for not having spoken to them\./);
    assert.equal(await p.textContent("#qneed"), "If you skip this, the next questions ask when you spoke and whether they agreed.");
  });
  test("Not yet skips the date and the agreement, and the summary says why item 6 is blank", async () => {
    await answer(p, "no");
    assert.ok(!["spokeDate", "otherAgreed"].includes(await step(p)), await step(p));
    await inject(p, "continuance", { spokeYet: "no", spokeDate: "", otherAgreed: "" });
    const flags = await p.evaluate(() => runChecks().filter(f => /^(spokeYet|spokeDate|otherAgreed)$/.test(f.fix) || /spoke|agree/i.test(f.title)).map(f => `${f.level}|${f.title}|${f.why}`));
    assert.deepEqual(flags, ["check|Spoke to the other party|You said you haven't spoken to the other party yet. Item 6 of this sworn form says you spoke to them about filing this continuance on a date, and whether they agreed, so it will be blank. If you can't reach them, you can ask free legal help."]);
  });
  test("edge: Yes, or skipping it, asks the date and whether they agreed, as before", async () => {
    for (const v of ["yes", ""]) {
      await inject(p, "continuance", { spokeYet: v, spokeDate: "", otherAgreed: "" });
      const ids = await p.evaluate(() => visible().map(s => s.id));
      assert.ok(ids.includes("spokeDate") && ids.includes("otherAgreed"), v || "skipped");
      assert.equal((await p.evaluate(() => runChecks().filter(f => f.fix === "spokeYet").length)), 0);
    }
  });
});
