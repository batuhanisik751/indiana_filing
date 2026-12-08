// Feature: what Indiana Legal Help's review asked us to look at.
//  - Upkeep: the stored forms and the facts the tool repeats (fees, the Help Desk) are watched against Indiana Legal
//    Help's site by scripts/watch-sources.mjs, and the repeated facts say when they were checked.
//  - Defenses: no longer tagged "Optional.", which can read as "skip it".
//  - Wages: hours per week or per month, and pay by salary or by the job, worked out into the form's hourly layout.
import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fresh, close, reset, pick, walk, inject, step, jump, answer, flagsFor, fieldRows, scoreMatchesFlags, editHere, pdfText, ROOT, SAVED } from "../lib.mjs";
import { loadSources, watch, pageText } from "../../scripts/watch-sources.mjs";

let p;
before(async () => { p = await fresh(); });
after(close);
const row = async label => ((await fieldRows(p)).find(([l]) => l === label || l.startsWith(`${label} (`)) || [])[1];
const quoted = () => p.evaluate(() => QUOTED);
const asOf = day => { const [y, m, d] = day.split("-"); return `As of ${m}/${d}/${y}`; };

// A made-up Indiana Legal Help on this machine: `pages(base)` gives each path's body, given the site's own address.
const PDF_FILE = path.join(ROOT, "forms/fee-waiver-packet-CCA-GF-0420-3012-3006-3007.pdf");
const GOOD = base => ({
  "/forms/": `<a href="${base}/form.pdf">Fee waiver</a>`,
  "/form.pdf": fs.readFileSync(PDF_FILE),
  "/fees/": "<p>The cost to file a new case in <b>civil court</b>: <strong>&#36;157</strong> .</p>",
});
async function watchWith(change = {}) {
  let base = "";
  const server = http.createServer((req, res) => {
    const body = { ...GOOD(base), ...change }[req.url];
    if (body === undefined) { res.writeHead(404); return res.end(); }
    res.writeHead(200); res.end(body);
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
  try {
    return await watch({
      forms: [{ key: "feeWaiverPacket", file: PDF_FILE, page: `${base}/forms/`, pdf: `${base}/form.pdf` }],
      quotes: [{ key: "fees", href: `${base}/fees/`, says: ["file a new case in civil court: $157"], checked: "2026-12-04" }],
    });
  } finally { await new Promise(r => server.close(r)); }
}

describe("Upkeep: the source watch", () => {
  test("it reads the three stored forms and the quoted facts from the app's own list", () => {
    const { forms, quotes } = loadSources();
    assert.deepEqual(forms.map(f => f.key), ["answerPacket", "feeWaiverPacket", "continuancePacket"]);
    for (const f of forms) {
      assert.ok(fs.existsSync(f.file), f.file);
      assert.match(f.page, /^https:\/\/indianalegalhelp\.org\//);
      assert.match(f.pdf, /^https:\/\/indianalegalhelp\.org\/wp-content\/uploads\/.+\.pdf$/);
    }
    assert.deepEqual(quotes.map(q => q.key), ["fees", "helpDesk", "serviceFaq", "evictionFaq", "trialRule3_1", "trialRule11_1", "trialRule41", "trialRule55",
      "trialRule86", "smallClaimsRule4", "adminRule8"]); // the rules too (BT116)
    for (const q of quotes) { assert.ok(q.says.length > 0); assert.match(q.checked, /^20\d\d-\d\d-\d\d$/); }
  });
  test("it passes when the page still links the same file and still says the quoted phrase", async () => {
    assert.deepEqual(await watchWith(), []);
  });
  test("it notices when the page no longer links the stored form", async () => {
    const problems = await watchWith({ "/forms/": "<a href=\"/other.pdf\">Fee waiver</a>" });
    assert.equal(problems.length, 1, problems.join("\n"));
    assert.match(problems[0], /^Form feeWaiverPacket: .* no longer links to .*form\.pdf\. Indiana Legal Help may have posted a new version\.$/);
  });
  test("it notices when the form on the site is a different file", async () => {
    const problems = await watchWith({ "/form.pdf": Buffer.from("%PDF-1.6 a revised form") });
    assert.ok(problems.some(x => /^Form feeWaiverPacket: .*form\.pdf is no longer the same file as forms[\\/]fee-waiver-packet.*\. Indiana Legal Help may have revised it\.$/.test(x)), problems.join("\n"));
  });
  test("it notices when a quoted fact changed, and says what to update", async () => {
    const problems = await watchWith({ "/fees/": "<p>The cost to file a new case in civil court: $172.</p>" });
    assert.ok(problems.includes(`Quoted fees: ${problems.find(x => x.startsWith("Quoted")).match(/http\S+/)[0]} no longer says "file a new case in civil court: $157" (last checked 2026-12-04). Update the tool's wording, then QUOTED.fees in app/official-forms.js.`), problems.join("\n"));
  });
  test("edge: a page that's gone is reported, not a crash", async () => {
    const problems = await watchWith({ "/fees/": undefined });
    assert.ok(problems.some(x => /^Quoted fees: .*\/fees\/ answered 404$/.test(x)), problems.join("\n"));
  });
  test("edge: a phrase split by tags, entities, curly quotes and a space before the period still matches", () => {
    assert.equal(pageText("<p>civil court: <b>&#36;157</b> .</p>"), " civil court: $157. ");
    assert.equal(pageText("It’s&nbsp;open <script>var x = 'hidden';</script>weekdays"), "It's open weekdays");
  });
});

describe("Upkeep: repeated facts say when they were checked", () => {
  test("the Help Desk text in What to do next says when it was checked", async () => {
    await inject(p, "respond");
    const { helpDesk } = await quoted();
    const s = await p.evaluate(() => nextSteps(sitKey, visibleAnswers()).find(x => x.title === "Get free help"));
    assert.ok(s.body.includes(`${asOf(helpDesk.checked)}, Indiana Legal Help says the Indiana Legal Help Desk is open weekdays from 10am to 2pm ET`), s.body);
  });
  test("the footer, which works without the scripts, gives the same checked date", async () => {
    const { helpDesk } = await quoted();
    const [y, m, d] = helpDesk.checked.split("-");
    const html = fs.readFileSync(path.join(ROOT, "form-builder-mvp.html"), "utf8");
    assert.match(html, new RegExp(`\\(Indiana Legal Help, as of ${m}/${d}/${y}\\)</li>`));
  });
  test("the fee waiver's fee step says when the fees were checked and to ask the clerk", async () => {
    await inject(p, "feewaiver");
    const { fees } = await quoted();
    const s = await p.evaluate(() => nextSteps(sitKey, visibleAnswers()).find(x => x.title === "File these with the forms that start your case"));
    assert.ok(s.short.startsWith(`${asOf(fees.checked)}, Indiana Legal Help says the fee to start a civil case is $157, or $185 with sheriff service`), s.short);
    assert.match(s.short, /fees differ by kind of case and county: ask the clerk\./);
    assert.ok(s.body.startsWith(`${asOf(fees.checked)}, Indiana Legal Help says the fee to start a new civil case is $157`), s.body);
  });
  test("edge: every dollar figure the tool gives as a fee is one the watch checks", async () => {
    await inject(p, "feewaiver");
    const { fees } = await quoted();
    const said = await p.evaluate(() => nextSteps(sitKey, visibleAnswers()).map(x => `${x.short || ""} ${x.body}`).join(" "));
    const figures = [...new Set(said.match(/\$\d+(?:,\d{3})*(?:\.\d\d)?/g))];
    assert.ok(figures.length >= 2, figures.join());
    for (const f of figures) assert.ok(fees.says.some(s => s.includes(f)), `${f} isn't in QUOTED.fees.says`);
  });
});

describe("Defenses aren't tagged Optional", () => {
  test("the question says why defenses matter and how to say there are none", async () => {
    await reset(p); await pick(p, "respond"); await walk(p, "defenses");
    const need = await p.textContent("#qneed");
    assert.doesNotMatch(need, /Optional/);
    assert.equal(need, "Important: the Answer instructions say that if you do not list your defenses now, you may lose your right to use them later in the case. If you have none, type None.");
  });
  test("it still doesn't block: skipping goes on, and the summary still flags it", async () => {
    await p.fill("#ans", ""); await p.click("#next");
    assert.notEqual(await step(p), "defenses");
    await inject(p, "respond", { defenses: "" });
    assert.match((await flagsFor(p, "defenses"))[0] || "", /^check\|Your defenses\|/);
  });
  test("editing it in place on the summary says the same, not Optional", async () => {
    await inject(p, "respond");
    await editHere(p, "defenses");
    const need = await p.textContent("#ieNeed");
    assert.doesNotMatch(need, /Optional/);
    assert.match(need, /^Important: the Answer instructions say that if you do not list your defenses now/);
  });
  test("edge: other optional questions still say Optional.", async () => {
    await reset(p); await pick(p, "respond"); await walk(p, "fax");
    assert.equal(await p.textContent("#qneed"), "Optional.");
  });
});

// Fee waiver answers with only wages, so Total Income is the wages.
const WAGES = { incomeKinds: "wages", expenseKinds: "none" };

describe("Wages: hours per week or per month", () => {
  test("after the wage, it asks whether the hours are per week or per month, then asks in those words", async () => {
    await reset(p); await pick(p, "feewaiver");
    await walk(p, "incomeKinds"); await answer(p, "wages");
    assert.equal(await step(p), "payType");
    await answer(p, "hourly");
    assert.equal(await step(p), "hourlyRate"); await answer(p, "12.50");
    assert.equal(await step(p), "hoursPeriod");
    assert.equal(await p.textContent("#q"), "Do you know the hours worked per week or per month?");
    await answer(p, "week");
    assert.equal(await p.textContent("#q"), "About how many hours are worked per week?");
  });
  test("40 hours a week prints as 173.33 hours a month, and wages as $12.50 times 40 times 52 over 12", async () => {
    await inject(p, "feewaiver", { ...WAGES, hourlyRate: "12.50", hoursPeriod: "week", monthlyHours: "40" });
    assert.equal(await row("Hours per month (worked out from hours per week)"), "173.33 (40 a week)");
    // $2,166.67, not $12.50 times a rounded 173 hours ($2,162.50): the wages count in this sworn form's Total Income.
    assert.equal(await row("Wages per month (worked out for you)"), "$2,166.67");
    assert.equal(await row("6. and Total Income"), "$2,166.67");
    const text = await pdfText(p);
    assert.match(text, /\b173\.33\b/);
    assert.match(text, /2,166\.67/);
  });
  test("hours per month print as typed, as before", async () => {
    await inject(p, "feewaiver", { ...WAGES, hourlyRate: "12.50", hoursPeriod: "month", monthlyHours: "80.5" });
    assert.equal(await row("Hours per month"), "80.5");
    assert.equal(await row("Wages per month (worked out for you)"), "$1,006.25");
  });
  test("skipped, the hours are per month, as the next question then asks, and nothing is flagged Missing", async () => {
    await inject(p, "feewaiver", { ...WAGES, hourlyRate: "12.50", hoursPeriod: "", monthlyHours: "160" });
    assert.equal(await row("Hours per month"), "160");
    assert.equal(await row("Wages per month (worked out for you)"), "$2,000.00");
    assert.equal(await row("6. and Total Income"), "$2,000.00");
    assert.deepEqual(await flagsFor(p, "hoursPeriod"), []);
    assert.equal(await scoreMatchesFlags(p), true);
  });
  test("edge: marked \"I'm not sure\", the wages wait for it, and the total says what it's waiting for", async () => {
    await inject(p, "feewaiver", { ...WAGES, hourlyRate: "12.50", hoursPeriod: "", monthlyHours: "40" }, { hoursPeriod: true });
    assert.equal(await row("Hours per month"), "Left blank until you say whether the hours are per week or per month");
    assert.equal(await row("Wages per month (worked out for you)"), "Left blank");
    assert.equal(await row("6. and Total Income"), "Left blank until you say whether the hours are per week or per month");
    assert.deepEqual((await flagsFor(p, "monthlyHours")).filter(f => /hours a week/.test(f)), [], "no low-hours question while it's unsure");
    assert.equal(await scoreMatchesFlags(p), true);
  });
  test("edge: a fee waiver saved before the per-week choice was added keeps its wages", async () => {
    const q = await fresh();
    await q.evaluate(k => { localStorage.setItem("icfh-save-pref", "on"); localStorage.setItem(k, JSON.stringify({ v: 1, sitKey: "feewaiver", answers: { incomeKinds: "wages", expenseKinds: "none", hourlyRate: "12.50", monthlyHours: "160" }, unsure: {}, savedAt: Date.now() - 864e5 })); }, SAVED);
    await q.reload(); await q.waitForSelector("#resume");
    await q.click("#resume >> text=Continue");
    await q.waitForFunction(() => sitKey === "feewaiver");
    assert.equal(await q.evaluate(() => wages(visibleAnswers())), 2000);
    assert.deepEqual(await q.evaluate(() => runChecks().filter(f => /^(hoursPeriod|monthlyHours)$/.test(f.fix)).map(f => f.title)), []);
    await q.context().close();
  });
  test("edge: more than 168 hours a week is flagged, and 744 a month still is", async () => {
    await inject(p, "feewaiver", { ...WAGES, hourlyRate: "12.50", hoursPeriod: "week", monthlyHours: "170" });
    assert.match((await flagsFor(p, "monthlyHours"))[0] || "", /^check\|Hours worked\|A week has at most 168 hours/);
    await inject(p, "feewaiver", { ...WAGES, hourlyRate: "12.50", hoursPeriod: "month", monthlyHours: "170" });
    assert.deepEqual(await flagsFor(p, "monthlyHours"), []);
    await inject(p, "feewaiver", { ...WAGES, hourlyRate: "12.50", hoursPeriod: "month", monthlyHours: "800" });
    assert.match((await flagsFor(p, "monthlyHours"))[0] || "", /^check\|Hours worked\|A month has at most 744 hours/);
  });
});

describe("Wages: paid a salary or by the job", () => {
  test("a salary asks which amount of pay is known, then that amount in those words", async () => {
    await reset(p); await pick(p, "feewaiver");
    await walk(p, "incomeKinds"); await answer(p, "wages");
    await answer(p, "salary");
    assert.equal(await step(p), "payPeriod");
    await answer(p, "year");
    assert.equal(await step(p), "payAmount");
    assert.equal(await p.textContent("#q"), "How much is paid per year, before taxes?");
    await answer(p, "52,000");
    assert.equal(await step(p), "hoursPeriod");
  });
  test("$52,000 a year at 40 hours a week: wages are the month's pay, $4,333.33, at $25.00 an hour for 173.33 hours", async () => {
    await inject(p, "feewaiver", { ...WAGES, payType: "salary", payPeriod: "year", payAmount: "52000", hoursPeriod: "week", monthlyHours: "40" });
    assert.equal(await row("Wages per hour (worked out from your pay)"), "$25.00");
    assert.equal(await row("Hours per month (worked out from hours per week)"), "173.33 (40 a week)");
    assert.equal(await row("Wages per month (worked out for you)"), "$4,333.33");
    assert.equal(await row("6. and Total Income"), "$4,333.33");
    const text = await pdfText(p);
    assert.match(text, /25\.00/);
    assert.match(text, /4,333\.33/);
  });
  test("edge: $40,000 a year is $3,333.33 a month on the sworn form, not the rounded rate times the rounded hours", async () => {
    await inject(p, "feewaiver", { ...WAGES, payType: "salary", payPeriod: "year", payAmount: "40,000", hoursPeriod: "week", monthlyHours: "40" });
    assert.equal(await row("Wages per month (worked out for you)"), "$3,333.33");
    assert.equal(await row("Wages per hour (worked out from your pay)"), "$19.23");
    for (const [period, amount, month] of [["week", "800", "$3,466.67"], ["twoWeeks", "1,600", "$3,466.67"], ["month", "3,000", "$3,000.00"]]) {
      await inject(p, "feewaiver", { ...WAGES, payType: "job", payPeriod: period, payAmount: amount, hoursPeriod: "month", monthlyHours: "160" });
      assert.equal(await row("Wages per month (worked out for you)"), month, `${amount} ${period}`);
    }
  });
  test("by the job, $1,200 every two weeks at 30 hours a week: $2,600 a month over 130 hours is $20.00 an hour", async () => {
    await inject(p, "feewaiver", { ...WAGES, payType: "job", payPeriod: "twoWeeks", payAmount: "1,200", hoursPeriod: "week", monthlyHours: "30" });
    assert.equal(await row("Wages per hour (worked out from your pay)"), "$20.00");
    assert.equal(await row("Wages per month (worked out for you)"), "$2,600.00");
  });
  test("a salary's hourly figure is worked out, so it can't be tapped to change on the form", async () => {
    await inject(p, "feewaiver", { ...WAGES, payType: "salary", payPeriod: "month", payAmount: "3000", hoursPeriod: "month", monthlyHours: "160" });
    const from = await p.evaluate(() => SITUATIONS[sitKey].fields(visibleAnswers()).find(r => r.label === "Wages per hour (worked out from your pay)").from);
    assert.deepEqual(from, ["payAmount", "payPeriod", "hoursPeriod", "monthlyHours"]);
    assert.equal(await row("Wages per month (worked out for you)"), "$3,000.00");
  });
  test("left without how often it's paid, the wages wait and it's flagged Missing", async () => {
    await inject(p, "feewaiver", { ...WAGES, payType: "salary", payPeriod: "", payAmount: "3000", hoursPeriod: "month", monthlyHours: "160" });
    assert.equal(await row("Wages per hour (worked out from your pay)"), "Left blank");
    assert.equal(await row("6. and Total Income"), "Left blank until you say which amount of pay you know");
    assert.match((await flagsFor(p, "payPeriod"))[0] || "", /^missing\|How often the pay is counted\|/);
    assert.equal(await scoreMatchesFlags(p), true);
  });
  test("edge: wages checked with no pay entered asks for the pay, not an hourly wage", async () => {
    await inject(p, "feewaiver", { ...WAGES, payType: "salary", payPeriod: "month", payAmount: "", hourlyRate: "" });
    assert.match((await flagsFor(p, "payAmount"))[0] || "", /^missing\|Pay before taxes\|You said you or someone you support gets wages, but no pay is entered/);
    assert.deepEqual(await flagsFor(p, "hourlyRate"), []);
    assert.equal(await scoreMatchesFlags(p), true);
  });
  test("edge: pay that works out to $100 an hour or more is flagged to check the amount and how often it's paid", async () => {
    await inject(p, "feewaiver", { ...WAGES, payType: "salary", payPeriod: "month", payAmount: "52000", hoursPeriod: "week", monthlyHours: "40" });
    assert.match((await flagsFor(p, "payAmount"))[0] || "", /^check\|Pay before taxes\|\$52,000\.00 per month for 173\.33 hours a month works out to \$300\.01 an hour/);
  });
  test("edge: skipping how wages are paid asks for the hourly wage, as before", async () => {
    await reset(p); await pick(p, "feewaiver");
    await walk(p, "incomeKinds"); await answer(p, "wages");
    await p.click("#next");
    assert.equal(await step(p), "hourlyRate");
    await inject(p, "feewaiver", { ...WAGES, payType: "", hourlyRate: "12.50", hoursPeriod: "month", monthlyHours: "80" });
    assert.equal(await row("Wages per hour"), "$12.50");
    assert.equal(await row("6. and Total Income"), "$1,000.00");
  });
  test("edge: switching from a salary back to hourly drops the salary from the form", async () => {
    await inject(p, "feewaiver", { ...WAGES, payType: "hourly", payPeriod: "year", payAmount: "52000", hourlyRate: "12.50", hoursPeriod: "month", monthlyHours: "80" });
    assert.equal(await row("Wages per hour"), "$12.50");
    assert.equal(await row("Wages per month (worked out for you)"), "$1,000.00");
    assert.ok(!(await fieldRows(p)).some(([, v]) => /52,000|25\.05/.test(v)));
  });
});

describe("Wages: hours that may be per week, given as per month", () => {
  // The review: 40 typed as hours per month, when it was 40 a week, counted about a quarter of the wages with no word.
  test("40 hours per month asks whether 40 is per week, and its Fix opens the per-week-or-month question", async () => {
    await inject(p, "feewaiver", { ...WAGES, hourlyRate: "12.50", hoursPeriod: "month", monthlyHours: "40" });
    const [flag] = (await p.evaluate(() => runChecks().filter(f => f.fix === "hoursPeriod")));
    assert.equal(flag.level, "check");
    assert.equal(flag.why, "40 hours a month is about 9 hours a week, and this number goes into the wages on this sworn form. If 40 is the hours worked per week, choose Per week, so the form counts about 173 hours a month. If 40 a month is right, choose Per month again."); // BT146
    assert.equal(await scoreMatchesFlags(p), true);
  });
  test("edge: the same when the per-week question was skipped, and on a salary", async () => {
    await inject(p, "feewaiver", { ...WAGES, hourlyRate: "12.50", hoursPeriod: "", monthlyHours: "40" });
    assert.match((await p.evaluate(() => runChecks().filter(f => f.fix === "hoursPeriod").map(f => f.why))).join(), /If 40 a month is right, choose Per month\.$/); // skipped: not "again" (BT146)
    await inject(p, "feewaiver", { ...WAGES, payType: "salary", payPeriod: "month", payAmount: "3000", hoursPeriod: "month", monthlyHours: "40" });
    assert.equal((await p.evaluate(() => runChecks().filter(f => f.fix === "hoursPeriod").length)), 1);
  });
  test("edge: 61 hours a month, 40 hours per week, and no hours at all ask nothing", async () => {
    for (const over of [{ hoursPeriod: "month", monthlyHours: "61" }, { hoursPeriod: "week", monthlyHours: "40" }, { hoursPeriod: "month", monthlyHours: "0" }]) {
      await inject(p, "feewaiver", { ...WAGES, hourlyRate: "12.50", ...over });
      assert.deepEqual(await p.evaluate(() => runChecks().filter(f => f.fix === "hoursPeriod").map(f => f.why)), [], JSON.stringify(over));
    }
  });
  test("edge: \"How this tool checks your answers\" lists it", async () => {
    assert.match(await p.evaluate(() => checksHowFor("feewaiver").find(c => c.title === "Amounts").says), /60 or fewer hours a month, which may be hours per week/);
  });
  test("edge: the per-week question says what skipping it means", async () => {
    await reset(p); await pick(p, "feewaiver");
    await walk(p, "incomeKinds"); await answer(p, "wages"); await answer(p, "hourly"); await answer(p, "12.50");
    assert.equal(await step(p), "hoursPeriod");
    assert.equal(await p.textContent("#qneed"), "If you skip this, the next question asks for the hours per month.");
    // The help says how a weekly number becomes a month's, as the form prints it: 40 a week is 173.33, not 173.
    assert.match(await p.textContent("#qhelp"), /52 weeks divided by 12 months, to the hundredth of an hour\)\./);
    await p.click("#next");
    assert.equal(await p.textContent("#q"), "About how many hours are worked per month?");
  });
});

describe("Wages: Edit on a worked-out row opens the question it comes from", () => {
  // Found by hand: a box in the row's place held the answer behind it, not what the row shows: a yearly salary under
  // "Wages per hour (worked out from your pay)", 40 hours a week under "Hours per month", the hours under "Wages per month".
  const button = label => p.locator("dl.vals > div", { hasText: label }).locator("[data-fix]").first();
  const editRow = async label => {
    await p.evaluate(() => { const d = document.querySelector('details[data-more="answers"]'); if (d) d.open = true; });
    return [await button(label).getAttribute("data-inline"), await button(label).getAttribute("data-fix")];
  };
  const SALARY = { ...WAGES, payType: "salary", payPeriod: "year", payAmount: "40000", hoursPeriod: "week", monthlyHours: "40" };
  test("a salary's worked-out wages per hour opens the pay question, in its own words", async () => {
    await inject(p, "feewaiver", SALARY);
    assert.deepEqual(await editRow("Wages per hour (worked out from your pay)"), [null, "payAmount"]);
    await button("Wages per hour (worked out from your pay)").click();
    assert.equal(await step(p), "payAmount");
    assert.equal(await p.textContent("#q"), "How much is paid per year, before taxes?");
    assert.equal(await p.inputValue("#ans"), "40000");
  });
  test("hours per week worked out as a month's opens the hours question, which says per week", async () => {
    await inject(p, "feewaiver", SALARY);
    assert.deepEqual(await editRow("Hours per month (worked out from hours per week)"), [null, "monthlyHours"]);
    await button("Hours per month (worked out from hours per week)").click();
    assert.equal(await p.textContent("#q"), "About how many hours are worked per week?");
  });
  test("edge: the wages per month and Total Income rows open questions too, and answers shown as typed still edit in place", async () => {
    await inject(p, "feewaiver", { ...WAGES, hourlyRate: "12.50", hoursPeriod: "month", monthlyHours: "160" });
    assert.equal((await editRow("Wages per month (worked out for you)"))[0], null);
    assert.equal((await editRow("6. and Total Income"))[0], null);
    assert.deepEqual(await editRow("Hours per month"), ["1", "monthlyHours"]);
    assert.deepEqual(await editRow("Wages per hour"), ["1", "hourlyRate"]);
  });
  test("edge: a salary with 0 hours leaves the wages per hour blank, not $0.00, and says why", async () => {
    await inject(p, "feewaiver", { ...SALARY, payPeriod: "month", payAmount: "3000", monthlyHours: "0" });
    assert.equal(await row("Wages per hour (worked out from your pay)"), "Left blank (no hours worked to divide the pay by)");
    assert.equal(await row("Wages per month (worked out for you)"), "$3,000.00");
    assert.match((await flagsFor(p, "monthlyHours"))[0] || "", /^check\|Hours worked\|The form lists wages as dollars per hour times hours per month\. With 0 hours worked/);
    assert.equal(await scoreMatchesFlags(p), true);
  });
});
