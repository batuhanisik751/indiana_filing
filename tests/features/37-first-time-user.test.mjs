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

describe("\"What fits\" screens: a short plain lead, the choices next, and the sources' full words under More", () => {
  // They read at grade 12 to 15 ("deemed at issue without responsive pleadings"), Appearance and Answer weren't
  // explained where they first appeared, and on a phone the choices were about two screens down.
  const result = async (kind, paper, canGo) => {
    await reset(p);
    await p.evaluate(([kind, paper, canGo]) => { triage = { kind, ...(paper ? { paper } : {}), ...(canGo ? { canGo } : {}) }; mode = "triage"; render(); }, [kind, paper, canGo]);
  };
  const lead = () => p.$$eval(".lead p", ps => ps.map(x => x.textContent));
  // Flesch-Kincaid grade, counting syllables by vowel groups (a silent final e doesn't count).
  const grade = text => {
    const sentences = text.split(/[.!?]+\s/).filter(Boolean).length, words = text.match(/[A-Za-z']+/g) || [];
    const syl = w => Math.max(1, (w.toLowerCase().replace(/e$/, "").match(/[aeiouy]+/g) || []).length);
    return 0.39 * (words.length / sentences) + 11.8 * (words.reduce((n, w) => n + syl(w), 0) / words.length) - 15.59;
  };
  test("small claims: two sentences first, saying who says each thing, and defining the Appearance", async () => {
    await result("smallclaims", null, "yes");
    assert.deepEqual(await lead(), [
      "Your case is in small claims court. The Small Claims Manual says a Notice of Claim orders you to appear in court on its date, and that if you don't, the plaintiff can ask for a default judgment: a decision for them.",
      "Indiana Legal Help says a written Answer usually isn't filed in small claims court. Indiana Legal Help's instructions call the Appearance the form that tells the court and the other party how to contact you.",
    ]);
  });
  test("the choices come before the sources' full words, which are closed under More, with every source still linked", async () => {
    const order = await p.evaluate(() => { const els = [...app.querySelectorAll(".lead, [data-start], details.more")]; return els.map(e => e.matches(".lead") ? "lead" : e.matches("[data-start]") ? "choice" : "more"); });
    assert.deepEqual(order.filter((x, i) => x !== order[i - 1]), ["lead", "choice", "more"]);
    const more = p.locator("details.more", { hasText: "What the sources say, in full" });
    assert.equal(await more.evaluate(d => d.open), false);
    assert.match(await more.textContent(), /deemed at issue without responsive pleadings/, "the rule's own words are still there");
    assert.ok((await more.locator("a").count()) >= 4);
  });
  test("edge: can't go on that date: the lead says the Verified Motion for Continuance asks for a new date", async () => {
    await result("smallclaims", null, "no");
    assert.equal((await lead())[2], "You said you can't go on that date. The Verified Motion for Continuance asks the court for a new date.");
  });
  test("a complaint: the twenty days, and what the Answer and the Appearance are, in the instructions' words", async () => {
    await result("debt", "complaint");
    assert.deepEqual(await lead(), [
      "A Complaint starts a lawsuit against you, Indiana Legal Help's Answer instructions say. They say you generally have twenty days to file your Answer once you've received it.",
      "In the Answer, they say, you tell the court which parts of the Complaint you agree with, disagree with, or aren't sure about. The Appearance tells the court and the other party how to contact you.",
    ]);
  });
  test("edge: the leads read far more plainly than the sources' full words did", async () => {
    for (const [kind, paper] of [["smallclaims", null], ["debt", "complaint"]]) {
      await result(kind, paper, "yes");
      const g = grade((await lead()).join(" ")), full = grade(await p.locator("details.more ul.facts").textContent());
      assert.ok(g < 10 && g < full - 2, `${kind}: lead grade ${g.toFixed(1)}, full text ${full.toFixed(1)}`);
    }
  });
  test("on a phone, the first choice is on the first screen", async () => {
    const q = await fresh({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    for (const [kind, paper] of [["smallclaims", null], ["debt", "complaint"]]) {
      await q.evaluate(([kind, paper]) => { triage = { kind, ...(paper ? { paper } : { canGo: "yes" }) }; mode = "triage"; render(); window.scrollTo(0, 0); }, [kind, paper]);
      const top = await q.evaluate(() => document.querySelector("[data-start]").getBoundingClientRect().top);
      assert.ok(top < 812 - 60, `${kind}: the first choice starts at ${Math.round(top)}px`);
    }
    await q.context().close();
  });
  test("the paper question says a Complaint may come with a Summons", async () => {
    await reset(p); await p.click('[data-kind="debt"]');
    assert.equal(await p.textContent("#qhelp"), "Look at the title near the top of the first page of each paper. A Complaint may come with a Summons, so if the first page says Summons, look at the next paper.");
  });
});
