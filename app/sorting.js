// The kinds of cases on the first screen and the sorting questions after them.
/* =====================================================================
   KINDS OF CASES AND SORTING QUESTIONS
   The first screen starts with the five kinds of civil cases these forms
   fit, in order of how many were filed in Indiana in 2024 (Indiana
   Judicial Service Report). The person then answers factual questions
   about their papers (not "what should I do?"). The tool shows which
   official forms fit and why, and the person chooses where to go.
   Every statement names its official source.
   ===================================================================== */
const CASE_KINDS = {
  debt: { pick: "I'm being sued over a debt", blurb: "Someone says you owe them money, like for a bill or a loan.",
    notice: "Small claims debt case: the forms to use", complaint: "Debt complaint: the forms to use" },
  // What small claims is, from the Small Claims Manual (BT136).
  smallclaims: { pick: "I'm being sued in small claims court", blurb: "The main paper you got is called a \"Notice of Claim,\" whatever the case is about. The Small Claims Manual says small claims cases ask for $10,000 or less.",
    notice: "Small claims case: the forms to use", complaint: "Complaint: the forms to use" },
  eviction: { pick: "I got eviction papers", blurb: "A landlord filed a case to have you move out.",
    notice: "Small claims eviction: the forms to use", complaint: "Eviction complaint: the forms to use" },
  tort: { pick: "I'm being sued over an injury or damage", blurb: "Someone says you hurt them or damaged their property, for example in a car accident.",
    notice: "Small claims case: the forms to use", complaint: "Injury or damage complaint: the forms to use" },
  plenary: { pick: "I'm being sued in another kind of civil case", blurb: "For example, over a contract.",
    notice: "Small claims case: the forms to use", complaint: "Civil complaint: the forms to use" },
};
// The kind of case chosen on the first screen (copies saved before there was a choice were eviction).
const kindOf = t => Object.hasOwn(CASE_KINDS, t?.kind) ? CASE_KINDS[t.kind] : CASE_KINDS.eviction;
// "I have a small claims case" already says the paper is a Notice of Claim.
const paperOf = t => t.kind === "smallclaims" ? "notice" : t.paper;
// Has the person answered a sorting question yet? (Choosing the kind of case isn't an answer.)
const triageAnswered = t => TRIAGE_STEPS.some(s => s.id !== "kind" && !empty(t?.[s.id]));
// What saved sorting answers are called in the clear signal to other tabs.
const sortingTag = t => `sorting:${Object.hasOwn(CASE_KINDS, t?.kind) ? t.kind : "eviction"}`;
const cleanTriage = o => { const t = strings(o); if (!Object.hasOwn(CASE_KINDS, t.kind)) delete t.kind; return t; };

const TRIAGE_STEPS = [
  // Only when changing these answers from the summary: the first screen answered this the first time.
  { id: "kind", label: "Kind of case", q: "What is your case about?", help: "Pick the one that fits.", showIf: () => triageFromSummary,
    options: Object.entries(CASE_KINDS).map(([k, c]) => [k, c.pick]) },
  { id: "paper", label: "Main paper you got", q: "What is the main paper you got called?", showIf: t => t.kind !== "smallclaims",
    help: "Look at the title near the top of the first page of each paper. A Complaint may come with a Summons, so if the first page says Summons, look at the next paper.",
    options: [["notice", "Notice of Claim"], ["complaint", "Complaint (it may come with a Summons)"], ["unsure", "Something else, or I'm not sure"]] },
  { id: "canGo", label: "Can you go to court on that date", showIf: t => paperOf(t) === "notice",
    q: "Can you go to court at the date and time on your Notice of Claim?",
    help: "The date and time are printed on the Notice of Claim.",
    options: [["yes", "Yes"], ["no", "No, I need to ask for a new date"], ["unsure", "I'm not sure"]] },
];

const SMALL_CLAIMS_FACTS = [
  "Your case is in small claims court. Indiana's Small Claims Manual says a Notice of Claim is a written statement of a claim against the defendant that serves as notice that the lawsuit has been filed and that the party is ordered to appear in court.",
  "The Small Claims Manual says that by Indiana law, small claims filed on or after July 1, 2021 are limited to cases asking for $10,000 or less. Its examples include personal injury, damage to property, landlord and tenant disputes, money owed, and the return of property or of money paid for faulty work.",
  "A written answer usually isn't filed. Indiana Legal Help says Answers are not usually filed in small claims court or family court, and Small Claims Rule 4 says all defenses are \"deemed at issue without responsive pleadings,\" adding that this does not change the burden of proof.",
  "Indiana Legal Help says that when you respond to a case someone else started, you file an Appearance to tell the court who you are and how the court and others can contact you. Small Claims Rule 4 says the court may ask you to enter an appearance before trial, and that not entering one is not grounds for a default judgment.",
  "The Small Claims Manual says that if the plaintiff shows up and the defendant does not appear at the time on the Notice of Claim (or a continued date), the plaintiff can ask for a default judgment, which it defines as a decision for the plaintiff when the defendant fails to appear in court.",
  // The ten-day jury deadline was only in next steps, after the forms (BT127). Here it's with the sources' full words:
  // the lead stays two sentences so the choices are on a phone's first screen.
  "Small Claims Rule 4(C) says a defendant may request a jury trial by submitting a written request to the court \"within ten (10) days after receipt of the notice of claim,\" and that unless filed in that time, the right to a jury trial is waived.",
  "The Small Claims Manual says it does not address the specific jurisdiction or procedures of Marion County Small Claims Court. If your case is in Marion County, the court directory lists its township small claims courts.",
];

function triageResult(t) {
  if (paperOf(t) === "notice") return {
    title: kindOf(t).notice,
    // What matters most, first and short; the sources' full wording is under More (first-time user review: these screens
    // read at grade 12 to 15, and the choices were two phone screens down).
    lead: [
      "Your case is in small claims court. The Small Claims Manual says a Notice of Claim orders you to appear in court on its date, and that if you don't, the plaintiff can ask for a default judgment: a decision for them.",
      // "Appearance" next to "appear in court" read as one thing: filling out the form could seem to count as going (BT131).
      // Whether to say outright that it doesn't replace going is left for OJA to word.
      "Indiana Legal Help says a written Answer usually isn't filed in small claims court. Its instructions call the Appearance a form that tells the court and the other party how to contact you: filing it is separate from going to court on your Notice of Claim's date.",
      ...(t.canGo === "no" ? ["You said you can't go on that date. The Verified Motion for Continuance asks the court for a new date. Indiana Legal Help says only an order signed by the judge can change your court date, so until then it stands."] : []),
      // Only under "What the sources say, in full" since e34ff6b, so someone unsure of the date wasn't told where it is (BT130).
      ...(t.canGo === "unsure" ? ["Not sure about your court date? It is printed on your Notice of Claim, and you can look up your case at mycase.in.gov."] : []),
    ],
    facts: t.canGo === "unsure" ? [...SMALL_CLAIMS_FACTS,
      "Not sure about your court date? It is printed on your Notice of Claim. You can also look up your case at mycase.in.gov, and Indiana's court staff page says staff can give you information from your case file, including when your next court hearing is."]
      : SMALL_CLAIMS_FACTS,
    sources: [SOURCES.smallClaims, { href: "https://rules.incourts.gov/Content/small-claims/rule4/current.htm", text: "Small Claims Rule 4" }, SOURCES.answerTopic, SOURCES.respond, SOURCES.directory,
      ...(t.canGo === "unsure" ? [SOURCES.mycase, { href: "https://www.in.gov/courts/selfservice/unrepresented/help", text: "Indiana courts: How court staff can help" }] : []),
      // The lead says the Verified Motion for Continuance asks for a new date: its instructions are linked too (BT141).
      ...(t.canGo === "no" ? [SOURCES.newDate, SOURCES.contInstructions] : [])],
    choices: t.canGo === "no"
      ? [["continuance", "Ask the court to move my court date", "Fills the official Appearance and Verified Motion for Continuance."],
         ["appearance", "Fill out the Appearance only", "Gives the court your contact information."]]
      : [["appearance", "Fill out the Appearance", "Gives the court your contact information."],
         ["continuance", "I can't go to court on my court date", "Fills the official Appearance and Verified Motion for Continuance."]],
  };
  if (t.paper === "complaint") return {
    title: kindOf(t).complaint,
    lead: [
      // "it" read as the Answer, and nothing said a court date on the papers still stands (BT130).
      "A Complaint starts a lawsuit against you, Indiana Legal Help's Answer instructions say. They say you generally have twenty days to file your Answer once you've received the Complaint.",
      "In the Answer, they say, you tell the court which parts of the Complaint you agree with, disagree with, or aren't sure about. The Appearance tells the court and the other party how to contact you.",
      "If your papers also give a court date, go to court on that date: Indiana Legal Help says only an order signed by the judge can change it.",
    ],
    facts: [
      "Indiana Legal Help's Answer instructions define a Complaint as the official legal document filed by the plaintiff to start a civil lawsuit against you.",
      "Indiana Legal Help says its Answer form is for people being sued in superior or circuit court, that Answers are not usually filed in small claims court or family court, and that the court might decide the case without you if you don't file an Answer when you're required to.",
      "Its Answer instructions say you generally have twenty days to file your Answer once you've received the complaint.",
    ],
    sources: [SOURCES.answerTopic, SOURCES.answerInstructions, SOURCES.newDate],
    choices: [["respond", "Fill out the Appearance and Answer", "The official forms for responding to a complaint."],
              ["continuance", "I need to ask the court to move a court date", "Fills the official Appearance and Verified Motion for Continuance."]],
  };
  return {
    title: "Let's find out what kind of case it is",
    // The title to look for and the court date come first, then the buttons, so the first one is on a phone's first
    // screen; the rest is under "What the sources say, in full" (BT138).
    lead: [
      "Check the title at the top of your papers. Indiana's Small Claims Manual says a small claims case starts with a Notice of Claim, and Indiana Legal Help's Answer instructions say a Complaint starts a civil lawsuit.",
      "If your papers give a court date, go to court on that date: Indiana Legal Help says only an order signed by the judge can change it.",
    ],
    facts: [
      "Check the title at the top of your papers. The Small Claims Manual says a small claims case is started with a Notice of Claim, and Indiana Legal Help's Answer instructions define a Complaint as the document a plaintiff files to start a civil lawsuit.",
      "You can look up your case at mycase.in.gov. Indiana's court staff page says staff can give you information from your case file, including when your next court hearing is.",
      ...(t.kind === "eviction" ? ["Indiana Legal Help's Eviction FAQ says that if a tenant doesn't pay rent when it's due or violates the lease in some other way, a landlord can end the lease after giving at least 10 days notice to the tenant, unless the parties agree to end the lease, or the tenant pays the rent due in full, or fixes the other issue, within those 10 days. It says the landlord can't end the lease if the rent is paid during those 10 days."] : []),
    ],
    sources: [SOURCES.smallClaims, SOURCES.answerInstructions, ...(t.kind === "eviction" ? [SOURCES.evictionFaq] : []), SOURCES.newDate, SOURCES.mycase, { href: "https://www.in.gov/courts/selfservice/unrepresented/help", text: "Indiana courts: How court staff can help" }, SOURCES.directory, SOURCES.getHelp, SOURCES.helpDesk],
    choices: [],
    papers: [["notice", "My paper says \"Notice of Claim\""], ["complaint", "My paper says \"Complaint\""]],
    // Papers with no form of their own here: each opens a line saying what the sources say about it (BT138). A Summons can
    // come on top of a Complaint (the paper question's own help); a landlord's notice is in the Eviction FAQ.
    paperHelps: [["Summons", "My first page says \"Summons\"", "A Complaint may come with a Summons, so if the first page says Summons, look at the next paper."],
      ...(t.kind === "eviction" ? [["Notice", "It's a notice from my landlord", "Indiana Legal Help's Eviction FAQ says a landlord can end the lease after giving the tenant at least 10 days notice, unless the rent due is paid in full, or the other issue fixed, within those 10 days."]] : [])],
  };
}

let triage = {}, fromTriage = false;
let notSureBeforeEdit = false;  // what "Which one fits?" was set to when the sorting answers were set aside
let triagePrev = {};            // earlier sorting answers, pre-selected when changing them
let triageTouched = false;      // this page has had sorting answers (answered here, or reopened from a saved copy)
let pickedOther = false;        // on the first screen because of "Choose a different form"
let triageFromSummary = false;  // the person is changing their sorting answers from the summary
let notSureFromKind = false;    // "Which one fits?" was opened from the kind of case question
const triageVisible = () => TRIAGE_STEPS.filter(s => !s.showIf || s.showIf(triage));

// from: the screen the person chose the form on ("pick", "triage" or "notsure").
// Keep a form's sorting answers aside while other sorting questions are on screen. Go back restores them.
function setSortingAside() { if (!triageBeforeEdit) { triageBeforeEdit = { ...triage }; notSureBeforeEdit = fromNotSure; } }
// A change from the summary is over. The kind of case question is hidden again, so its empty starting
// point can't stay in the history, or Back would land on a case with no kind.
function finishTriageChange() {
  if (triageFromSummary) triageHist = triageHist.filter(h => h.kind);
  triageFromSummary = false; triageBeforeEdit = null; notSureFromKind = false;
}
function startSituation(key, from = "pick") {
  const cameFrom = () => { fromTriage = from === "triage"; if (from !== "triage") fromNotSure = from === "notsure"; };
  // Coming back to the same form (for example with Back from its first question) keeps the answers. Chosen again from the
  // list, it's the same as Go back: sorting answers set aside come back, and it's still the form they led to, with
  // "Change these answers" and next steps that fit (BT71). From the sorting questions, those are its new answers.
  if (sitKey === key && (hasAnswers() || triageFromSummary)) {
    if (from === "triage" || (!fromTriage && !triageBeforeEdit)) cameFrom();
    else if (triageBeforeEdit) { triage = triageBeforeEdit; fromNotSure = notSureBeforeEdit; triageHist = []; }
    // Where the person was stays, as with Go back; it opened at question 1 with the answers kept (BT154).
    cur = Math.min(cur, Math.max(visible().length - 1, 0)); returnToSummary = false;
    mode = triageFromSummary ? "summary" : "step"; finishTriageChange(); return render();
  }
  const saved = hasAnswers() ? null : readSaved();
  const prev = hasAnswers() ? sitKey : saved ? saved.sitKey : null;
  const title = SITUATIONS[key].title;
  let keep = {}, keepMarks = {};
  if (prev === key && saved) {
    // The same form was saved earlier: offer to pick up where the person left off.
    if (confirm(`You have saved answers for "${title}". Continue with them? (Choose Cancel to start over instead.)`)) {
      const path = { triage: { ...triage }, hist: triageHist.slice(), notSure: fromNotSure };
      restoreSaved(saved, () => {
        if (from !== "pick") { triage = path.triage; triageHist = path.hist; fromNotSure = path.notSure; }
        cameFrom();
      });
      return;
    }
    if (!confirm(`Start "${title}" over? Your saved answers will be deleted.`)) return;
    clearSaved();
  } else if (prev) {
    // Answers both forms ask for (your contact details, and the case details when
    // both forms are for a case already in court) carry over.
    // What was on the open question counts: choosing the Address Confidentiality Program without pressing Continue.
    const from = hasAnswers() ? visibleAnswers() : { ...strings(saved.answers), ...(saved.draft && typeof saved.draft.value === "string" ? { [saved.draft.id]: saved.draft.value } : {}) };
    const ids = new Set(SITUATIONS[key].steps().map(s => s.id));
    const sameCase = CASE_FORMS.includes(prev) && CASE_FORMS.includes(key);
    const carries = k => ids.has(k) && (SHARED_YOU.includes(k) || (sameCase && SHARED_CASE.includes(k)));
    keep = Object.fromEntries(Object.entries(from).filter(([k, v]) => carries(k) && !empty(v)));
    // "I'm not sure" on a question both forms ask stays marked, so the new form flags it too.
    const marks = hasAnswers() ? unsure : saved.unsure && typeof saved.unsure === "object" ? saved.unsure : {};
    keepMarks = Object.fromEntries(Object.keys(marks).filter(k => marks[k] === true && carries(k) && !keep[k]).map(k => [k, true]));
    const kept = Object.keys(keep).length
      ? ` Your contact details${sameCase && Object.keys(keep).some(k => SHARED_CASE.includes(k)) ? " and case details" : ""} will be kept.` : "";
    if (!confirm(`Start "${title}"? Your other answers for "${SITUATIONS[prev].title}" will be deleted, including any saved on this device.${kept}`)) return;
    // Only the copy that question names. Another tab's copy of a different form stays, and saving the new form asks about it.
    const copy = readSaved();
    if (!copy || copy.triageOnly || copy.sitKey === prev) clearSaved();
  }
  cameFrom(); finishTriageChange(); savedHere = true; otherTab = false; copyKept = {}; clearTimeout(otherTabTimer);
  // A form started from the first screen or Which one fits wasn't led to by the sorting answers, so they go. Kept,
  // they were saved with it, never shown: on a shared computer, that the person was sued over a debt (BT154).
  if (from !== "triage") { triage = {}; triagePrev = {}; triageHist = []; triageTouched = false; }
  sitKey = key; steps = SITUATIONS[key].steps(); answers = keep; unsure = keepMarks; cur = 0; mode = "step"; returnToSummary = false; render();
}
// What two forms share when switching between them.
const SHARED_YOU = ["name", "acp", "address", "acpAddress", "email", "phone", "fax"];
const SHARED_CASE = ["county", "courtType", "courtTypeOther", "caseNumber", "caseTypeLetters", "courtDate", "plaintiff"];
const CASE_FORMS = ["respond", "appearance", "continuance"];

function renderTriage() {
  const step = triageVisible().find(s => !triage[s.id]);
  if (step) {
    const ti = triageVisible().indexOf(step);
    app.innerHTML = `
      <div class="barlabel"><span>Your papers</span><span>Question ${ti + 1 - (triageFromSummary && triage.kind && !triageHist.some(h => !h.kind) ? 1 : 0)}</span></div>
      <h1 class="q" id="q" tabindex="-1">${esc(step.q)}</h1>
      <p class="help" id="qhelp">${esc(step.help)}</p>
      <div class="choices" role="radiogroup" aria-labelledby="q" aria-describedby="qhelp">${step.options.map(([val, lab]) =>
        `<label class="choice"><input type="radio" name="ans" value="${esc(val)}" ${triagePrev[step.id] === val ? "checked" : ""}><span>${esc(lab)}</span></label>`).join("")}</div>
      ${step.id === "kind" ? `<p class="need"><button class="link" id="kindNotSure">I'm not sure which one fits</button></p>` : ""}
      <p class="err" id="err" role="alert"></p>
      <div class="nav"><button class="ghost" id="back">Back</button><button class="primary" id="next">Continue</button></div>`;
    (app.querySelector("input[name=ans]:checked") || app.querySelector("#q")).focus();
    const unsureKind = document.getElementById("kindNotSure");
    if (unsureKind) unsureKind.onclick = () => { notSureFromKind = true; mode = "notsure"; render(); };
    const next = () => {
      const c = app.querySelector("input[name=ans]:checked");
      if (!c) { document.getElementById("err").textContent = "Pick one to continue."; return; }
      triageHist.push({ ...triage }); triage[step.id] = c.value; triageTouched = true; render();
    };
    document.getElementById("next").onclick = next;
    app.querySelectorAll("input[name=ans]").forEach(i => i.addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.repeat && !e.isComposing) { e.preventDefault(); next(); }
    }));
    document.getElementById("back").onclick = triageBack;
    return;
  }
  const r = triageResult(triage);
  // "Found the title?" comes right after a lead, before the sources' full words, so it's on a phone's first screen (BT138).
  const papersHtml = r.papers ? `<h2 class="sub">Did you find the title?</h2>
      ${r.papers.map(([k, label]) => `<button class="pick" data-paper="${k}"><strong>${esc(label)}</strong></button>`).join("")}
      ${(r.paperHelps || []).map(([id, label, says]) => `<button class="pick" id="paper${id}" data-help="${id}" aria-expanded="false" aria-controls="help${id}"><strong>${esc(label)}</strong></button>
      <p class="help" id="help${id}" hidden>${esc(says)}</p>`).join("")}
      <button class="pick" id="allChoices"><strong>See all the choices</strong><span>Go back to the first screen.</span></button>` : "";
  app.innerHTML = `
    <h1 tabindex="-1">${esc(r.title)}</h1>
    ${r.lead ? `<div class="lead">${r.lead.map(x => `<p>${termify(x, "sorting", {})}</p>`).join("")}</div>
    ${r.choices.length ? `<h2 class="sub">Choose what you want to do</h2>
      ${r.choices.map(([k, label, blurb]) => `<button class="pick" data-start="${k}"><strong>${esc(label)}</strong><span>${esc(blurb)}</span>${takesHtml(k)}</button>`).join("")}` : ""}
    ${papersHtml}
    ${moreHtml(`<ul class="facts">${r.facts.map(x => `<li>${termify(x, "sorting", {})}</li>`).join("")}</ul>
      <p class="srcs">${r.sources.map(l => `<a href="${l.href}" target="_blank" rel="noopener">${esc(l.text)}</a>`).join(" · ")}</p>`, "What the sources say, in full", `whatfits:${paperOf(triage) || "unsure"}`, { cls: "nohover" })}`
    : `<ul class="facts">${r.facts.map(x => `<li>${termify(x, "sorting", {})}</li>`).join("")}</ul>
    <p class="srcs">${r.sources.map(l => `<a href="${l.href}" target="_blank" rel="noopener">${esc(l.text)}</a>`).join(" · ")}</p>
    ${r.choices.length ? `<h2 class="sub">Choose what you want to do</h2>
      ${r.choices.map(([k, label, blurb]) => `<button class="pick" data-start="${k}"><strong>${esc(label)}</strong><span>${esc(blurb)}</span>${takesHtml(k)}</button>`).join("")}` : ""}`}
    ${r.lead ? "" : papersHtml}
    <div class="note">This tool shows what official sources say about your kind of papers. It can't tell you what to do in your case. ${esc(HELP_DESK)} <a href="${LINKS.helpDesk}" target="_blank" rel="noopener">About the Indiana Legal Help Desk</a> · <a href="${LINKS.getHelp}" target="_blank" rel="noopener">Find free legal help near you</a></div>
    <div class="termbox" id="termbox" hidden></div>
    <div class="nav"><button class="ghost" id="back">Back</button></div>`;
  wireTerms("sorting", true);
  app.querySelector("h1").focus();
  app.querySelectorAll("[data-start]").forEach(b => b.onclick = () => startSituation(b.dataset.start, "triage"));
  app.querySelectorAll("[data-help]").forEach(b => b.onclick = () => {
    const h = document.getElementById(`help${b.dataset.help}`);
    h.hidden = !h.hidden; b.setAttribute("aria-expanded", String(!h.hidden));
  });
  app.querySelectorAll("[data-paper]").forEach(b => b.onclick = () => { triageHist.push({ ...triage }); triage.paper = b.dataset.paper; triageTouched = true; render(); });
  const all = document.getElementById("allChoices");
  // With no answers there's no form to go back to, so a change from the summary ends here.
  if (all) all.onclick = () => { triageHist = []; if (!hasAnswers()) { triageFromSummary = false; triageBeforeEdit = null; } mode = "pick"; render(); };
  document.getElementById("back").onclick = triageBack;
}

// Back in the sorting questions goes to the previous screen, with its answer selected.
function triageBack() {
  if (triageHist.length) { triagePrev = { ...triagePrev, ...triage }; triage = triageHist.pop(); return render(); }
  // A card answered the kind of case during a change: Back returns to where the card was, not to the same question.
  if (triageFromSummary && triage.kind && !triageAnswered(triage)) { triage = {}; mode = fromNotSure ? "notsure" : "pick"; return render(); }
  const answered = triageVisible().filter(s => triage[s.id]);
  if (triageFromSummary && triageBeforeEdit && !answered.length) {
    // C11: changing the answers from the summary, then going back: return to the summary unchanged.
    triage = triageBeforeEdit; triageBeforeEdit = null; triageFromSummary = false; mode = "summary"; return render();
  }
  if (answered.length) {
    // No history (for example after a reload): step back one question.
    const last = answered[answered.length - 1].id;
    triagePrev = { ...triagePrev, [last]: triage[last] }; delete triage[last]; return render();
  }
  // Leaving the sorting questions after taking the answers back: their saved copy goes too. Someone who
  // opened a card and left without answering keeps it, and the first screen still offers to continue.
  if (triageTouched) { const d = readSaved(); if (d && d.triageOnly && kindOf(d.triage) === kindOf(triage) && store.get(STORE_KEY) === lastWritten) clearSaved(); }
  triageTouched = false;
  mode = fromNotSure ? "notsure" : "pick"; render();
}
window.appParts++;
