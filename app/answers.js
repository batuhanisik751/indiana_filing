// Saving an answer, pressing "I'm not sure", and going back to fix one.
// "I'm not sure": leave the answer blank, remember it, and move on.
// After an edit, go to the next question that edit opened, if any is still unanswered.
function nextFollowUp() {
  const vis = visible();
  const next = vis.find(s => followUps.includes(s.id) && !(unsure[s.id] && empty(answers[s.id])));
  if (!next) { followUps = []; return false; }
  cur = vis.indexOf(next); render(); return true;
}

function markUnsure(step) {
  const neededBefore = completeness();
  const before = new Set(returnToSummary && editOriginal && editOriginal.id === step.id && editOriginal.before ? editOriginal.before : visible().map(s => s.id));
  const wasYes = answers[step.id] === "yes";
  readInput(step);
  // Someone who said their address is protected may still need that: what they typed before doesn't come back by itself.
  const protects = wasYes || answers[step.id] === "yes" ? PROTECTS[step.id] || [] : [], clears = protects.filter(k => !empty(answers[k]));
  if (!empty(answers[step.id]) && !confirm(`Clear your answer to this question and mark it "I'm not sure"?${clears.length ? ` This also clears the ${contactWords(clears)} you typed, so a protected address can't come back by itself. You can type ${clears.length > 1 ? "them" : "it"} again.` : ""}`)) return;
  protects.forEach(k => delete answers[k]);
  clearedContact = [...new Set([...clearedContact.filter(k => k !== step.id), ...clears])];
  answers[step.id] = "";
  unsure[step.id] = true;
  justMarked = true;
  grewBy(neededBefore);
  announce("Marked \"I'm not sure.\" It will be flagged at the end.");
  const vis = visible();
  const idx = vis.findIndex(s => s.id === step.id);
  if (returnToSummary) {
    // Clearing an answer can open questions too (for example the case type letters).
    followUps = followUps.filter(id => id !== step.id);
    vis.forEach(s => { if (!before.has(s.id)) followUps.push(s.id); });
    if (nextFollowUp()) return;
    editOriginal = null;
    returnToSummary = false; mode = "summary"; return render();
  }
  if (idx < vis.length - 1) { cur = idx + 1; render(); } else { mode = "summary"; render(); }
}

// Why an answer can't go in as typed, in the words shown under its box, or "" when it can. The same for the question
// screen and for a box opened on the summary. editing: changed from the summary, where Cancel leads back to it.
const HALF_DATE = "This date isn't complete. Enter the month, day and year, or clear the box.";
function answerProblem(step, v, editing = false) {
  if (String(v ?? "").length > ANSWER_MAX) return `This is too long: ${String(v).length.toLocaleString("en-US")} characters. Keep it under ${ANSWER_MAX.toLocaleString("en-US")}.`;
  // An email that can't work is stopped here, not only flagged at the end. "None" and a blank box still go on.
  if (step.type === "email" && !empty(v) && !SAYS_NONE.test(String(v).trim()) && !notAnAnswer(step, v)) {
    const e = emailShape(v);
    if (EMAIL_CANT_WORK.has(e.kind)) return `${emailWhy(e)} ${sitKey === "feewaiver" ? "If you don't have an email address, leave this blank." : "If you don't have an email address, type None."}`;
  }
  if ((step.type === "money" || step.type === "number") && !empty(v) && tooBig(v))
    return "This is too large to be right for this form. Check the number, including the decimal point.";
  if ((step.type === "money" || step.type === "number") && !empty(v) && !validNum(step, v))
    return step.type === "money" ? "Use numbers only, like 1200 or 12.50." : "Use a number only, like 80.";
  if (step.type === "select" && !empty(v) && !step.options.includes(v)) return "Choose your county from the list.";
  if (step.type === "date" && !empty(v) && !isDay(v)) return `Check the year. Use all four digits, like ${new Date().getFullYear()}.`;
  const limit = dateLimit(step, visibleAnswers());
  if (pastLimit(v, limit))
    return `This is after your ${limit.name} (${formDate(limit.date)}). Choose that date or an earlier one. If your ${limit.name} changed, ${editing ? "press Cancel and edit it on the summary" : "go back and change it first"}.`;
  return "";
}

// The needed questions an answer just brought up, when they moved the bar back: the next question says why. Only when
// the bar's percentage went down: an answer that brings up a question and fills more moves it forward (BT62).
const barPct = s => (s.total ? Math.round((s.filled / s.total) * 100) : 100);
// The number a period answer counts. Changing the period in an edit changes what that number means (160 hours a month
// would become 160 a week), so the number is asked again in the new words, with what was typed filled in (BT143).
// Skipped hours count per month, so only a move to or from Per week changes them.
const RECOUNT = { hoursPeriod: "monthlyHours", payPeriod: "payAmount" };
function recountAfter(step, v) {
  const id = RECOUNT[step.id], was = editOriginal && editOriginal.id === step.id ? editOriginal.value : undefined;
  if (!id || empty(answers[id]) || !visible().some(s => s.id === id)) return "";
  return (step.id === "hoursPeriod" ? (was === "week") !== (v === "week") : !empty(v) && v !== was) ? id : "";
}
const grewBy = before => { const now = completeness(); barGrew = now.total > before.total && barPct(now) < barPct(before) ? now.total - before.total : 0; };
function save(step) {
  const neededBefore = completeness();
  // During an edit, "before" is what was shown when the question opened (it survives a reload).
  const before = new Set(returnToSummary && editOriginal && editOriginal.id === step.id && editOriginal.before ? editOriginal.before : visible().map(s => s.id));
  const refuse = msg => {
    document.getElementById("err").textContent = msg;
    const box = document.getElementById("ans");
    box.setAttribute("aria-invalid", "true"); box.setAttribute("aria-describedby", `err qhelp${document.getElementById("qmore") ? " qmore" : ""} qneed`); box.focus();
  };
  // A date input reports a half-typed date as empty, which would quietly erase the answer.
  if (step.type === "date" && document.getElementById("ans").validity?.badInput) return refuse(HALF_DATE);
  readInput(step);
  const v = answers[step.id];
  if (step.id === "caseNumber" && empty(answers.caseConfirm)) before.delete("caseConfirm"); // asked again, before the county and court
  const problem = answerProblem(step, v, returnToSummary);
  if (problem) return refuse(problem);
  // Saving an answer (or, for an optional question, choosing to leave it blank) clears "I'm not sure".
  if (!empty(answers[step.id]) || (step.optional && returnToSummary)) delete unsure[step.id];
  if (step.type === "money" || step.type === "number") answers[step.id] = cleanNum(v);
  // Per month chosen again once the hours are in: the answer to "60 or fewer hours a month may be per week" (BT146).
  if (step.id === "hoursPeriod") hoursMonthFor = v === "month" && isNum(answers.monthlyHours) ? String(toNum(answers.monthlyHours)) : null;
  clearedContact = clearedContact.filter(k => k !== step.id);
  grewBy(neededBefore);
  const vis = visible();
  const idx = vis.findIndex(s => s.id === step.id);
  if (returnToSummary) {
    // A changed answer can open follow-up questions (for example "Yes, there
    // are related cases"). Ask those, and only those, before going back to the summary. An earlier answer
    // that comes back is asked again too, with that answer selected, so it can't return unseen.
    followUps = followUps.filter(id => id !== step.id);
    vis.forEach(s => { if (!before.has(s.id)) followUps.push(s.id); });
    const recount = recountAfter(step, v);
    if (recount && !followUps.includes(recount)) followUps.push(recount);
    if (nextFollowUp()) return;
    editOriginal = null; returnToSummary = false; mode = "summary"; quietEnter(); return render();
  }
  if (idx < vis.length - 1) { cur = idx + 1; render(); } else { mode = "summary"; render(); }
}

function goFix(id, from = "vals", nth = 0) {
  const idx = visible().findIndex(s => s.id === id);
  if (idx < 0) return;
  lastEdited = id; fixFrom = from; fixNth = nth; followUps = []; editOriginal = null;
  cur = idx; returnToSummary = true; mode = "step"; render(); // render starts it at the top (past the header with bigger text)
}
window.appParts++;
