// Break-test round 5 (BT111-BT154): problems seven testers and three writing reviews found on the live site at da594d9,
// fixed most important first.
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fresh, close, reset, pick, walk, site, inject, editHere, editAnswer, fieldRows, step, SAVED, VALUES, flagsFor, scoreMatchesFlags, jump, BROWSER } from "../lib.mjs";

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

describe("BT153. A copy saved during an edit reopens on that question, so Cancel drops the change", () => {
  // The copy kept the question's place, not its name. Questions added before it (the wage questions, "Have you spoken to
  // the other party?") moved it, so an older copy reopened one or two questions early; mid-edit, Cancel there put back
  // that earlier question, and the change never saved printed on the sworn form.
  const editThenReload = async (form, over, id, typed, change = d => d) => {
    const q = await fresh();
    await q.click("#saveToggle");
    await inject(q, form, over);
    await q.evaluate(() => saveProgress());
    await editAnswer(q, id);
    await q.fill("#ans", typed);
    await q.evaluate(() => saveProgress());
    await q.evaluate(([k, f]) => { const d = JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(new Function("d", f)(d))); }, [SAVED, `return (${change})(d)`]);
    await q.reload(); await q.waitForSelector("#app h1");
    if (await q.locator("#resume").count()) await q.click("#resume");
    await q.waitForSelector("#back");
    return q;
  };
  // What a copy saved by the code before the question was added looks like: no id, and a place one question earlier.
  const older = String(d => { delete d.at; d.cur -= 1; return d; });
  test("an older copy, editing the continuance's service address: it reopens there, and Cancel keeps the saved address", async () => {
    const q = await editThenReload("continuance", {}, "svc1Address", "99 Wrong Rd, Gary, IN 46402", older);
    assert.equal(await step(q), "svc1Address");
    assert.equal(await q.inputValue("#ans"), "99 Wrong Rd, Gary, IN 46402");
    await q.click("#back");
    assert.equal(await q.evaluate(() => answers.svc1Address), "2 Oak St, Fort Wayne, IN 46802");
    await q.context().close();
  });
  test("an older copy, editing the fee waiver's hourly wage: Cancel keeps $12.37", async () => {
    const q = await editThenReload("feewaiver", { incomeKinds: "wages", payType: "hourly", hourlyRate: "12.37" }, "hourlyRate", "13.00", older);
    assert.equal(await step(q), "hourlyRate");
    await q.click("#back");
    assert.equal(await q.evaluate(() => answers.hourlyRate), "12.37");
    await q.context().close();
  });
  test("edge: a new copy keeps the question's id, and reopens there even if its place has moved", async () => {
    const q = await editThenReload("continuance", {}, "svc1Address", "99 Wrong Rd, Gary, IN 46402", String(d => { if (d.at !== "svc1Address") throw new Error(`at: ${d.at}`); d.cur -= 2; return d; }));
    assert.equal(await step(q), "svc1Address");
    await q.context().close();
  });
});

describe("BT117. \"Not yet\" says up front that item 6 still prints \"I spoke to the other party\"", () => {
  // Only a flag's first sentence shows before a tap; it said only "You said you haven't spoken to the other party yet."
  test("the flag's first line says what prints, under oath, and it links free legal help", async () => {
    await inject(p, "continuance", { spokeYet: "no", spokeDate: "", otherAgreed: "" });
    await p.evaluate(() => { mode = "summary"; render(); });
    const li = p.locator("li", { has: p.locator(".ftitle", { hasText: "Spoke to the other party" }) });
    assert.equal(await li.locator("small").first().textContent(), "Item 6 of this sworn form will still print \"I spoke to the other party involved in this case about filing this continuance with the court on\" with the date blank, though you said you haven't spoken to them yet.");
    assert.equal(await li.locator('a[href]').getAttribute("href"), await p.evaluate(() => LINKS.getHelp));
  });
});

describe("BT118. The fee waiver step says what the motion swears, not \"or pay only part\"", () => {
  // Item 2 of the Verified Motion: "I cannot pay any of the filing fees or other costs of this action". The step said
  // the motion asks "to let you file without paying up front, or to pay only part of it", which fits someone who can
  // pay part. Paying part is one of the two things the judge's Order can say.
  test("the short line says what the motion swears and that the Order may still ask for part", async () => {
    await inject(p, "feewaiver");
    const s = await p.evaluate(() => nextSteps(sitKey, visibleAnswers()).find(x => x.title === "File these with the forms that start your case"));
    assert.doesNotMatch(s.short, /pay only part/);
    assert.match(s.short, /The fee waiver forms say you swear you can't pay any fees, but the judge may order part\.$/);
    // The Order's two choices are in the full text, as before.
    assert.match(s.body, /either let you file without paying fees and costs up front, or have you pay part of the filing fee to the clerk within 20 days/);
  });
});

describe("BT130. A court date comes before \"twenty days\" and the signing steps", () => {
  // An eviction Complaint with a hearing 5 days out had "Check your deadline ... twenty days" as step 1 and the court
  // date as step 6; on the Notice of Claim paths it was step 5, after Sign, File, Fee and Copy.
  const titles = () => p.evaluate(() => nextSteps(sitKey, visibleAnswers()).map(x => x.title));
  const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  test("an Answer with a court date in 5 days starts with it", async () => {
    await inject(p, "respond", { courtDate: inDays(5) });
    assert.equal((await titles())[0], "Go to every court date");
    assert.ok((await titles()).includes("Check your deadline"));
  });
  test("a small claims Appearance starts with it, even with no date entered", async () => {
    await inject(p, "appearance", { caseNumber: "02D01-2611-SC-001234", courtDate: "" });
    assert.equal((await titles())[0], "Go to every court date");
  });
  test("edge: with no date and not small claims or eviction, the deadline still comes first; a passed date isn't moved", async () => {
    await inject(p, "respond", { courtDate: "" });
    assert.equal((await titles())[0], "Check your deadline");
    await inject(p, "respond", { courtDate: inDays(-3) });
    assert.equal((await titles())[0], "Check your deadline");
  });
  test("the Complaint screen says \"the Complaint\", not \"it\", and that a court date on the papers stands", async () => {
    await p.evaluate(() => { triage = { kind: "debt", paper: "complaint" }; mode = "triage"; render(); });
    const lead = await p.$$eval(".lead p", ps => ps.map(x => x.textContent));
    assert.equal(lead[0], "A Complaint starts a lawsuit against you, Indiana Legal Help's Answer instructions say. They say you generally have twenty days to file your Answer once you've received the Complaint.");
    assert.equal(lead[2], "If your papers also give a court date, go to court on that date: Indiana Legal Help says only an order signed by the judge can change it.");
    assert.ok(await p.locator('a[href*="new-court-date"], a', { hasText: "How to Ask for a New Court Date" }).count() > 0);
  });
  test("unsure about going on the date, the small claims screen says where the date is, before the choices", async () => {
    await p.evaluate(() => { triage = { kind: "smallclaims", canGo: "unsure" }; mode = "triage"; render(); });
    const lead = await p.$$eval(".lead p", ps => ps.map(x => x.textContent));
    assert.ok(lead.includes("Not sure about your court date? It is printed on your Notice of Claim, and you can look up your case at mycase.in.gov."), lead.join(" / "));
  });
});

describe("BT131. The small claims screen says the Appearance is a form, separate from going to court", () => {
  // "a Notice of Claim orders you to appear in court on its date", then "the Appearance the form that tells the court
  // ... how to contact you": the same word for two things, so filling out the form could seem to count as appearing.
  test("on the small claims and eviction Notice of Claim screens", async () => {
    for (const triageIs of [{ kind: "smallclaims", canGo: "yes" }, { kind: "eviction", paper: "notice", canGo: "yes" }]) {
      await p.evaluate(t => { triage = t; mode = "triage"; render(); }, triageIs);
      const lead = await p.$$eval(".lead p", ps => ps.map(x => x.textContent));
      assert.match(lead[1], /Its instructions call the Appearance a form that tells the court and the other party how to contact you: filing it is separate from going to court on your Notice of Claim's date\.$/, JSON.stringify(triageIs));
    }
  });
});

describe("BT143. Changing per week or per month, or the pay period, in an edit asks the number again", () => {
  // 160 hours a month, changed to Per week from the summary, went straight back: the sworn motion printed 693.33 hours
  // and $8,666.67 of wages instead of $2,000, with nothing asked.
  const HOURLY = { incomeKinds: "wages", expenseKinds: "none", payType: "hourly", hourlyRate: "12.50", hoursPeriod: "month", monthlyHours: "160" };
  const pickAndSave = async (q, id, value) => {
    await editAnswer(q, id);
    await q.locator(`input[name=ans][value="${value}"]`).check({ force: true });
    await q.click("#next");
  };
  test("per month to Per week: the hours are asked per week, with 160 filled in, and 40 typed there counts as 40 a week", async () => {
    await inject(p, "feewaiver", HOURLY);
    await pickAndSave(p, "hoursPeriod", "week");
    assert.equal(await step(p), "monthlyHours");
    assert.equal(await p.textContent("#q"), "About how many hours are worked per week?");
    assert.equal(await p.inputValue("#ans"), "160");
    await p.fill("#ans", "40");
    await p.click("#next");
    assert.equal(await step(p), "summary");
    assert.equal(await row(p, "Hours per month (worked out from hours per week)"), "173.33 (40 a week)");
    assert.equal(await row(p, "Wages per month (worked out for you)"), "$2,166.67");
  });
  test("a salary's pay period changed from per month to per year: the amount is asked per year, filled in", async () => {
    await inject(p, "feewaiver", { incomeKinds: "wages", expenseKinds: "none", payType: "salary", payPeriod: "month", payAmount: "2000", hoursPeriod: "month", monthlyHours: "160" });
    await pickAndSave(p, "payPeriod", "year");
    assert.equal(await step(p), "payAmount");
    assert.equal(await p.textContent("#q"), "How much is paid per year, before taxes?");
    assert.equal(await p.inputValue("#ans"), "2000");
    await p.fill("#ans", "24000");
    await p.click("#next");
    assert.equal(await step(p), "summary");
    assert.equal(await row(p, "Wages per month (worked out for you)"), "$2,000.00");
  });
  test("edge: skipped hours (per month) changed to Per month, or the same period saved again, go straight back", async () => {
    await inject(p, "feewaiver", { ...HOURLY, hoursPeriod: "" });
    await pickAndSave(p, "hoursPeriod", "month");
    assert.equal(await step(p), "summary");
    await inject(p, "feewaiver", { ...HOURLY, hoursPeriod: "week", monthlyHours: "40" });
    await pickAndSave(p, "hoursPeriod", "week");
    assert.equal(await step(p), "summary");
  });
});

describe("BT112. A double tap on Continue moves on one question even when the tap and the new screen share a millisecond", () => {
  // Safari's clock moves in whole milliseconds. On a busy phone the first tap, its click and the screen it drew landed
  // in the same one, so "drawn after the first tap" failed and the second tap answered or skipped the next question.
  // The page's clock is stopped here so every tap and draw share one moment, as they did then.
  const stopClock = q => q.evaluate(() => { const at = performance.now(); performance.now = () => at; });
  const tapTwice = async (q, sel) => {
    await q.locator(sel).scrollIntoViewIfNeeded();
    const b = await q.locator(sel).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    await q.touchscreen.tap(x, y); await q.waitForTimeout(130); await q.touchscreen.tap(x, y); await q.waitForTimeout(300);
  };
  test("with the clock stopped, two taps on Continue, question after question: each moves on by one, nothing marked or chosen", async () => {
    const q = await fresh({ viewport: { width: 375, height: 667 }, hasTouch: true });
    await q.evaluate(() => startSituation("respond"));
    await stopClock(q);
    for (let i = 0; i < 8; i++) {
      const s = await q.evaluate(() => (mode === "step" ? { id: visible()[cur].id, type: visible()[cur].type, cur } : null));
      if (!s) break;
      if (["text", "textarea", "email", "tel"].includes(s.type)) await q.fill("#ans", VALUES[s.id] ?? "x");
      else if (s.type === "choice") await q.locator("input[name=ans]").first().check({ force: true });
      await tapTwice(q, "#next");
      const now = await q.evaluate(() => ({ cur, id: mode === "step" ? visible()[cur].id : mode, marked: Object.keys(unsure).filter(k => unsure[k]) }));
      assert.equal(now.cur, s.cur + 1, `${s.id}: moved on by one`);
      assert.deepEqual(now.marked, [], `${s.id}: nothing marked "I'm not sure"`);
      assert.equal(await q.evaluate(id => answers[id], now.id), undefined, `${now.id}: not answered by the second tap`);
    }
    await q.context().close();
  });
  test("edge: two quick taps on one box, with no new screen in between, both count (it ends unticked)", async () => {
    const q = await fresh({ viewport: { width: 375, height: 667 }, hasTouch: true });
    await inject(q, "feewaiver", {});
    await q.evaluate(() => { cur = visible().findIndex(s => s.id === "incomeKinds"); mode = "step"; returnToSummary = false; render(); });
    await q.locator("input[name=ans]:checked").evaluateAll(cs => cs.forEach(c => c.click()));
    await q.waitForTimeout(600); // past the half second after a screen is drawn, when a mouse's double-click is ignored
    await stopClock(q);
    const box = q.locator('input[name=ans][value="wages"]');
    await tapTwice(q, 'input[name=ans][value="wages"]');
    assert.equal(await box.isChecked(), false);
    await q.context().close();
  });
});

describe("BT144. \"I'm not sure\" on per week or per month is Missing, as the wages it blanks are", () => {
  // Wages, item 6 and Total Income printed blank, yet the summary said every needed answer was in, with a check that
  // offered a blank that quietly meant per month.
  const UNSURE = { incomeKinds: "wages", expenseKinds: "none", payType: "hourly", hourlyRate: "12.50", hoursPeriod: "", monthlyHours: "40" };
  test("hours typed, period not sure: Missing, saying wages and Total Income stay blank; the bar counts it as needed", async () => {
    await inject(p, "feewaiver", UNSURE, { hoursPeriod: true });
    const [f, ...more] = await flagsFor(p, "hoursPeriod");
    assert.equal(more.length, 0);
    assert.match(f, /^missing\|Hours counted per week or per month\|You marked this "I'm not sure\." The Verified Motion for Fee Waiver works out wages as dollars per hour times hours per month, so the tool needs to know whether the hours are per week or per month\. Until you answer, wages and Total Income stay blank\. /);
    assert.match(f, /Then come back and answer it\.$/);
    assert.doesNotMatch(f, /leave it blank/);
    const s = await p.evaluate(() => completeness());
    assert.equal(s.total - s.filled, 1);
    assert.equal(await scoreMatchesFlags(p), true);
  });
  test("a salary works the same way", async () => {
    await inject(p, "feewaiver", { ...UNSURE, payType: "salary", payPeriod: "month", payAmount: "2000", hourlyRate: "" }, { hoursPeriod: true });
    assert.match((await flagsFor(p, "hoursPeriod"))[0], /^missing\|/);
    assert.equal(await scoreMatchesFlags(p), true);
  });
  test("edge: skipped (not marked), it isn't needed and isn't flagged: the hours count per month", async () => {
    await inject(p, "feewaiver", { ...UNSURE, monthlyHours: "160" }); // 40 a month would ask if it's per week
    assert.deepEqual(await flagsFor(p, "hoursPeriod"), []);
    const s = await p.evaluate(() => completeness());
    assert.equal(s.total, s.filled);
  });
});

describe("BT145. A salary's monthly wages print without the hours; only the per-hour line waits for them", () => {
  // A $3,000 monthly salary with the hours skipped printed the wages, item 6 and Total Income blank, with reasons that
  // said the hours go into the wages. For a salary they only divide the pay for the per-hour line.
  const SALARY = { incomeKinds: "wages", expenseKinds: "none", payType: "salary", payPeriod: "month", payAmount: "3000", hoursPeriod: "", monthlyHours: "" };
  const rowAt = async (q, label) => (await fieldRows(q)).find(([l]) => l === label || l.startsWith(`${label} (`));
  test("hours skipped: wages and Total Income print $3,000.00; the per-hour line waits for the hours; Edit on the wages opens the pay", async () => {
    await inject(p, "feewaiver", SALARY);
    assert.deepEqual(await rowAt(p, "Wages per month"), ["Wages per month (worked out for you)", "$3,000.00", "payAmount"]);
    assert.match(await row(p, "6. and Total Income"), /^\$3,000\.00/);
    assert.deepEqual(await rowAt(p, "Wages per hour"), ["Wages per hour (worked out from your pay)", "Left blank until you enter your hours worked", "monthlyHours"]);
    const [f] = await flagsFor(p, "monthlyHours");
    assert.equal(f, "missing|Hours worked|The Verified Motion for Fee Waiver lists wages as dollars per hour times hours per month. Your wages per hour are worked out by dividing your pay by these hours, so until you answer, the hours and wages per hour stay blank.");
    assert.equal(await scoreMatchesFlags(p), true);
  });
  test("hours typed, per week or per month not sure: wages print; the hours and per-hour line wait, Missing with the salary reason", async () => {
    await inject(p, "feewaiver", { ...SALARY, monthlyHours: "160" }, { hoursPeriod: true });
    assert.equal(await row(p, "Wages per month"), "$3,000.00");
    assert.equal(await row(p, "Wages per hour"), "Left blank until you say whether the hours are per week or per month");
    const [f] = await flagsFor(p, "hoursPeriod");
    assert.match(f, /^missing\|.*so the tool needs to know whether the hours are per week or per month to work out your wages per hour\. Until you answer, the hours and wages per hour stay blank\./);
    assert.equal(await scoreMatchesFlags(p), true);
  });
  test("few hours a month for a salary: the check says they work out the wages per hour, not the wages", async () => {
    await inject(p, "feewaiver", { ...SALARY, monthlyHours: "40", hoursPeriod: "month" });
    assert.match((await flagsFor(p, "hoursPeriod"))[0], /and this number is used to work out the wages per hour on this sworn form\./);
    assert.equal(await row(p, "Wages per month"), "$3,000.00");
  });
  test("edge: by the hour, skipped hours still leave the wages and Total Income blank, as the form multiplies them", async () => {
    await inject(p, "feewaiver", { incomeKinds: "wages", expenseKinds: "none", payType: "hourly", hourlyRate: "12.50", hoursPeriod: "", monthlyHours: "" });
    assert.deepEqual(await rowAt(p, "Wages per month"), ["Wages per month (worked out for you)", "Left blank", "monthlyHours"]);
    assert.equal(await row(p, "6. and Total Income"), "Left blank until you enter your hours worked");
    assert.match((await flagsFor(p, "monthlyHours"))[0], /^missing\|Hours worked\|The Verified Motion for Fee Waiver works out wages as dollars per hour times hours per month\.$/);
  });
});

describe("BT132. A private number the summary flags isn't copied into \"Send a copy\" (or the steps PDF made from it)", () => {
  const sendCopy = q => q.evaluate(() => nextSteps(sitKey, visibleAnswers()).find(x => x.title === "Send a copy to the other party").short);
  const RULE = "Indiana Legal Help says you must give a copy of every form you file to everyone else in the case: the Certificate of Service on your form lists";
  test("a Social Security number in the address: the name is listed, the address isn't", async () => {
    await inject(p, "respond", { svc1Name: "Acme Credit LLC", svc1Address: "2 Oak St, Fort Wayne, IN 46802, SSN 123-45-6789", svc1Method: "", svc1Date: "" });
    assert.ok(await p.evaluate(() => runChecks().some(f => f.fix === "svc1Address" && /^Private information/.test(f.title))), "the summary flags it");
    assert.equal(await sendCopy(p), `${RULE} Acme Credit LLC.`);
  });
  test("a card number in a name: only how many are listed, and no other name or address either", async () => {
    await inject(p, "respond", { svcMore1: "yes", svc1Name: "Midland Funding account 4111 1111 1111 1111", svc1Address: "2 Oak St, Fort Wayne, IN 46802", svc2Name: "Carlos Example", svc2Address: "300 Main St, Gary, IN 46402" });
    assert.ok(await p.evaluate(() => runChecks().some(f => f.fix === "svc1Name" && /^Private information/.test(f.title))), "the summary flags it");
    assert.equal(await sendCopy(p), `${RULE} the 2 people you listed.`);
    await inject(p, "respond", { svc1Name: "Midland Funding account 4111 1111 1111 1111", svc1Address: "2 Oak St, Fort Wayne, IN 46802" });
    assert.equal(await sendCopy(p), `${RULE} the person you listed.`);
  });
  test("edge: a street number, ZIP code or suite number alone is still listed", async () => {
    await inject(p, "respond", { svc1Name: "Acme Credit LLC", svc1Address: "1200 W 86th St, Suite 4000, Indianapolis, IN 46260", svc1Method: "", svc1Date: "" });
    assert.equal(await sendCopy(p), `${RULE} Acme Credit LLC, 1200 W 86th St, Suite 4000, Indianapolis, IN 46260.`);
  });
});

describe("BT133. The steps PDF, made to keep, gives court dates without \"tomorrow\" or \"days from today\"", () => {
  const ahead = (q, n) => q.evaluate(n => { const d = new Date(`${todayDay()}T12:00:00`); d.setDate(d.getDate() + n); return dayString(d); }, n);
  const stepsPdfText = q => q.evaluate(async () => {
    const bytes = await stepsPdf(sitKey, visibleAnswers());
    await loadPreviewTools();
    const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
    let all = "";
    for (let i = 1; i <= doc.numPages; i++) all += (await (await doc.getPage(i)).getTextContent()).items.map(x => x.str).join(" ") + " ";
    return all.replace(/\s+/g, " ");
  });
  const onPage = q => q.evaluate(() => nextSteps(sitKey, visibleAnswers()).map(s => `${s.short || ""} ${s.body}`).join(" "));
  test("continuance, hearing tomorrow: the PDF gives the date alone; the steps on the page still say tomorrow", async () => {
    const day = await ahead(p, 1);
    await inject(p, "continuance", { hearingDate: day });
    const date = await p.evaluate(d => formDate(d), day);
    const text = await stepsPdfText(p);
    assert.match(text, new RegExp(`Your court date is still set for ${date.replace(/\//g, "\\/")} ?\\.`));
    assert.doesNotMatch(text, /tomorrow|days from today|, today/);
    assert.match(await onPage(p), new RegExp(`Your court date is still set for ${date.replace(/\//g, "\\/")}, tomorrow\\.`));
  });
  test("a debt case with a court date 9 days away: the PDF gives the date alone", async () => {
    const day = await ahead(p, 9);
    await inject(p, "respond", { courtDate: day });
    const date = await p.evaluate(d => formDate(d), day);
    const text = await stepsPdfText(p);
    assert.match(text, new RegExp(`Your next court date: ${date.replace(/\//g, "\\/")} ?\\.`));
    assert.doesNotMatch(text, /days from today/);
    assert.match(await onPage(p), /9 days from today/);
  });
});

describe("BT148. A page translator can't rewrite an answer inside its box", () => {
  // Long answers are written into the page as text inside the box. A translator rewriting page text could change the
  // answer itself, and Save would keep it. Here a stand-in translator rewrites every text the page lets it.
  const translate = q => q.evaluate(() => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.parentElement.translate && n.textContent.trim()) n.textContent = `[es] ${n.textContent}`;
  });
  const ADDRESS = "2 Oak St\nFort Wayne, IN 46802";
  test("the question's box: translated page, Save without changes keeps the address as typed", async () => {
    await inject(p, "appearance", { address: ADDRESS });
    await editAnswer(p, "address");
    await translate(p);
    assert.match(await p.textContent("#q"), /^\[es\] /, "the stand-in translator ran");
    await p.click("#next");
    assert.equal(await p.evaluate(() => answers.address), ADDRESS);
  });
  test("the box on the summary: the same", async () => {
    await inject(p, "appearance", { address: ADDRESS });
    await editHere(p, "address");
    await translate(p);
    await p.click("#ieSave");
    assert.equal(await p.evaluate(() => answers.address), ADDRESS);
  });
  test("every kind of answer box says not to translate it", async () => {
    await inject(p, "feewaiver", { incomeKinds: "wages", expenseKinds: "housing", payType: "hourly", hourlyRate: "12.50", hoursPeriod: "month", monthlyHours: "160", housing: "700" });
    for (const id of ["name", "address", "email", "monthlyHours", "housing", "signDate"]) {
      await jump(p, id);
      assert.equal(await p.$eval("#ans", b => b.translate), false, id);
    }
    await p.evaluate(() => { mode = "summary"; render(); });
    for (const id of ["address", "housing"]) {
      await editHere(p, id);
      assert.equal(await p.$eval("#inEdit", b => b.translate), false, `${id} on the summary`);
      await p.click("#ieCancel");
    }
  });
});

describe("BT120. An amount for a kind you checked says it's needed, as the summary treats it", () => {
  // It said "Optional." and "Leave this blank if none.", then a blank was flagged Missing on the summary.
  const NEEDED = "Needed because you checked it. If you skip it, it's flagged at the end.";
  const FOOD = { incomeKinds: "none", expenseKinds: "food", food: "" };
  test("checked Food: its question says needed, and no help says to leave it blank", async () => {
    await inject(p, "feewaiver", FOOD);
    await jump(p, "food");
    assert.equal(await p.textContent("#qneed"), NEEDED);
    assert.doesNotMatch(await p.textContent("#qhelp"), /blank/);
    assert.ok(await p.evaluate(() => runChecks().some(f => f.fix === "food" && f.level === "missing")), "and the summary flags it Missing");
  });
  test("the box on the summary says the same", async () => {
    await inject(p, "feewaiver", FOOD);
    await editHere(p, "food");
    assert.match(await p.textContent("#ieNeed"), new RegExp(`^${NEEDED.replace(/[.;]/g, "\\$&")} `));
    await p.click("#ieCancel");
  });
  test("marked \"I'm not sure\", the flag doesn't offer to leave it blank", async () => {
    await inject(p, "feewaiver", FOOD, { food: true });
    const [f] = await flagsFor(p, "food");
    assert.match(f, /^missing\|/);
    assert.match(f, /Then come back and answer it\.$/);
    assert.doesNotMatch(f, /leave it blank/);
  });
  test("wages checked, by the hour: the question asks the hourly pay without \"If wages are earned\"", async () => {
    await inject(p, "feewaiver", { incomeKinds: "wages", expenseKinds: "none", payType: "hourly", hourlyRate: "" });
    await jump(p, "hourlyRate");
    assert.equal(await p.textContent("#q"), "How much is paid per hour?");
    assert.equal(await p.textContent("#qneed"), NEEDED);
  });
  test("edge: the list skipped, every kind is asked: optional, and a blank means none", async () => {
    await inject(p, "feewaiver", { incomeKinds: "", expenseKinds: "", food: "", hourlyRate: "" });
    await jump(p, "food");
    assert.equal(await p.textContent("#qneed"), "Optional. Leave this blank if none.");
    await jump(p, "hourlyRate");
    assert.equal(await p.textContent("#q"), "If wages are earned, how much is paid per hour?");
    assert.equal(await p.textContent("#qneed"), "Optional. Leave this blank if none.");
  });
});

describe("BT119. Fee waiver income is asked in the form's words: you and the people you support", () => {
  // Item 6 of the sworn motion is "the combined income of all persons I am responsible for supporting"; the question
  // asked about the household, so someone could add the pay of an adult they live with but don't support.
  test("the question, and the flags for a checked kind left blank, say you and the people you support", async () => {
    await inject(p, "feewaiver", { incomeKinds: "wages,ssi", expenseKinds: "none", payType: "hourly", hourlyRate: "", ssi: "" });
    await jump(p, "incomeKinds");
    assert.equal(await p.textContent("#q"), "Which kinds of income do you and the people you support get each month?");
    assert.match((await flagsFor(p, "hourlyRate"))[0], /^missing\|Wages per hour\|You said you or someone you support gets wages, but no hourly wage is entered/);
    assert.match((await flagsFor(p, "ssi"))[0], /\|You said you or someone you support gets this, but no amount is entered/);
    assert.doesNotMatch((await p.evaluate(() => runChecks().map(f => f.why).join(" "))), /your household gets/);
  });
  test("edge: expenses stay the household's, as item 8 says \"Our expenses\"", async () => {
    await inject(p, "feewaiver", { incomeKinds: "none", expenseKinds: "food", food: "" });
    await jump(p, "expenseKinds");
    assert.equal(await p.textContent("#q"), "Which of these does your household pay each month?");
  });
});

describe("BT135. The fee waiver's email question says Yes means only by email", () => {
  // "Will you accept court papers at this email address?" read as "they can send them there too". The instructions say
  // to check the box only to have the court communicate with you only by email, if you can check it every day.
  test("the question and its Yes are in the instructions' terms, and the help quotes the form's box", async () => {
    await inject(p, "feewaiver", { email: "pat@example.com", acceptEmail: "" });
    await jump(p, "acceptEmail");
    assert.equal(await p.textContent("#q"), "Do you want the court to communicate with you only by email?");
    assert.deepEqual(await p.$$eval("label.choice span", s => s.map(x => x.textContent)), ["No", "Yes, only by email, and I can check my email every day"]);
    assert.match(await p.textContent("#qhelp"), /only if you want the court to communicate with you only by email and you can check your email every day\. On the form, the box says "I will accept service at the above email address\."$/);
  });
});

describe("BT134. \"Send a copy\" says how and when, as chosen, and Hand Delivery says what it is", () => {
  const sendCopy = q => q.evaluate(() => nextSteps(sitKey, visibleAnswers()).find(x => x.title === "Send a copy to the other party").short);
  const RULE = "Indiana Legal Help says you must give a copy of every form you file to everyone else in the case: the Certificate of Service on your form lists";
  test("one person: name, address, how and when", async () => {
    await inject(p, "continuance", { svc1Name: "Acme Credit LLC", svc1Address: "2 Oak St, Fort Wayne, IN 46802", svc1Method: "Hand Delivery", svc1Date: "2026-12-07" });
    assert.equal(await sendCopy(p), `${RULE} Acme Credit LLC, 2 Oak St, Fort Wayne, IN 46802, by Hand Delivery on 12/07/2026.`);
  });
  test("two people, each with their own way and date; how and when left out only when it doesn't fit", async () => {
    await inject(p, "continuance", { svcMore1: "yes", svc1Name: "Acme Credit LLC", svc1Address: "2 Oak St, Fort Wayne, IN 46802", svc1Method: "First Class U.S. mail", svc1Date: "2026-12-07",
      svc2Name: "Bea Long", svc2Address: "300 Main St, Gary, IN 46402", svc2Method: "Indiana E-Filing System", svc2Date: "2026-12-08", svcMore2: "no" });
    const s = await sendCopy(p);
    assert.ok(s.length <= 260, `${s.length} characters`);
    assert.match(s, /lists Acme Credit LLC, 2 Oak St, Fort Wayne, IN 46802(, by First Class U\.S\. mail on 12\/07\/2026)? and Bea Long, 300 Main St, Gary, IN 46402(, by Indiana E-Filing System on 12\/08\/2026)?\.$/);
  });
  test("edge: nothing chosen yet for how or when: name and address only", async () => {
    await inject(p, "continuance", { svc1Name: "Acme Credit LLC", svc1Address: "2 Oak St, Fort Wayne, IN 46802", svc1Method: "", svc1Date: "" });
    assert.equal(await sendCopy(p), `${RULE} Acme Credit LLC, 2 Oak St, Fort Wayne, IN 46802.`);
  });
  test("the Hand Delivery choice says it means paying a sheriff or private company", async () => {
    await inject(p, "continuance", {});
    await jump(p, "svc1Method");
    assert.ok((await p.$$eval("label.choice span", s => s.map(x => x.textContent))).includes("Hand Delivery (paying a sheriff or private company to deliver the papers)"));
  });
});

describe("BT123. On a 375x667 phone, Continue is on the first screen of more questions", () => {
  // It was below the first screen on 52 of 130 question screens across the four forms, often by a few pixels: a two-line
  // "Needed for your form..." line, room kept for an error that wasn't there, and roomy choices.
  const overByForm = async q => {
    const out = {};
    for (const form of ["respond", "appearance", "continuance", "feewaiver"]) {
      await inject(q, form, { incomeKinds: "wages,ssi", expenseKinds: "housing,food", payType: "hourly", related: "yes", svcMore1: "yes" });
      for (const id of await q.evaluate(() => visible().map(s => s.id)))
        out[`${form}/${id}`] = await q.evaluate(async id => {
          cur = visible().findIndex(s => s.id === id); mode = "step"; returnToSummary = false; render();
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          return Math.round(document.getElementById("next").getBoundingClientRect().bottom - innerHeight);
        }, id);
    }
    return out;
  };
  // 375x667 is an iPhone SE, where Firefox, like Safari, draws pages with WebKit, which runs this test. Firefox's own engine
  // sets text a little wider, so the pixel counts here aren't its (respond/caseConfirm was 19 px below on GitHub).
  test("yes/no and short-box questions that were a little below now fit; no more than 29 screens are below",
    { skip: BROWSER === "firefox" && "375x667 is an iPhone screen, and Firefox on an iPhone uses WebKit, tested here" }, async () => {
    const q = await fresh({ viewport: { width: 375, height: 667 }, hasTouch: true });
    const over = await overByForm(q);
    for (const k of ["respond/caseNumber", "respond/caseConfirm", "respond/courtType", "respond/acp", "respond/related", "respond/denied", "respond/svcMore1",
      "continuance/caseConfirm", "continuance/spokeYet", "feewaiver/related", "feewaiver/hoursPeriod"])
      assert.ok(over[k] <= 0, `${k}: ${over[k]} px below`);
    const below = Object.entries(over).filter(([, v]) => v > 0);
    assert.ok(below.length <= 29, `${below.length} of ${Object.keys(over).length} below: ${below.map(([k, v]) => `${k} +${v}`).join(", ")}`);
    // Choices stay big enough for a finger.
    await jump(q, "acp");
    assert.ok(await q.$eval("label.choice", c => c.getBoundingClientRect().height) >= 44);
    await q.context().close();
  });
  test("edge: an error still shows above the buttons, and the need line is one short sentence pair", async () => {
    const q = await fresh({ viewport: { width: 375, height: 667 }, hasTouch: true });
    await inject(q, "respond", {});
    await jump(q, "caseNumber");
    assert.equal(await q.textContent("#qneed"), "Needed. If you skip it, it's flagged at the end.");
    await jump(q, "signDate");
    await q.evaluate(() => { document.getElementById("err").textContent = "Check the year."; });
    const [err, next] = await q.evaluate(() => [document.getElementById("err").getBoundingClientRect(), document.getElementById("next").getBoundingClientRect()].map(b => [b.top, b.bottom, b.height]));
    assert.ok(err[2] > 0 && err[1] <= next[0], "the error has room, above Continue");
    await q.context().close();
  });
});

describe("BT121. The Attorney General question asks the form's own condition", () => {
  // "Do you want to use the Attorney General confidential address for this case?" read as a wish for privacy, though Yes
  // takes the address, email, phone and fax off the Appearance. The form: "if in a related case, you have used" it.
  test("the question asks about a related case, and Yes says it will be used here", async () => {
    await inject(p, "feewaiver", { agConfidential: "" });
    await jump(p, "agConfidential");
    assert.equal(await p.textContent("#q"), "Have you used the Attorney General confidential address in a related court case?");
    assert.deepEqual(await p.$$eval("label.choice span", s => s.map(x => x.textContent)), ["No", "Yes, and I want to use it for this case"]);
  });
  test("edge: Yes still leaves the contact details off, and with no related case it's still flagged", async () => {
    await inject(p, "feewaiver", { agConfidential: "yes", related: "no" });
    assert.equal(await p.evaluate(() => visible().some(s => s.id === "address")), false);
    assert.ok(await p.evaluate(() => runChecks().some(f => f.fix === "agConfidential" && f.title === "Attorney General confidential address")));
  });
});

describe("BT124. The steps PDF reads as paper: no \"More\", says what it is on each page, and says when it can't print a character", () => {
  const stepsPdfRead = q => q.evaluate(async () => {
    const bytes = await stepsPdf(sitKey, visibleAnswers());
    await loadPreviewTools();
    const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) pages.push((await (await doc.getPage(i)).getTextContent()).items.map(x => x.str).join(" ").replace(/\s+/g, " "));
    return pages;
  });
  test("a collections (CC) case: \"More has\" points below, the details are labelled, and it says it gives no legal advice", async () => {
    await inject(p, "appearance", { caseNumber: "02D01-2611-CC-001234" });
    const text = (await stepsPdfRead(p)).join(" ");
    assert.doesNotMatch(text, /More has/);
    assert.match(text, /Details and sources below have what it covers\./);
    assert.match(text, /Details and sources:/);
    assert.match(text, /This tool explains what each question means\. It does not give legal advice and does not file anything with the court\./);
  });
  test("every page says what it is and which page it is", async () => {
    await inject(p, "respond", {});
    const pages = await stepsPdfRead(p);
    pages.forEach((t, i) => {
      assert.match(t, /What to do next: .+\. Not a court form: don't file it\./, `page ${i + 1}`);
      assert.match(t, new RegExp(`Page ${i + 1} of ${pages.length}`), `page ${i + 1}`);
    });
  });
  test("a name in another alphabet prints as \"?\", and the PDF says why", async () => {
    await inject(p, "respond", { svc1Name: "王小明", svc1Method: "", svc1Date: "" });
    const text = (await stepsPdfRead(p)).join(" ");
    assert.match(text, /the Certificate of Service on your form lists \?\?\?/);
    assert.match(text, /Some characters in your answers, like other alphabets or emoji, can't be printed by this PDF's font, so they show as "\?"\. The steps on the page show them as you typed them\./);
  });
  test("edge: answers the font can print get no such note", async () => {
    await inject(p, "respond", { svc1Name: "José Núñez", svc1Method: "", svc1Date: "" });
    const text = (await stepsPdfRead(p)).join(" ");
    assert.match(text, /José Núñez/);
    assert.doesNotMatch(text, /can't be printed by this PDF's font/);
  });
  test("the shared-computer note says to delete the steps PDF and calendar file too", async () => {
    await inject(p, "respond", {});
    await ready(p);
    await p.waitForSelector(".draftnote");
    const notes = await p.$$eval(".draftnote", els => els.map(e => e.textContent).join(" "));
    assert.match(notes, /delete what you downloaded from the computer \(the forms, and the steps PDF or calendar file if you saved them\)/);
  });
});

describe("BT125. \"Not legal advice\" is on the first screen and by the downloads, and \"Nothing to review\" says what the checks can't see", () => {
  const LINE = "This tool explains what each question means. It does not give legal advice and does not file anything with the court.";
  test("the first screen says it above the first choice", async () => {
    await p.evaluate(() => { resetAnswers(); mode = "pick"; render(); });
    const [text, lineBottom, firstTop] = await p.evaluate(() => { const h = document.querySelector(".hero .help"); return [h.textContent, h.getBoundingClientRect().bottom, document.querySelector(".pick").getBoundingClientRect().top]; });
    assert.ok(text.includes(LINE), text);
    assert.ok(lineBottom <= firstTop, "above the first choice");
  });
  test("with nothing to review, it says what the checks can't tell, and where the list of checks is", async () => {
    await inject(p, "appearance");
    await p.waitForFunction(() => pdfState.result && pdfState.key === pdfKey() && !pdfState.busy, null, { timeout: 120000 });
    await p.waitForFunction(() => /Nothing to review/.test(document.querySelector(".status strong").textContent));
    const status = await p.textContent(".status");
    assert.match(status, /The checks found nothing to fix\. They can't tell whether your answers are true, whether this is the right form for your case, or whether you're filing in time\. "How this tool checks your answers" below lists what they look for\. Read it over once more before you file it yourself\./);
    assert.ok(await p.evaluate(() => { const s = document.querySelector(".status"), d = document.querySelector('details[data-more="howchecks"]'); return !!d && !!(s.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING); }), "the list is below");
  });
  test("by the downloads, and in the steps PDF", async () => {
    await inject(p, "appearance");
    await ready(p);
    const notes = await p.$$eval(".draftnote", els => els.map(e => e.textContent).join(" "));
    assert.ok(notes.includes(`${LINE} You file the forms yourself.`), notes);
    assert.equal(await p.evaluate(() => NOT_ADVICE), LINE);
  });
  test("edge: with items to review, the status doesn't say the checks found nothing", async () => {
    await inject(p, "appearance", { county: "" });
    assert.doesNotMatch(await p.textContent(".status"), /found nothing to fix/);
  });
});

describe("BT126. Turning saving on says it stays on this device, and private information has its own red tag", () => {
  const announced = async q => { await q.waitForFunction(() => document.getElementById("announce").textContent !== ""); return q.textContent("#announce"); };
  test("\"Turn on saving\" in the header: the header and the announcement say to turn it off on a shared computer", async () => {
    const q = await fresh();
    await inject(q, "appearance");
    await ready(q); // so "your filled form is ready" isn't announced over it
    await q.waitForFunction(() => /ready to download/.test(document.getElementById("announce").textContent));
    await q.click("#saveToggle");
    assert.equal(await q.textContent("#saveToggle"), "Turn off saving");
    assert.match(await q.textContent("#privacy"), /only on this device\. On a shared or public computer, turn saving off\. Nothing is sent\.$/);
    assert.equal(await announced(q), "Saving is on. Your answers are saved only on this device. On a shared or public computer, turn saving off.");
    await q.click("#saveToggle");
    assert.equal(await q.textContent("#privacy"), "Not saved on this device. Nothing is sent.");
    await q.context().close();
  });
  test("a Social Security number in a name: a red \"Private\" tag, first, and counted on its own", async () => {
    await inject(p, "appearance", { name: "Jane Doe 123-45-6789", county: "" });
    const tags = await p.$$eval("ul.flags .tag", els => els.map(e => [e.textContent, e.className]));
    assert.deepEqual(tags[0], ["Private", "tag private"]);
    assert.ok(tags.some(([t]) => t === "Missing"), "the blank county is still Missing");
    assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector(".tag.private")).color), await p.evaluate(() => getComputedStyle(document.querySelector(".tag.missing")).color));
    assert.match(await p.textContent(".status"), /1 with private information, 1 missing, \d+ to double-check\./);
  });
  test("edge: with no private information, the count line is as before", async () => {
    await inject(p, "appearance", { county: "" });
    assert.match(await p.textContent(".status"), /items? to review before filing\s*1 missing, \d+ to double-check\./);
    assert.doesNotMatch(await p.textContent(".status"), /private/);
  });
});

describe("BT127. What happens if you miss a date is up front on every path", () => {
  const stepNamed = (q, title) => q.evaluate(t => nextSteps(sitKey, visibleAnswers()).find(s => s.title === t), title);
  test("a collections (CC) case leads with what Trial Rule 55 says can happen, not \"the rules don't say\"", async () => {
    await inject(p, "appearance", { caseNumber: "02D01-2611-CC-001234" });
    const s = await stepNamed(p, "Go to every court date");
    assert.match(s.short, /Trial Rule 55 says someone who doesn't follow the court rules may lose by default\. More has what it covers\.$/);
    assert.doesNotMatch(s.short, /don't say what happens/);
    assert.match(s.body, /The rule doesn't name missing a hearing specifically/);
    assert.ok(s.short.length <= 260, `${s.short.length}`);
  });
  test("someone who started a CC case: Trial Rule 41(E) up front", async () => {
    await inject(p, "continuance", { caseNumber: "02D01-2611-CC-001234", role: "me" });
    const s = await stepNamed(p, "If you don't go to court");
    assert.match(s.short, /Trial Rule 41\(E\) says a case can be dismissed when the person who started it doesn't follow the court rules\. More has what it covers\./);
    assert.ok(s.short.length <= 260, `${s.short.length}`);
  });
  test("proceedings supplemental: the line says what two missed hearings can lead to", async () => {
    await inject(p, "respond");
    const s = await stepNamed(p, "If the court decides you owe money");
    assert.match(s.short, /and that missing it and a hearing to explain why may lead to an arrest warrant\.$/);
    assert.match(s.body, /if you also miss that one, the court may issue a warrant for your arrest/);
    assert.ok(s.short.length <= 260, `${s.short.length}`);
  });
  test("picking the Answer directly: its card gives the twenty days", async () => {
    await p.evaluate(() => { resetAnswers(); mode = "pick"; pickMore = true; render(); });
    assert.match(await p.textContent('.pick[data-k="respond"] .takes'), /The Answer instructions say you generally have twenty days to file it once you've received the Complaint\.$/);
  });
  test("small claims, \"No, I can't go\": the date stands until a judge's order, and the jury deadline is on the screen, under More", async () => {
    await p.evaluate(() => { resetAnswers(); mode = "pick"; render(); });
    await p.click('.pick[data-kind="smallclaims"]');
    await p.locator('input[name=ans][value="no"]').check({ force: true }); await p.click("#next");
    const lead = await p.textContent("#app");
    assert.match(lead, /Indiana Legal Help says only an order signed by the judge can change your court date, so until then it stands\./);
    assert.match(await p.textContent("details.more ul.facts"), /Small Claims Rule 4\(C\) says a defendant may request a jury trial by submitting a written request to the court "within ten \(10\) days after receipt of the notice of claim," and that unless filed in that time, the right to a jury trial is waived\./);
    assert.ok(await p.evaluate(() => [...document.querySelectorAll("#app a")].some(a => a.href === SOURCES.newDate.href)), "links the new-date page");
  });
  test("\"Something else, or I'm not sure\" about the papers: a date on them still stands", async () => {
    await p.evaluate(() => { resetAnswers(); mode = "pick"; render(); });
    await p.click('.pick[data-kind="debt"]');
    await p.locator('input[name=ans][value="unsure"]').check({ force: true }); await p.click("#next");
    assert.match(await p.textContent("#app"), /If your papers give a court date, go to court on that date: Indiana Legal Help says only an order signed by the judge can change it\./);
  });
});

describe("BT136. Legal words can be tapped on the what-fits screens and next steps, and small claims is explained", () => {
  const smallClaimsScreen = async q => {
    await q.evaluate(() => { resetAnswers(); mode = "pick"; render(); });
    await q.click('.pick[data-kind="smallclaims"]');
    await q.locator('input[name=ans][value="yes"]').check({ force: true }); await q.click("#next");
  };
  test("small claims: tapping Notice of Claim in the lead shows the Small Claims Manual's definition right under that paragraph", async () => {
    await smallClaimsScreen(p);
    const words = await p.$$eval(".lead button.term", bs => bs.map(b => b.textContent));
    assert.ok(words.includes("Notice of Claim") && words.includes("Appearance"), words.join(", "));
    const b = p.locator(".lead button.term", { hasText: "Notice of Claim" }).first();
    await b.click();
    assert.equal(await b.getAttribute("aria-expanded"), "true");
    assert.equal(await p.textContent("#termbox"), "Notice of Claim: “Written statement of a claim against the defendant that serves as a notice that the lawsuit has been filed and that the party is ordered to appear in court.” Source: Small Claims Manual, page 9 (opens in a new tab)");
    assert.ok(await p.evaluate(() => document.getElementById("termbox").previousElementSibling.contains(document.querySelector('.lead button.term[aria-expanded="true"]'))), "right after its paragraph");
  });
  test("small claims: what small claims is, with its $10,000 limit, on the first screen's card and in the sources' words", async () => {
    await smallClaimsScreen(p);
    assert.match(await p.textContent("details.more ul.facts"), /The Small Claims Manual says that by Indiana law, small claims filed on or after July 1, 2021 are limited to cases asking for \$10,000 or less\./);
    await p.evaluate(() => { resetAnswers(); mode = "pick"; render(); });
    assert.match(await p.textContent('.pick[data-kind="smallclaims"]'), /The Small Claims Manual says small claims cases ask for \$10,000 or less\./);
  });
  test("next steps: a word in a step's line can be tapped, and its definition shows under that line", async () => {
    await inject(p, "appearance", { caseNumber: "02D01-2611-SC-001234" });
    const b = p.locator("ol.steps > li > p button.term", { hasText: /^judgment$/i }).first();
    await b.click();
    assert.match(await p.textContent("#termbox"), /^Default judgment: “Decision for the plaintiff when the defendant fails to appear in court\.”|^Judgment: “The decision of the court\.”/);
    assert.ok(await p.evaluate(() => document.getElementById("termbox").previousElementSibling.contains(document.querySelector('button.term[aria-expanded="true"]'))), "right after its line");
  });
  test("edge: a \"third party\" isn't made a Party button, the Answer's Defenses aren't offered for small claims, and the word list says where each comes from", async () => {
    const words = await p.evaluate(() => { const d = document.createElement("div"); d.innerHTML = termify("A third party may pay. The other party may not.", "sorting", {}); return [...d.querySelectorAll("button.term")].map(b => b.previousSibling.textContent.slice(-10) + "|" + b.textContent); });
    assert.deepEqual(words, ["The other |party"]);
    await smallClaimsScreen(p);
    assert.equal(await p.locator("button.term", { hasText: /^defenses$/i }).count(), 0);
    await p.click("#helpBtn");
    const list = await p.textContent("#helpWords");
    assert.match(list, /What official sources say these words mean, word for word\./);
    assert.match(list, /Party“Any person suing or being sued\.” Source: Small Claims Manual, page 9/);
    await p.click("#helpClose");
  });
});

describe("BT137. The steps say which lines to sign, that the Order is the judge's, and what happens on court day", () => {
  const stepNamed = (q, title) => q.evaluate(t => nextSteps(sitKey, visibleAnswers()).find(s => s.title === t), title);
  test("a continuance on paper: the 4 lines by form, and the Order is for the judge, from the Continuance instructions", async () => {
    await inject(p, "continuance", { fileMethod: "paper" });
    const s = await stepNamed(p, "Sign by hand");
    assert.match(s.body, /all 4 signature lines are left for you to sign by hand after you print: two on the Appearance and two on the Verified Motion for Continuance\. The Order on Verified Motion for Continuance is for the judge: the Continuance instructions say it is the form the judge must sign to grant your request\./);
    assert.ok(s.links.some(l => l.text === "Continuance instructions" || /Continuance/.test(l.text)), s.links.map(l => l.text).join(", "));
  });
  test("a fee waiver, filing method not chosen: one line on each form, and the Order's line is the Judicial Officer's", async () => {
    await inject(p, "feewaiver", { fileMethod: "" });
    const s = await stepNamed(p, "Signing");
    assert.match(s.body, /sign both signature lines: one on the Appearance and one on the Verified Motion for Fee Waiver\./);
    assert.match(s.body, /The Order on Fee Waiver is for the judge: its signature line is for the "Judicial Officer\."/);
  });
  test("an eviction: court day from Indiana Legal Help's Eviction FAQ, including that losing can mean moving out", async () => {
    await inject(p, "appearance", { caseNumber: "02D01-2611-EV-001234" });
    const s = await stepNamed(p, "At your court date");
    assert.match(s.short, /possession hearing decides if the tenant has to move out, and if so, the court sets a date to be out by, typically two to three weeks away\./);
    assert.match(s.body, /bring paper copies of any evidence or documents: 3 copies/);
    assert.deepEqual(s.links.map(l => l.text), ["Indiana Legal Help: Eviction Frequently Asked Questions"]);
    assert.ok(s.short.length <= 260, `${s.short.length}`);
  });
  test("small claims: court day from the Small Claims Manual", async () => {
    await inject(p, "appearance", { caseNumber: "02D01-2611-SC-001234" });
    const s = await stepNamed(p, "At your court date");
    assert.match(s.short, /^In small claims court, the Small Claims Manual says to arrive on time, that the plaintiff presents their case first/);
    assert.match(s.body, /if you must keep an original document, bring photocopies too/);
    assert.ok(s.short.length <= 260, `${s.short.length}`);
  });
  test("edge: no court-day step for a superior court (CC) case, or for someone who started the case", async () => {
    await inject(p, "appearance", { caseNumber: "02D01-2611-CC-001234" });
    assert.equal(await stepNamed(p, "At your court date"), undefined);
    await inject(p, "continuance", { caseNumber: "02D01-2611-SC-001234", role: "me" });
    assert.equal(await stepNamed(p, "At your court date"), undefined);
  });
});

describe("BT138. \"Let's find out what kind of case it is\": the buttons come first, a Summons has a match, and evictions cite the Eviction FAQ", () => {
  const unsure = async (q, kind) => {
    await q.evaluate(k => { resetAnswers(); triage = { kind: k, paper: "unsure" }; mode = "triage"; render(); window.scrollTo(0, 0); }, kind);
  };
  test("on a 375x667 phone, the first \"Found the title?\" button is on the first screen, for an eviction too", async () => {
    const q = await fresh({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
    for (const kind of ["debt", "eviction"]) {
      await unsure(q, kind);
      const top = await q.evaluate(() => document.querySelector("[data-paper]").getBoundingClientRect().top);
      assert.ok(top < 667 - 40, `${kind}: the first button starts at ${Math.round(top)}px`);
    }
    await q.context().close();
  });
  test("\"My first page says Summons\" says to look at the next paper", async () => {
    await unsure(p, "eviction");
    assert.equal(await p.isVisible("#helpSummons"), false);
    await p.click("#paperSummons");
    assert.equal(await p.textContent("#helpSummons"), "A Complaint may come with a Summons, so if the first page says Summons, look at the next paper.");
    assert.equal(await p.getAttribute("#paperSummons", "aria-expanded"), "true");
  });
  test("an eviction: \"It's a notice from my landlord\" gives the 10-day notice, from Indiana Legal Help's Eviction FAQ, which is linked", async () => {
    await unsure(p, "eviction");
    await p.click("#paperNotice");
    assert.match(await p.textContent("#helpNotice"), /^Indiana Legal Help's Eviction FAQ says a landlord can end the lease after giving the tenant at least 10 days notice/);
    assert.ok(await p.evaluate(() => [...document.querySelectorAll("#app a")].some(a => a.href === SOURCES.evictionFaq.href)));
  });
  test("edge: a debt case doesn't get the eviction notice, and still says a court date stands", async () => {
    await unsure(p, "debt");
    const lead = await p.textContent(".lead");
    assert.equal(await p.locator("#paperNotice").count(), 0);
    assert.match(lead, /If your papers give a court date, go to court on that date/);
  });
});

describe("BT139. First screen and what-fits: a court date you can't make has a card, and the first choice fits a small phone", () => {
  test("the first screen has \"I have a court date I can't make\" among the first choices, and it opens the continuance", async () => {
    await reset(p);
    const card = p.locator("#cantGo");
    assert.equal(await card.isVisible(), true, "not behind My situation is different");
    assert.equal(await p.isVisible("#moreChoices"), false);
    assert.equal(await card.locator("strong").textContent(), "I can't go to court on my court date"); // plainer words (BT140)
    assert.equal(await card.locator("span:not(.pick-ic)").textContent(), await p.evaluate(() => SITUATIONS.continuance.blurb));
    await card.click();
    assert.equal(await p.evaluate(() => [mode, sitKey].join()), "step,continuance");
  });
  test("the starting card says it isn't for family law, and says what the Small Claims Manual says, no more", async () => {
    await reset(p);
    const text = await p.textContent("#startCase");
    assert.match(text, /Fills the fee waiver forms\. Not for family law cases, which have their own form\. The Small Claims Manual says Notice of Claim forms are available from the clerk's office without charge\.$/);
    assert.doesNotMatch(text, /come from the clerk's office/);
  });
  test("edge: the Manual's sentence is on its page 15, word for word", async () => {
    const MANUAL = readFileSync(new URL("../sources/small-claims-manual.pdf", import.meta.url)).toString("base64");
    const said = (await p.textContent("#startCase")).match(/Notice of Claim forms[^.]*\./)[0];
    const text = await p.evaluate(async MANUAL => {
      await loadPreviewTools();
      const doc = await pdfjsLib.getDocument({ data: Uint8Array.from(atob(MANUAL), c => c.charCodeAt(0)) }).promise;
      return (await (await doc.getPage(15)).getTextContent()).items.map(x => x.str).join(" ");
    }, MANUAL);
    const norm = t => t.normalize("NFKC").replace(/[’‘]/g, "'").replace(/\s+/g, " ");
    assert.ok(norm(text).includes(norm(said)), said);
  });
  test("\"I'm not sure which one fits\" is the first choice under Pick a form directly", async () => {
    await reset(p); await p.click("#moreToggle");
    const ids = await p.$$eval("#moreChoices .pick", b => b.map(x => x.id || x.dataset.k));
    assert.equal(ids[0], "notSure", ids.join(" / "));
    assert.deepEqual(ids.slice(1, 5), await p.evaluate(() => Object.keys(SITUATIONS)));
  });
  // Every what-fits result: [kind, paper, canGo]. A paper the tool can't place asks another question, so isn't here.
  const RESULTS = ["debt", "smallclaims", "eviction", "tort", "plenary"].flatMap(kind => kind === "smallclaims"
    ? [[kind, null, "yes"], [kind, null, "unsure"], [kind, null, "no"]]
    : [[kind, "complaint", null], [kind, "notice", "yes"], [kind, "notice", "unsure"], [kind, "notice", "no"]]);
  // Where the first choice starts, at the top of the page. Test 37's rule: at least 60 pixels of it show, its name's first line.
  const firstTop = (q, [kind, paper, canGo]) => q.evaluate(([kind, paper, canGo]) => {
    triage = { kind, ...(paper ? { paper } : {}), ...(canGo ? { canGo } : {}) }; mode = "triage"; render(); window.scrollTo(0, 0);
    return [Math.round(document.querySelector("[data-start]").getBoundingClientRect().top), innerHeight, document.querySelector("h1").textContent];
  }, [kind, paper, canGo]);
  test("on a 375x667 phone, each what-fits result's first choice is on the first screen, unless you can't go on your date", async () => {
    const q = await fresh({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
    for (const r of RESULTS.filter(([, , canGo]) => canGo !== "no")) {
      const [top, h, title] = await firstTop(q, r);
      assert.ok(top < h - 60, `${title} (${r.join(", ")}): the first choice starts at ${top}px`);
    }
    await q.context().close();
  });
  test("edge: can't go on your date, which adds a paragraph: on a 375x812 phone, the continuance is on the first screen", async () => {
    const q = await fresh({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    for (const r of RESULTS.filter(([, , canGo]) => canGo === "no")) {
      const [top, h, title] = await firstTop(q, r);
      assert.ok(top < h - 60, `${title} (${r.join(", ")}): the first choice starts at ${top}px`);
      assert.equal(await q.evaluate(() => document.querySelector("[data-start]").dataset.start), "continuance");
    }
    await q.context().close();
  });
  test("edge: on a computer, the what-fits lead stays the page's reading size, and the title stays large", async () => {
    await p.evaluate(() => { triage = { kind: "debt", paper: "complaint" }; mode = "triage"; render(); });
    const [h1, lead, body] = await p.evaluate(() => [document.querySelector("h1"), document.querySelector(".lead p"), document.body].map(e => parseFloat(getComputedStyle(e).fontSize)));
    assert.equal(lead, body);
    assert.ok(h1 > 28, String(h1));
  });
});

describe("BT122. The fee waiver's sworn statements 1 and 2 are quoted where the signing date is asked", () => {
  const ONE = "I wish to file this action and I believe I have a case with merit.";
  const TWO = "I cannot pay any of the filing fees or other costs of this action because I do not have sufficient income or resources.";
  test("the signing date's help quotes both, before the oath it's signed under", async () => {
    await reset(p); await pick(p, "feewaiver"); await walk(p, "signDate");
    const help = await p.textContent("#qhelp");
    assert.ok(help.includes(`The Verified Motion for Fee Waiver's statements 1 and 2 are: "${ONE}" and "${TWO}" You sign the Verified Motion for Fee Waiver under oath`), help);
  });
  test("edge: both are on the official form's page 3, word for word", async () => {
    const text = await p.evaluate(async () => {
      await loadPreviewTools(); await loadPdfTools(OFFICIAL.feeWaiverPacket.file);
      const doc = await whereDoc(OFFICIAL.feeWaiverPacket.file);
      return (await (await doc.getPage(3)).getTextContent()).items.map(x => x.str).join("").replace(/\s+/g, "");
    });
    // The form sets some letter pairs as one glyph ("fi" as "ﬁ", "ffi" as "ﬃ", "ti" as "H" or ">"), as test 25 allows for.
    const pairs = { ffi: "ﬃ", ff: "ﬀ", fi: "ﬁ", fl: "ﬂ", ti: "H|>", ft: "S", tt: "O" };
    const loose = t => t.replace(/\s+/g, "").replace(/ffi|ff|fi|fl|ti|ft|tt|./g, k => pairs[k] ? `(?:${k}|${pairs[k]})` : k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    for (const [n, said] of [[1, ONE], [2, TWO]]) assert.match(text, new RegExp(loose(`${n}. ${said}`)), `${n}. ${said}`);
  });
  test("edge: only the fee waiver: the continuance's signing help doesn't quote them", async () => {
    await reset(p); await pick(p, "continuance"); await walk(p, "signDate");
    assert.doesNotMatch(await p.textContent("#qhelp"), /case with merit|statements 1 and 2/);
  });
});

describe("BT154. Sorting answers don't outlive the form they led to", () => {
  const choose = async (q, v) => { await q.locator(`input[name=ans][value="${v}"]`).check({ force: true }); await q.click("#next"); };
  test("a debt Complaint's Appearance and Answer, then the starting-a-case card: the fee waiver's saved copy doesn't say the person was sued", async () => {
    const q = await fresh();
    await q.click("#savePref");
    await q.click('.pick[data-kind="debt"]'); await choose(q, "complaint"); await q.click('[data-start="respond"]');
    assert.equal(await walk(q, "plaintiff"), "plaintiff");
    await q.click("#changeForm"); await q.click("#startCase");
    assert.equal(await q.evaluate(() => sitKey), "feewaiver");
    assert.equal(await walk(q, "fwCourtType"), "fwCourtType");
    const saved = await q.evaluate(k => JSON.parse(localStorage.getItem(k)), SAVED);
    assert.equal(saved.sitKey, "feewaiver");
    assert.deepEqual(saved.triage || {}, {}, JSON.stringify(saved.triage));
    await q.context().close();
  });
  test("edge: from the sorting questions, the form they led to keeps them", async () => {
    await reset(p);
    await p.click('.pick[data-kind="debt"]'); await choose(p, "complaint"); await p.click('[data-start="respond"]');
    assert.deepEqual(await p.evaluate(() => [fromTriage, triage.kind, triage.paper]), [true, "debt", "complaint"]);
  });
  test("choosing your own form again from the first screen, or the new card, opens it where you were", async () => {
    await reset(p); await pick(p, "respond"); assert.equal(await walk(p, "plaintiff"), "plaintiff");
    await p.click("#changeForm"); await pick(p, "respond");
    assert.equal(await step(p), "plaintiff");
    await reset(p); await p.click("#cantGo"); assert.equal(await walk(p, "role"), "role");
    await p.click("#changeForm"); await p.click("#cantGo");
    assert.equal(await step(p), "role");
  });
  test("a tab on a what-fits screen is told when Clear my data runs in another tab", async () => {
    const ctx = await site();
    const a = await ctx.open(), b = await ctx.open();
    await a.click('.pick[data-kind="debt"]'); await choose(a, "complaint");
    assert.ok(await a.isVisible('[data-start="respond"]'));
    await b.click("#clearData");
    await a.waitForFunction(() => mode === "pick", null, { timeout: 10000 });
    assert.equal(await a.evaluate(() => gonePageNote), "Your answers were deleted in another tab.");
    await ctx.close();
  });
});

describe("BT141. Small text bugs and lost sources", () => {
  const marion = (form, over) => inject(p, form, { county: "Marion", courtType: "other", fileMethod: "paper", ...over });
  const bodies = () => p.evaluate(() => nextSteps(sitKey, visibleAnswers()).map(x => x.body).join(" "));
  test("the township court you named follows a full stop", async () => {
    await marion("appearance", { courtTypeOther: "Wayne Township Small Claims", caseNumber: "49K08-2611-SC-001234" });
    assert.match(await bodies(), /nine township small claims courts\. The one you named: Wayne Township, /);
  });
  test("a Marion K case number that names another township than the one you named is flagged, with Administrative Rule 8's words", async () => {
    await marion("appearance", { courtTypeOther: "Wayne Township Small Claims", caseNumber: "49K09-2611-SC-001234" });
    const f = await p.evaluate(() => runChecks().filter(x => x.fix === "caseNumber").map(x => x.why));
    assert.ok(f.includes("Administrative Rule 8 says 49K09 in your case number means Marion County Small Claims Court, Franklin Township, but you named Wayne Township. One of them may be wrong. Compare them with your papers."), f.join(" / "));
  });
  test("edge: no flag when they match, when no township is named, or outside Marion County", async () => {
    const none = async over => { await marion("appearance", over); return p.evaluate(() => runChecks().filter(x => /Marion County Small Claims Court/.test(x.why)).length); };
    assert.equal(await none({ courtTypeOther: "Wayne Township Small Claims", caseNumber: "49K08-2611-SC-001234" }), 0);
    assert.equal(await none({ courtTypeOther: "Franklin Township", caseNumber: "49K09-2611-SC-001234" }), 0);
    assert.equal(await none({ courtTypeOther: "Small Claims", caseNumber: "49K09-2611-SC-001234" }), 0);
    assert.equal(await none({ county: "Allen", courtTypeOther: "Wayne Township", caseNumber: "02K09-2611-SC-001234" }), 0);
  });
  test("edge: Administrative Rule 8's nine Marion numbers name the nine township courts in the directory, once each", async () => {
    const [k, towns] = await p.evaluate(() => [Object.values(MARION_K).map(x => x.split(" ")[0]).sort(), MARION_SMALL_CLAIMS.map(([n]) => n.split(" ")[0]).sort()]);
    assert.deepEqual(k, towns);
  });
  test("the case type question says Administrative Rule 8 lists SC under Small Claims Case Types, not among the civil ones", async () => {
    await reset(p); await pick(p, "feewaiver"); await walk(p, "fwCaseType");
    const more = await p.textContent("#qmore");
    assert.match(more, /SC \(Small Claim\), under Small Claims Case Types, and among its Civil Case Types, CC/);
    assert.doesNotMatch(more, /Among the civil case types/);
    assert.doesNotMatch(await p.evaluate(() => CHECKS_HOW.map(c => c.says).join(" ")), /a civil one Administrative Rule 8 lists/);
  });
  test("the fee waiver's starting forms in Marion County: the Small Claims Manual's caveat, and Small Claims Rule 1 linked", async () => {
    const step = () => p.evaluate(() => nextSteps(sitKey, visibleAnswers()).find(x => x.title === "Get the forms that start your case"));
    await inject(p, "feewaiver", { county: "Marion" });
    let s = await step();
    assert.match(s.body, /The Small Claims Manual says it does not address the specific jurisdiction or procedures of Marion County Small Claims Court, but Small Claims Rule 1\(A\) says these rules apply there too\./);
    assert.ok(s.links.some(l => l.text === "Small Claims Rule 1"));
    await inject(p, "feewaiver", { county: "Allen" });
    s = await step();
    assert.doesNotMatch(s.body, /Marion/);
  });
  test("the e-filing question links Indiana Legal Help's page on it again, and can't-go links the continuance instructions", async () => {
    await reset(p); await pick(p, "appearance"); await walk(p, "fileMethod");
    assert.equal(await p.getAttribute("#qhelp a", "href"), await p.evaluate(() => LINKS.efile));
    await p.evaluate(() => { triage = { kind: "smallclaims", canGo: "no" }; mode = "triage"; render(); });
    assert.ok(await p.evaluate(() => [...document.querySelectorAll("#app details.more a")].some(a => a.href === LINKS.continuanceInstructions)));
  });
});

describe("BT146. Smaller gaps in the wage checks", () => {
  const WAGES = { incomeKinds: "wages", expenseKinds: "none", payType: "hourly", hourlyRate: "12.50", hoursPeriod: "month", monthlyHours: "160" };
  const field = (q, label) => q.evaluate(l => SITUATIONS.feewaiver.fields(visibleAnswers()).find(r => r.label === l), label);
  const whys = (q, re) => q.evaluate(src => runChecks().filter(f => new RegExp(src).test(f.title)).map(f => f.why), re);
  test("an hourly wage of 12.555, which the summary shows as Left blank, isn't printed as 12.56", async () => {
    await inject(p, "feewaiver", { ...WAGES, hourlyRate: "12.555" });
    const r = await field(p, "Wages per hour");
    assert.equal(r.value, "Left blank");
    assert.deepEqual(r.pdf.map(x => x.value), [""]);
  });
  test("edge: 12.50 still prints", async () => {
    await inject(p, "feewaiver", WAGES);
    assert.deepEqual((await field(p, "Wages per hour")).pdf.map(x => x.value), ["12.50"]);
  });
  test("123456789 typed as hours is flagged as private information, like an amount", async () => {
    await inject(p, "feewaiver", { ...WAGES, monthlyHours: "123456789" });
    const w = await whys(p, "^Private information: Hours worked$");
    assert.equal(w.length, 1);
    assert.match(w[0], / It will print on the form until you remove it\./);
  });
  test("pay per year, or hours per week, that look private say only what's worked out from them prints", async () => {
    await inject(p, "feewaiver", { ...WAGES, payType: "salary", payAmount: "123456789", payPeriod: "year", hourlyRate: "" });
    const [w] = await whys(p, "^Private information: Pay");
    assert.match(w, /It isn't printed as typed, but the figures worked out from it print on this sworn form until you remove it\./);
    await inject(p, "feewaiver", { ...WAGES, hoursPeriod: "week", monthlyHours: "123456789" });
    assert.match((await whys(p, "^Private information: Hours worked$"))[0], /It isn't printed as typed/);
    await inject(p, "feewaiver", { ...WAGES, payType: "salary", payAmount: "123456789", payPeriod: "month", hourlyRate: "" });
    assert.match((await whys(p, "^Private information: Pay"))[0], /It will print on the form until you remove it\./);
  });
  test("40 hours a month is flagged, says to choose Per month again if it's right, and doing so clears it, until the hours change", async () => {
    const q = await fresh();
    await q.click("#savePref");
    await inject(q, "feewaiver", { ...WAGES, monthlyHours: "40" });
    await q.evaluate(() => { mode = "summary"; render(); });
    const hours = () => q.evaluate(() => runChecks().filter(f => f.title === "Hours worked").map(f => f.why));
    assert.match((await hours())[0], /If 40 a month is right, choose Per month again\.$/);
    await editAnswer(q, "hoursPeriod");
    await q.locator('input[name=ans][value="month"]').check({ force: true }); await q.click("#next");
    assert.equal(await q.evaluate(() => mode), "summary");
    assert.deepEqual(await hours(), []);
    // Kept in the saved copy, and after a reload.
    assert.equal(await q.evaluate(k => JSON.parse(localStorage.getItem(k)).hoursMonthFor, SAVED), "40");
    await q.reload(); await q.waitForSelector("#app h1"); await q.click("#resume");
    assert.deepEqual(await hours(), []);
    await q.evaluate(() => { answers.monthlyHours = "45"; });
    assert.equal((await hours()).length, 1);
    await q.context().close();
  });
  test("How this tool checks names the 0-hours salary check, and says pay before taxes is checked by its hourly figure", async () => {
    const says = await p.evaluate(() => CHECKS_HOW.find(c => c.title === "Amounts").says);
    assert.match(says, /\$100,000 or more \(pay before taxes is checked by what it works out to per hour instead\)/);
    assert.match(says, /0 hours worked with a salary or pay by the job, which leaves the wages per hour blank/);
  });
});

describe("BT150. Send a copy and the steps PDF button", () => {
  const onSummary = async (q, over = {}) => { await inject(q, "respond", over); await q.evaluate(() => { mode = "summary"; render(); }); };
  test("an unclosed right-to-left mark in the other party's name doesn't turn the Send a copy sentence around on screen", async () => {
    await onSummary(p, { svc1Name: "Jane Doe‮", svc1Address: "12 Main St, Gary, IN 46802" });
    const text = await p.textContent("ol.steps");
    assert.ok(text.includes("Jane Doe, 12 Main St, Gary, IN 46802"), text.slice(0, 300));
    assert.doesNotMatch(text, /[‪-‮⁦-⁩‎‏]/);
  });
  test("when the steps PDF can't be made, the page says so beside the button", async () => {
    await onSummary(p);
    assert.equal(await p.isVisible("#stepsErr"), false);
    await p.evaluate(() => { window._stepsPdf = stepsPdf; stepsPdf = async () => { throw new Error("offline"); }; });
    try {
      await p.click("#saveSteps");
      await p.waitForSelector("#stepsErr:not([hidden])");
      assert.equal(await p.textContent("#stepsErr"), "We couldn't make the PDF of your next steps. They're still on this page.");
      // It stays when the summary is drawn again, as when the filled form finishes (it vanished on GitHub).
      await p.evaluate(() => render());
      assert.equal(await p.textContent("#stepsErr:not([hidden])"), "We couldn't make the PDF of your next steps. They're still on this page.");
    } finally {
      await p.evaluate(() => { stepsPdf = window._stepsPdf; }); // put back, so the tests after this one can make it
    }
  });
  test("a double click on Save or print these steps, or on Download all forms, downloads one copy", async () => {
    const q = await fresh();
    await onSummary(q);
    // Counts downloads started: a click on a link with a file name.
    await q.evaluate(() => { window._made = 0; const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window._made++; return click.call(this); }; });
    await q.dblclick("#saveSteps");
    await q.waitForFunction(() => window._made > 0, null, { timeout: 30000 });
    await q.waitForTimeout(1500);
    assert.equal(await q.evaluate(() => window._made), 1);
    await ready(q);
    await q.evaluate(() => { window._made = 0; });
    await q.dblclick("#dlAll");
    await q.waitForTimeout(500);
    assert.equal(await q.evaluate(() => window._made), 1);
    // A second download on purpose, a moment later, still works.
    await q.waitForTimeout(1100); await q.click("#dlAll");
    assert.equal(await q.evaluate(() => window._made), 2);
    await q.context().close();
  });
});

describe("BT149. The steps PDF doesn't freeze the page on a long name with no spaces", () => {
  // The steps PDF made with this name: how long it took, how many Q's it prints, and its widest piece of the name.
  const make = (q, name) => q.evaluate(async name => {
    await loadPreviewTools();
    const t = performance.now(), bytes = await stepsPdf("respond", { ...visibleAnswers(), name });
    const ms = performance.now() - t;
    const doc = await pdfjsLib.getDocument({ data: bytes }).promise, items = [];
    for (let i = 1; i <= doc.numPages; i++) items.push(...(await (await doc.getPage(i)).getTextContent()).items);
    const pieces = items.filter(x => /^[Qx]+"?$/.test(x.str));
    return { ms, qs: items.map(x => x.str).join("").split("Q").length - 1, widest: Math.max(0, ...pieces.map(x => x.width)), pieces: pieces.length };
  }, name);
  test("a 6,000-letter name, e-filed, is made in a few seconds, all of it, broken to fit the page", async () => {
    await inject(p, "respond", { fileMethod: "efile" });
    const base = await make(p, "Mo");
    const r = await make(p, "Qx".repeat(3000));
    assert.ok(r.ms < 3000, `${Math.round(r.ms)} ms`);
    assert.equal(r.qs - base.qs, 3000, "every letter of the name is printed");
    assert.ok(r.pieces > 10);
    assert.ok(r.widest <= 612 - 2 * 54, `a piece of the name is ${r.widest} wide`);
  });
  test("edge: the box's limit, 20,000 letters, too", async () => {
    await inject(p, "respond", { fileMethod: "efile" });
    const r = await make(p, "Q".repeat(20000));
    assert.ok(r.ms < 5000, `${Math.round(r.ms)} ms`);
    assert.ok(r.widest <= 612 - 2 * 54, `a piece of the name is ${r.widest} wide`);
  });
});

describe("BT152. Screen readers don't hear the arrow on every More", () => {
  const heard = q => q.locator("body").ariaSnapshot();
  test("a question's More and the footer's More free help are read without \"›\"", async () => {
    await reset(p); await pick(p, "respond"); await walk(p, "defenses");
    const t = await heard(p);
    assert.match(t, /group: More$/m);
    assert.doesNotMatch(t, /›/);
  });
  test("edge: the summary's flags and the what-fits sources too, and the arrow is still drawn", async () => {
    await inject(p, "respond", { phone: "" }); await p.evaluate(() => { mode = "summary"; render(); });
    assert.doesNotMatch(await heard(p), /›/);
    await p.evaluate(() => { triage = { kind: "smallclaims", canGo: "yes" }; mode = "triage"; render(); });
    const t = await heard(p);
    assert.match(t, /What the sources say, in full/);
    assert.doesNotMatch(t, /›/);
    assert.match(await p.evaluate(() => getComputedStyle(document.querySelector("details.more > summary"), "::after").content), /›/);
  });
});

describe("BT151. Answer boxes on screen with a phone sideways, and the long More doesn't open on hover", () => {
  // Each question of a form, drawn as the app draws it: where its answer starts, and how far down the page is.
  const screens = (q, key) => q.evaluate(async key => {
    const out = [];
    for (let i = 0; i < visible().length; i++) {
      cur = i; mode = "step"; returnToSummary = false; render();
      await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
      const el = app.querySelector(".opts, #ans, input[name=ans]");
      out.push({ id: visible()[cur].id, top: el.getBoundingClientRect().top, y: scrollY, h: innerHeight, header: document.querySelector("header.top").getBoundingClientRect().bottom });
    }
    return out;
  }, key);
  test("667x375: a new question starts just past the header, so the answer is on screen on all but the 5 longest", async () => {
    const q = await fresh({ viewport: { width: 667, height: 375 }, isMobile: true, hasTouch: true });
    const low = [];
    for (const key of ["respond", "appearance", "feewaiver", "continuance"]) {
      await inject(q, key);
      for (const s of await screens(q, key)) {
        assert.ok(s.y > 0 && s.header <= 8, `${key}:${s.id} starts past the header`);
        if (s.top > s.h - 40) low.push(`${key}:${s.id}`);
      }
    }
    assert.ok(low.length <= 5, low.join(" "));
    for (const id of ["spokeYet", "hoursPeriod", "monthlyHours", "payType"]) assert.ok(!low.some(x => x.endsWith(`:${id}`)), id);
    // Scrolling up shows the header, with Get help.
    await q.evaluate(() => scrollTo(0, 0));
    assert.ok(await q.isVisible("#helpBtn"));
    await q.context().close();
  });
  test("edge: a phone held upright and a computer still start each question at the top, header showing", async () => {
    for (const viewport of [{ width: 375, height: 667 }, { width: 1280, height: 900 }]) {
      const q = await fresh({ viewport });
      await inject(q, "continuance");
      for (const s of (await screens(q, "continuance")).slice(0, 6)) assert.equal(s.y, 0, `${viewport.width}: ${s.id}`);
      await q.context().close();
    }
  });
  test("computer: resting the mouse on the defenses More doesn't open it, so the box stays where it was; a click does", async () => {
    const q = await fresh({ viewport: { width: 1280, height: 900 } });
    await inject(q, "respond", { defenses: "" }); await jump(q, "defenses");
    const box = await q.locator("#ans").boundingBox();
    await q.hover('details[data-more="q:defenses"] > summary'); await q.waitForTimeout(700);
    assert.equal(await q.$eval('details[data-more="q:defenses"]', d => d.open), false);
    assert.equal((await q.locator("#ans").boundingBox()).y, box.y);
    await q.mouse.click(box.x + 20, box.y + 20); await q.keyboard.type("Paid in full");
    assert.equal(await q.inputValue("#ans"), "Paid in full");
    await q.click('details[data-more="q:defenses"] > summary');
    assert.equal(await q.$eval('details[data-more="q:defenses"]', d => d.open), true);
    await q.context().close();
  });
  test("edge: a short More (Related cases) still opens on hover", async () => {
    const q = await fresh({ viewport: { width: 1280, height: 900 } });
    await inject(q, "respond"); await jump(q, "related");
    await q.mouse.move(5, 5);
    await q.hover('details[data-more="q:related"] > summary'); await q.waitForTimeout(700);
    assert.equal(await q.$eval('details[data-more="q:related"]', d => d.open), true);
    await q.context().close();
  });
});

describe("BT129. Names and small wording that match", () => {
  const short = (q, key, title) => q.evaluate(([key, title]) => { const s = nextSteps(key, visibleAnswers()).find(x => x.title === title); return s.short || s.body; }, [key, title]);
  test("the name question uses the form's word, and the file-method answer is labeled as the question asks", async () => {
    await inject(p, "respond");
    const [name, file] = await p.evaluate(() => ["name", "fileMethod"].map(id => visible().find(s => s.id === id)));
    assert.equal(name.q, "What is your name?"); assert.equal(name.label, "Your name");
    assert.equal(file.q, "How will you file your forms?"); assert.equal(file.label, "How you'll file");
    await p.evaluate(() => { mode = "summary"; render(); });
    assert.doesNotMatch(await p.textContent("#app"), /full legal name|How you'll sign/);
  });
  test("the filing fee step says up front that a fee isn't usually charged for each document", async () => {
    await inject(p, "respond");
    assert.match(await short(p, "respond", "Filing fee"), /^Indiana Legal Help says a filing fee is generally charged only when a case is started, so it is not usually charged every time a document is filed, and that a fee waiver asks/);
  });
  test("the fee waiver's serving step says the case's forms are served, and what service is", async () => {
    await inject(p, "feewaiver");
    const t = await short(p, "feewaiver", "Serving the other party");
    assert.match(t, /^The fee waiver forms say there is no other party to serve\. For the forms that start your case, Indiana Legal Help says it's important that both sides receive official forms, called service of process,/);
  });
  test("the footer doesn't say the tool never suggests what to write, and the first screen links straight to the forms", async () => {
    await reset(p);
    const foot = await p.textContent("footer");
    assert.doesNotMatch(foot, /suggest what to write/);
    assert.match(foot, /This tool explains what each question means and never writes an answer for you\. It does not give legal advice and does not file anything with the court\./);
    assert.equal(await p.textContent("#moreJump"), "Pick a form directly");
    await p.click("#moreJump");
    assert.equal(await p.evaluate(() => document.activeElement.textContent), "Pick a form directly");
  });
});

describe("BT128. Each thing said once on question screens", () => {
  const screen = (q, id) => q.evaluate(id => { cur = visible().findIndex(s => s.id === id); mode = "step"; returnToSummary = false; render(); return document.querySelector(".qmain").textContent + " " + document.querySelector(".qside").textContent; }, id);
  const count = (t, re) => (t.match(re) || []).length;
  test("the continuance's case questions say optional once, and the agreement question says select one once", async () => {
    await inject(p, "continuance");
    for (const id of ["courtType", "caseNumber"]) {
      const t = await screen(p, id);
      assert.equal(count(t, /optional/gi), 1, id);
    }
    assert.equal(count(await screen(p, "otherAgreed"), /select one/g), 1);
    assert.equal(await p.textContent("#qhelp"), "Item 6 of the form asks whether they agreed.");
  });
  test("the continuance reason shows the form's own instruction first, on screen", async () => {
    await inject(p, "continuance");
    const t = await screen(p, "reason");
    assert.match(await p.textContent("#qhelp"), /^The form says: "Explain why you need more time or are not able to attend your hearing at the scheduled date and time\." /);
    assert.doesNotMatch(t, /can't tell you what to write/);
  });
  test("the Appearance's note about its page shows on its first question, not on every one; and again with the form shown", async () => {
    await inject(p, "appearance");
    const note = /That page is about the Answer\. The Appearance is part of its PDF, on pages 5 and 6\./;
    const ids = await p.evaluate(() => visible().map(s => s.id));
    assert.match(await screen(p, ids[0]), note);
    for (const id of ids.slice(1)) assert.doesNotMatch(await screen(p, id), note, id);
    await p.evaluate(() => { whereOpen = true; whereForm = sitKey; }); // as "Show it on the form" leaves it
    assert.match(await screen(p, ids[3]), note);
    await p.evaluate(() => { whereOpen = false; });
  });
  test("a skipped paragraph being taken as true is said on the first list's question and in the summary, which says why it's there", async () => {
    await inject(p, "respond");
    assert.equal(count(await screen(p, "admitted"), /take it as true|taken as true|skip as true/g), 1);
    assert.doesNotMatch(await p.evaluate(() => readyHtml("respond")), /as true/);
    await p.evaluate(() => { mode = "summary"; render(); });
    assert.match(await p.textContent("#app"), /The checks can't see the Complaint, so check that every paragraph number of it is in one of your three lists\./);
  });
});

describe("BT140. Small wording points on questions", () => {
  const help = (q, id) => q.evaluate(id => { cur = visible().findIndex(s => s.id === id); mode = "step"; returnToSummary = false; render(); return document.getElementById("qhelp").textContent; }, id);
  test("the case number says papers may label it Cause No., as the fee waiver form does", async () => {
    for (const form of ["respond", "continuance"]) {
      await inject(p, form);
      assert.match(await help(p, "caseNumber"), /Copy it exactly from your papers, which may label it "Cause No\." If you don't have them, ask the clerk's office\. Look up your case at mycase\.in\.gov/, form);
    }
  });
  test("related cases say what a party is, in the Small Claims Manual's words, on every form", async () => {
    for (const form of ["respond", "appearance", "continuance", "feewaiver"]) {
      await inject(p, form);
      assert.match(await help(p, "related"), /with the same parties\. The Small Claims Manual calls a party any person suing or being sued\./, form);
    }
  });
  test("the local rule question says what to choose if you don't know of one", async () => {
    await inject(p, "respond");
    assert.match(await help(p, "localRule"), /If you don't know of one, the form's first choice says that: "I am not aware of any additional information required by a local rule that I must provide\."$/);
  });
  test("plain words instead of \"what fits\", \"can't make ... after all\" and \"Found the title?\"", async () => {
    await reset(p);
    const first = await p.textContent("#app");
    assert.match(first, /I can't go to court on my court date/);
    assert.doesNotMatch(first, /can't make/);
    await p.evaluate(() => { triage = { kind: "debt", paper: "notice", canGo: "yes" }; mode = "triage"; render(); });
    let t = await p.textContent("#app");
    assert.match(await p.textContent("h1"), /^Small claims debt case: the forms to use$/);
    assert.match(t, /I can't go to court on my court date/);
    assert.doesNotMatch(t, /what fits|after all/);
    await p.evaluate(() => { triage = { kind: "debt", paper: "unsure" }; mode = "triage"; render(); });
    t = await p.textContent("#app");
    assert.match(t, /Did you find the title\?/);
    assert.doesNotMatch(t, /Found the title\?/);
  });
});

describe("BT147. Wage rounding and tiny hours", () => {
  const WAGE = { incomeKinds: ["wages"], payType: "salary", hoursPeriod: "month", monthlyHours: "160" };
  test("pay every two weeks: every exact half cent rounds the same way, up (none of $0.03 to $2,000 rounds down)", async () => {
    await inject(p, "feewaiver", { ...WAGE, payPeriod: "twoWeeks", payAmount: "0.27" });
    const bad = await p.evaluate(() => {
      const out = [];
      for (let c = 3; c <= 200000; c += 6) { // c x 26 / 12 is a whole cent and a half exactly when c is 3 more than a multiple of 6
        const want = (c * 13 + 3) / 6; // the half cent rounded up
        const got = wageCents({ ...visibleAnswers(), payAmount: (c / 100).toFixed(2) });
        if (got !== want) out.push(`${(c / 100).toFixed(2)}: ${got} not ${want}`);
      }
      return out.slice(0, 5);
    });
    assert.deepEqual(bad, []);
    // $0.27 every two weeks is 58.5 cents a month: $0.59, not $0.58.
    assert.equal(await p.evaluate(() => wages(visibleAnswers())), 0.59);
  });
  test("edge: per year and per week, and by the hour per week, the same", async () => {
    await inject(p, "feewaiver", { ...WAGE, payPeriod: "year", payAmount: "0.06" });
    assert.equal(await p.evaluate(() => wageCents(visibleAnswers())), 1); // 0.5 cent a month, up
    await inject(p, "feewaiver", { ...WAGE, payPeriod: "week", payAmount: "40000" });
    assert.equal(await p.evaluate(() => wages(visibleAnswers())), 173333.33);
    await inject(p, "feewaiver", { incomeKinds: ["wages"], payType: "hourly", hourlyRate: "0.03", hoursPeriod: "week", monthlyHours: "3" });
    assert.equal(await p.evaluate(() => wageCents(visibleAnswers())), 39); // 3 cents x 3 x 52 / 12 = 39 cents exactly
  });
  test("0.0000001 hours prints as digits, not \"1e-7\", on the summary and in the form", async () => {
    await inject(p, "feewaiver", { incomeKinds: ["wages"], payType: "hourly", hourlyRate: "12.50", hoursPeriod: "month", monthlyHours: "0.0000001" });
    const rows = await p.evaluate(() => SITUATIONS.feewaiver.fields(visibleAnswers()).filter(r => /^Hours/.test(r.label)).map(r => [r.value, r.pdf.map(x => x.value)]));
    assert.deepEqual(rows, [["0.0000001", ["0.0000001"]]]);
    await inject(p, "feewaiver", { incomeKinds: ["wages"], payType: "hourly", hourlyRate: "12.50", hoursPeriod: "week", monthlyHours: "0.0000001" });
    const week = await p.evaluate(() => JSON.stringify(SITUATIONS.feewaiver.fields(visibleAnswers()).filter(r => /^Hours/.test(r.label))));
    assert.doesNotMatch(week, /e-/);
  });
});

describe("BT112 follow-up. Both taps of a double tap before the first one's click (GitHub's WebKit run, 2026-12-09)", () => {
  // Real taps can't be held back in a test, so the page's own tap guard is given the order a busy phone gave it.
  const run = steps => p.evaluate(steps => {
    const out = [];
    for (const [what, x, y] of steps) {
      if (what === "down") document.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", clientX: x, clientY: y, bubbles: true }));
      else if (what === "click") out.push(secondTap({ clientX: x, clientY: y }));
      else if (what === "mouse") document.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "mouse", clientX: x, clientY: y, bubbles: true }));
      else screensDrawn++; // what the first click did: Continue drew the next question
    }
    return out;
  }, steps);
  test("down, down, click, draw, click: the second click is ignored", async () => {
    await reset(p); await pick(p, "appearance");
    assert.deepEqual(await run([["down", 200, 600], ["down", 200, 600], ["click", 200, 600], ["draw"], ["click", 200, 600]]), [false, true]);
  });
  test("the usual order (down, click, draw, down, click) still ignores the second, and a tap after it is let through", async () => {
    await reset(p); await pick(p, "appearance");
    assert.deepEqual(await run([["down", 200, 600], ["click", 200, 600], ["draw"], ["down", 200, 600], ["click", 200, 600], ["down", 200, 600], ["click", 200, 600]]), [false, true, false]);
    // And after the out-of-order pair: the next question's Continue, tapped at once, works.
    assert.deepEqual(await run([["mouse", 0, 0], ["down", 200, 600], ["down", 200, 600], ["click", 200, 600], ["draw"], ["click", 200, 600], ["down", 200, 600], ["click", 200, 600]]), [false, true, false]);
  });
  test("edge: taps far apart, or a mouse press in between, are all let through", async () => {
    await reset(p); await pick(p, "appearance");
    assert.deepEqual(await run([["down", 200, 600], ["down", 20, 100], ["click", 200, 600], ["draw"], ["click", 20, 100]]), [false, false]);
    assert.deepEqual(await run([["mouse", 0, 0], ["down", 200, 600], ["click", 200, 600], ["draw"], ["mouse", 200, 600], ["down", 200, 600], ["click", 200, 600]]), [false, false]);
    // A click with no tap near it (a key pressed on a button) isn't a tap's.
    assert.deepEqual(await run([["mouse", 0, 0], ["down", 200, 600], ["click", 200, 600], ["draw"], ["click", 0, 0]]), [false, false]);
  });
});

describe("BT129. One counter on a question: which question it is", () => {
  test("a question says \"Question 1 of N\" and no count of needed answers is shown", async () => {
    await reset(p); await pick(p, "appearance");
    const n = await p.evaluate(() => visible().length);
    assert.match(await p.textContent(".barlabel"), new RegExp(`Question 1 of ${n}$`));
    assert.equal(await p.locator(".barcount").count(), 0);
    assert.doesNotMatch(await p.evaluate(() => document.querySelector(".qmain").innerText), /needed answers/);
  });
  test("edge: the bar still fills with needed answers, and the summary still counts them", async () => {
    await reset(p); await pick(p, "appearance");
    await p.fill("#ans", VALUES.caseNumber); await p.click("#next");
    assert.ok(+(await p.getAttribute(".bar[role=progressbar]", "aria-valuenow")) > 0);
    await inject(p, "appearance");
    assert.match(await p.textContent(".barlabel"), /needed answers filled in/);
  });
});

describe("BT112 follow-up. A double tap on a slow phone, where the first tap's click takes long", () => {
  // Each click is made to take 700 ms, as on GitHub's WebKit runner: Playwright's next tap then comes after that click is
  // done, more than half a second after the first tap, but only 130 ms after the new question was drawn.
  const slowPhone = async (ms = 700) => {
    const q = await fresh({ viewport: { width: 375, height: 667 }, hasTouch: true });
    await q.evaluate(() => startSituation("respond"));
    await q.evaluate(ms => window.addEventListener("click", () => { const s = performance.now(); while (performance.now() - s < ms); }, true), ms);
    return q;
  };
  const tapNext = async (q, gap) => {
    const b = await q.locator("#next").boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    await q.touchscreen.tap(x, y); await q.waitForTimeout(gap); await q.touchscreen.tap(x, y); await q.waitForTimeout(1600);
  };
  test("two taps 130 ms apart on Continue, question after question: each moves on by one", async () => {
    const q = await slowPhone();
    for (let i = 0; i < 4; i++) {
      const s = await q.evaluate(() => ({ cur, id: visible()[cur].id, type: visible()[cur].type }));
      if (["text", "textarea", "email", "tel"].includes(s.type)) await q.fill("#ans", VALUES[s.id] ?? "x");
      await tapNext(q, 130);
      assert.equal(await q.evaluate(() => cur), s.cur + 1, `${s.id}: moved on by one`);
    }
    await q.context().close();
  });
  test("slower still, 1.3 s a click: the first tap is over a second old when the second comes, and it's still ignored", async () => {
    const q = await slowPhone(1300);
    await q.fill("#ans", VALUES.caseNumber);
    await tapNext(q, 130);
    assert.equal(await q.evaluate(() => visible()[cur].id), "caseConfirm");
    await q.context().close();
  });
  test("edge: a touch that became a scroll isn't taken for a tap", async () => {
    await reset(p); await pick(p, "appearance");
    assert.deepEqual(await p.evaluate(() => {
      const ev = (t, x, y) => document.dispatchEvent(new PointerEvent(t, { pointerType: "touch", pointerId: 7, clientX: x, clientY: y, bubbles: true }));
      taps = []; ev("pointerdown", 200, 600); ev("pointercancel", 200, 600);
      const left = taps.length;
      ev("pointerdown", 200, 600);
      return [left, secondTap({ clientX: 200, clientY: 600 })];
    }), [0, false]);
  });
  test("edge: a second tap 600 ms after the new question was drawn is a real tap, and moves on", async () => {
    const q = await slowPhone();
    await q.fill("#ans", VALUES.caseNumber);
    await tapNext(q, 600);
    assert.equal(await q.evaluate(() => cur), 2, "caseNumber, then the confirmation skipped by the second tap");
    await q.context().close();
  });
  // A probe on 2026-12-09, after GitHub's WebKit rerun of 7b92929: the page is busy for 700 ms just after the first tap's
  // click, so the second tap, sent 130 ms after the first, is handled only once the page is free, about 0.7 s later.
  // The guard goes by when a tap was sent. Where the browser gives a tap the time it was handled instead (WebKit), the
  // page can't tell this from a separate tap, so the test is skipped there.
  test("a page busy for 0.7 s after the first tap: the second tap, sent 130 ms later but handled after, is ignored", async t => {
    const q = await fresh({ viewport: { width: 375, height: 667 }, hasTouch: true });
    await q.evaluate(() => startSituation("respond"));
    await q.fill("#ans", VALUES.caseNumber);
    await q.evaluate(() => {
      window.__waited = [];
      addEventListener("pointerdown", e => { if (e.pointerType === "touch") __waited.push(performance.now() - e.timeStamp); }, true);
      addEventListener("click", () => { if (!window.__busy) { window.__busy = 1; setTimeout(() => { const s = performance.now(); while (performance.now() - s < 700); }, 10); } }, true);
    });
    const b = await q.locator("#next").boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    await q.touchscreen.tap(x, y); await q.waitForTimeout(130); await q.touchscreen.tap(x, y); await q.waitForTimeout(1200);
    const waited = await q.evaluate(() => __waited[1]);
    if (!(waited > 300)) {
      t.skip(`this browser gave the second tap the time it was handled (${Math.round(waited)} ms after its own time), so the page can't know it was sent earlier`);
      return q.context().close();
    }
    assert.equal(await q.evaluate(() => visible()[cur].id), "caseConfirm", `the second tap waited ${Math.round(waited)} ms, and was ignored`);
    await q.context().close();
  });
});
