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
    assert.match(await card.textContent(), /The Small Claims Manual says Notice of Claim forms are available from the clerk's office without charge\./); // BT139
    await card.click();
    assert.equal(await p.evaluate(() => sitKey), "feewaiver");
  });
  test("the first question says this tool fills only the fee waiver, and names the Notice of Claim, with its source", async () => {
    assert.equal(await step(p), "county");
    assert.match(await p.textContent("#qhelp"), /^This tool fills only the fee waiver, which you file with the forms that start your case\. For small claims, the Small Claims Manual says that's a Notice of Claim, free from the clerk's office\./);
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
    // BT128: the form's own instruction first, on screen, not under More.
    assert.equal(await p.textContent("#qhelp"), "The form says: \"Explain why you need more time or are not able to attend your hearing at the scheduled date and time.\" Indiana Legal Help's instructions say you need \"a good reason, which you need to show by giving proof, like a written statement,\" and that the court decides.");
    assert.equal(await p.locator("#qmore").count(), 0);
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
    assert.deepEqual(flags, ["check|Spoke to the other party|Item 6 of this sworn form will still print \"I spoke to the other party involved in this case about filing this continuance with the court on\" with the date blank, though you said you haven't spoken to them yet. Both of its choices about whether they agreed also say you spoke to them, so neither is checked. If you can't reach them, you can ask free legal help what to do."]);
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
      "Indiana Legal Help says a written Answer usually isn't filed in small claims court. Its instructions call the Appearance a form that tells the court and the other party how to contact you: filing it is separate from going to court on your Notice of Claim's date.",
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
    assert.equal((await lead())[2], "You said you can't go on that date. The Verified Motion for Continuance asks the court for a new date. Indiana Legal Help says only an order signed by the judge can change your court date, so until then it stands."); // BT127
  });
  test("a complaint: the twenty days, and what the Answer and the Appearance are, in the instructions' words", async () => {
    await result("debt", "complaint");
    assert.deepEqual(await lead(), [
      "A Complaint starts a lawsuit against you, Indiana Legal Help's Answer instructions say. They say you generally have twenty days to file your Answer once you've received the Complaint.",
      "In the Answer, they say, you tell the court which parts of the Complaint you agree with, disagree with, or aren't sure about. The Appearance tells the court and the other party how to contact you.",
      "If your papers also give a court date, go to court on that date: Indiana Legal Help says only an order signed by the judge can change it.",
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

describe("Defenses: the Answer instructions' own examples, word for word, on the question", () => {
  // The list was only in an outside PDF, so a first-time user would likely type None or something vague.
  test("More on the defenses question has the instructions' definition and all seven examples, quoted, never suggested", async () => {
    await reset(p); await pick(p, "respond"); await walk(p, "defenses");
    assert.match(await p.textContent("#qhelp"), /The instructions' common examples are under More; for some, they say you may want to speak with a lawyer\. This tool can't tell you which defenses apply to you\./);
    const more = p.locator("#qmore");
    assert.match(await more.locator("p").textContent(), /^The Answer instructions define defenses as “legal reasons why you should win the case or face reduced damages, even if some of the things the Plaintiff says in the Complaint are true,” and say: “Common examples of defenses include:”$/);
    const items = await more.locator("li").allTextContents();
    assert.equal(items.length, 7);
    assert.deepEqual(items.map(x => x.match(/^“([^:]+):/)[1]), ["The Plaintiff waited too long", "It’s the Plaintiff’s fault too", "No legal claim", "You already settled", "Wrong Court", "You were tricked into the agreement (Fraud)", "Unreasonable delay (Laches)"]);
    assert.ok(items.every(x => x.startsWith("“") && x.endsWith("”")), "each is a quote");
  });
  test("edge: each example is on page 3 of the Answer instructions, word for word", async () => {
    const missing = await p.evaluate(async () => {
      await loadPreviewTools(); await loadPdfTools(OFFICIAL.answerPacket.file);
      const doc = await whereDoc(OFFICIAL.answerPacket.file);
      const flat = s => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^a-z0-9]/gi, "").toLowerCase();
      // In the Laches example the PDF maps its joined letters to other characters ("PlainHff", "forgoOen"); the page shows
      // "Plaintiff" and "forgotten", as elsewhere in the same file.
      const page = flat((await (await doc.getPage(3)).getTextContent()).items.map(x => x.str).join(" ").replace(/PlainHff/g, "Plaintiff").replace(/forgoOen/g, "forgotten"));
      return SITUATIONS.respond.steps().find(s => s.id === "defenses").more.slice(1).map(x => x.replace(/^“|”$/g, "")).filter(x => !page.includes(flat(x)));
    });
    assert.deepEqual(missing, []);
  });
});

describe("Signing under oath, said where the signing date is asked", () => {
  // The Verified Motions end "I affirm under penalties for perjury...", but no question said so.
  const signHelp = async form => { await reset(p); await pick(p, form); await walk(p, "signDate"); return p.textContent("#qhelp"); };
  test("the fee waiver and the continuance quote their oath, and \"perjury\" in it shows the instructions' definition", async () => {
    assert.ok((await signHelp("feewaiver")).endsWith(`You sign the Verified Motion for Fee Waiver under oath: it ends, "I affirm under penalties for perjury that the foregoing representations and statements are true."`));
    await p.locator("#qhelp .term", { hasText: "perjury" }).click();
    assert.match(await p.textContent("#termbox"), /^Perjury: “When a person makes a false statement under oath/);
    assert.ok((await signHelp("continuance")).endsWith(`You sign the Verified Motion for Continuance under oath: it ends, "I affirm under penalties for perjury that the statements above are true."`));
  });
  test("edge: the Answer and the Appearance alone, which have no oath, don't say so", async () => {
    for (const form of ["respond", "appearance"]) assert.doesNotMatch(await signHelp(form), /perjury|oath/, form);
  });
});

describe("Sending a copy: two sources that describe mail differently, said plainly", () => {
  test("it says the instructions describe certified mail under First Class mail, quotes the Service FAQ, and gives its first step", async () => {
    await inject(p, "respond");
    const s = await nextStep("Send a copy to the other party");
    assert.match(s.body, /They list three ways: First Class U\.S\. mail, Hand Delivery \(paying a sheriff or private company to deliver them\), and Indiana's E-Filing System, but under First Class U\.S\. mail they describe certified mail: paying to have the clerk send the forms by certified mail\./);
    assert.match(s.body, /Indiana Legal Help's Service FAQ lists these as two different ways: mail, "placing them in an envelope, with enough stamps," and certified mail sent by the clerk, along with sheriff service and a private process server\. Its first step is to call the clerk or court where you are filing and ask what your service options are and what each one costs\./);
  });
});

describe("Which court, which county, which case type", () => {
  test("the case type question lists the civil types in Administrative Rule 8's own words, and links the rule", async () => {
    await reset(p); await pick(p, "feewaiver"); await walk(p, "fwCaseType");
    assert.match(await p.textContent("#qmore"), /Among the case types Administrative Rule 8\(B\)\(3\) lists: SC \(Small Claim\), under Small Claims Case Types, and among its Civil Case Types, CC \(Civil Collection\), CT \(Civil Tort\), PL \(Civil Plenary: all civil cases except those otherwise specifically designated\), MI \(Miscellaneous, like a change of name\) and EV \(Petition for Eviction\)\./);
    assert.equal(await p.getAttribute("#qhelp a[href*='admin/rule8']", "href"), "https://rules.incourts.gov/Content/admin/rule8/current.htm");
  });
  test("the court question says the cause number is the case number, and the county question gives the Small Claims Manual's list", async () => {
    await reset(p); await pick(p, "feewaiver");
    assert.match(await p.textContent("#qmore"), /For small claims, the Small Claims Manual says the Small Claims Rules make the right county one of these: where the transaction or occurrence took place, where the obligation or debt was incurred, where it is to be performed, where the defendant lives, or where the defendant works when the claim is filed\./);
    await walk(p, "fwCourtType");
    assert.match(await p.textContent("#qhelp"), /leave the cause number \(the case number\) blank/);
  });
  test("Marion County: the township court you named is the one listed, not all nine", async () => {
    const towns = async courtTypeOther => {
      await inject(p, "appearance", { county: "Marion", courtType: "other", courtTypeOther, fileMethod: "paper", caseNumber: "49K08-2611-SC-001234" }); // Wayne's number in Administrative Rule 8 (BT141)
      return p.evaluate(() => nextSteps(sitKey, visibleAnswers()).map(x => x.body).join(" "));
    };
    const named = await towns("Wayne Township Small Claims");
    assert.match(named, /The one you named: Wayne Township, 5401 W\. Washington St\., Indianapolis, IN 46241 \(317-241-9573\)\./);
    assert.doesNotMatch(named, /Pike Township/);
    const unnamed = await towns("Small Claims");
    for (const t of ["Center", "Decatur", "Franklin", "Lawrence", "Perry", "Pike", "Warren", "Washington", "Wayne"]) assert.match(unnamed, new RegExp(`${t} Township, `));
  });
});

describe("Smaller things a first-time user tripped on", () => {
  test("the fee waiver's household questions, flagged Missing when blank, say they're needed, not Optional", async () => {
    await reset(p); await pick(p, "feewaiver"); await walk(p, "adults");
    assert.equal(await p.textContent("#qneed"), "Needed. If you skip it, it's flagged at the end.");
    await inject(p, "feewaiver", { adults: "" });
    assert.match((await p.evaluate(() => runChecks().filter(f => f.fix === "adults").map(f => f.level)))[0] || "", /^missing$/);
  });
  test("the second Attorney General question says how it differs from the first", async () => {
    await reset(p); await pick(p, "feewaiver"); await walk(p, "acp");
    assert.match(await p.textContent("#qhelp"), /^Not the same as the last question\. The Attorney General's office says program participants/);
  });
  test("the date of service says what it is", async () => {
    await reset(p); await pick(p, "continuance"); await walk(p, "svc1Date");
    assert.equal(await p.textContent("#qhelp"), "The form asks for the date of service: the date you send or give them their copy. Indiana Legal Help's instructions say you must say when you gave them the copies and how.");
  });
});

describe("After the download: the steps to keep or print, and who gets a copy", () => {
  // The next steps couldn't be printed or saved (the page prints only a note), and "Send a copy" didn't name the
  // people already entered.
  test("each summary offers the steps as their own PDF, which says it isn't a court form", async () => {
    for (const form of ["respond", "appearance", "continuance", "feewaiver"]) {
      await inject(p, form);
      await p.waitForFunction(() => pdfState.result && !pdfState.busy, null, { timeout: 120000 });
      assert.equal(await p.textContent(".stepsave"), "Save or print these steps (PDF) Not a court form: don't file it.", form);
    }
  });
  test("the PDF has every step in order, its full text and sources, and nothing of it gets into the court forms", async () => {
    await inject(p, "respond");
    await p.waitForFunction(() => pdfState.result && !pdfState.busy, null, { timeout: 120000 });
    const steps = await p.evaluate(() => nextSteps(sitKey, visibleAnswers()));
    const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#saveSteps")]);
    assert.equal(dl.suggestedFilename(), "What-to-do-next-Respond-to-a-debt-lawsuit.pdf".replace("Respond-to-a-debt-lawsuit", await p.evaluate(() => fileStem(SITUATIONS.respond.title))));
    const text = await p.evaluate(async b64 => {
      await loadPreviewTools();
      const doc = await pdfjsLib.getDocument({ data: Uint8Array.from(atob(b64), c => c.charCodeAt(0)) }).promise;
      let all = "";
      for (let i = 1; i <= doc.numPages; i++) all += (await (await doc.getPage(i)).getTextContent()).items.map(x => x.str).join(" ") + " ";
      return all.replace(/\s+/g, " ");
    }, (await (await import("node:fs")).promises.readFile(await dl.path())).toString("base64"));
    assert.match(text, /This is not a court form: don't file it\./);
    let at = 0;
    steps.forEach((s, i) => { const k = text.indexOf(`${i + 1}. ${s.title}`, at); assert.ok(k >= at, `step ${i + 1} in order: ${s.title}`); at = k; });
    assert.match(text, /Sources: /);
    const court = await p.evaluate(async () => {
      const doc = await pdfjsLib.getDocument({ data: pdfState.result.all.slice() }).promise;
      let all = "";
      for (let i = 1; i <= doc.numPages; i++) all += (await (await doc.getPage(i)).getTextContent()).items.map(x => x.str).join(" ") + " ";
      return all;
    });
    assert.doesNotMatch(court, /What to do next|not a court form/);
  });
  test("Send a copy names who your Certificate of Service lists, and their addresses", async () => {
    await inject(p, "respond", { svc1Name: "Acme Credit LLC", svc1Address: "2 Oak St, Fort Wayne, IN 46802", svc1Method: "First Class U.S. mail", svc1Date: "2026-12-07" });
    assert.equal((await nextStep("Send a copy to the other party")).short, "Indiana Legal Help says you must give a copy of every form you file to everyone else in the case: the Certificate of Service on your form lists Acme Credit LLC, 2 Oak St, Fort Wayne, IN 46802, by First Class U.S. mail on 12/07/2026.");
  });
  test("edge: with many people it gives their names, then how many, and with none it says what it did", async () => {
    const many = { svcMore1: "yes", svcMore2: "yes", svc2Name: "Bea Long-Name Collections Agency", svc2Address: "100 Very Long Street Name, Suite 4000, Indianapolis, IN 46204", svc3Name: "Carlos Example", svc3Address: "300 Main St, Gary, IN 46402" };
    await inject(p, "respond", { svc1Name: "Acme Credit LLC", svc1Address: "2 Oak St, Fort Wayne, IN 46802", ...many });
    const s = (await nextStep("Send a copy to the other party")).short;
    assert.ok(s.length <= 260, `${s.length} characters`);
    assert.match(s, /lists (Acme Credit LLC; Bea Long-Name Collections Agency and Carlos Example|the 3 people you listed)\.$/);
    await inject(p, "respond", { svc1Name: "", svc1Address: "" });
    assert.match((await nextStep("Send a copy to the other party")).short, /The Certificate of Service on your form says who, how and when\.$/);
  });
});

describe("Two last small things", () => {
  test("the signing question says what e-filing is before it's chosen", async () => {
    await reset(p); await pick(p, "appearance"); await walk(p, "fileMethod");
    assert.match(await p.textContent("#qhelp"), /^E-filing means filing your forms online instead of at the courthouse\. Indiana's E-Filing User Guide/);
  });
  test("the fee waiver's \"I don't know\" court type says what the instructions say to do, unlike \"I'm not sure\"", async () => {
    await reset(p); await pick(p, "feewaiver"); await walk(p, "fwCourtType");
    assert.match(await p.textContent(".choices"), /I don't know \(the instructions say to leave it blank\)/);
  });
});
