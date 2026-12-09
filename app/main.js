// Draws the current screen, handles the Back button and starts the app.
// A double-click's second click lands on whatever the first one just drew, so it's ignored. A mouse gives it a click
// count of 2. Safari on a touch screen gives every tap a count of 1, so there a second tap near the first, within half
// a second, with a new screen drawn in between, is ignored too (BT67).
// Only the click that comes from that tap itself: the last press was a touch, and its click hasn't come yet.
// "Drawn in between" counts screens, not times: Safari's clock moves in whole milliseconds, and on a busy phone the
// first tap and the screen it draws can share one, so a time check let the second tap through (BT112).
// Each click is matched to the oldest tap near it whose click hasn't come yet, and "drawn in between" means since the
// click of the tap before it: on a busy phone both taps can come before the first one's click, and that click was
// taken for the second tap's, so the second click got through (GitHub's WebKit run, 2026-12-09).
// On a slow phone the first tap's click can take long enough that the second tap comes more than half a second after
// the first, yet only a moment after the new question was drawn, too soon to have read it. So a tap that comes within
// half a second of the screen the tap before it drew is ignored too, as a mouse's double click is. Taps are kept for
// 5 seconds, not 1: on a slow runner the first was over a second old when the second came, and was forgotten. A touch
// that becomes a scroll is cancelled, and dropped, so it isn't taken for a tap.
// Times are when each tap was sent, where the browser says: a page busy for a moment handles both taps of a double tap
// only once it's free, well over half a second apart, though they were sent 130 ms apart. Chrome gives a tap the time
// it was sent; Safari gives it the time the page handled it, so there the rules above are all there is (BT112).
let drawnAt = -1e9, screensDrawn = 0, taps = [];
document.addEventListener("pointerdown", e => {
  if (e.pointerType !== "touch") { taps = []; return; }
  const now = performance.now(), sent = e.timeStamp <= now && e.timeStamp > now - 5000 ? e.timeStamp : now;
  taps = taps.filter(t => now - t.at < 5000);
  taps.push({ id: e.pointerId, x: e.clientX, y: e.clientY, at: now, sent, sinceDraw: sent - drawnAt, clicked: false, drawn: screensDrawn });
}, true);
document.addEventListener("pointercancel", e => { taps = taps.filter(t => t.clicked || t.id !== e.pointerId); }, true);
const nearTap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 40;
const secondTap = e => {
  const now = performance.now(), c = { x: e.clientX, y: e.clientY };
  const i = taps.findIndex(t => !t.clicked && nearTap(t, c) && now - t.at < 5000);
  if (i < 0) return false;
  const t = taps[i], b = taps[i - 1];
  t.clicked = true;
  t.drawn = screensDrawn; // before this click draws anything
  return !!(b && (t.sent - b.sent < 500 || t.sinceDraw < 500) && screensDrawn > b.drawn && nearTap(t, b));
};
app.addEventListener("click", e => {
  const tapped = e.isTrusted && secondTap(e); // always, so each tap's click is matched to it
  if ((e.detail >= 2 && performance.now() - drawnAt < 500) || tapped) { e.preventDefault(); e.stopPropagation(); }
}, true);

// Right after a change is saved back to the summary, focus is on its Edit, so a second Enter (or Enter held down)
// would open it again, and in a box, add blank lines. Enter is ignored for a moment then, and while it's still held
// (BT104).
let enterQuietUntil = 0, enterHeldOver = false;
const quietEnter = () => { enterQuietUntil = performance.now() + 500; enterHeldOver = true; };
document.addEventListener("keydown", e => {
  // Only on what it would open (a button or link), not while typing in a box opened since.
  if (e.key !== "Enter" || (e.target.matches && e.target.matches("input, textarea, select"))) return;
  if (performance.now() < enterQuietUntil || (enterHeldOver && e.repeat)) { e.preventDefault(); e.stopPropagation(); }
}, true);
document.addEventListener("keyup", e => { if (e.key === "Enter") enterHeldOver = false; }, true);
// On a phone, the keyboard can cover the box being typed in: Edit on the summary opens one where it was tapped, often
// low on the screen, and nothing moved it (seen in the iPhone simulator, BT110). When the visible part of the page
// gets shorter, a box now under the keyboard is brought just above it, with its Save and Cancel when they fit.
function keepTypingInView() {
  const vv = window.visualViewport, el = document.activeElement;
  if (!vv || !el || !el.matches || !el.matches("input:not([type=radio]):not([type=checkbox]), textarea")) return;
  const top = vv.offsetTop, bottom = vv.offsetTop + vv.height, pad = 12;
  const field = el.getBoundingClientRect(), whole = (el.closest(".inedit") || el).getBoundingClientRect();
  if (field.bottom <= bottom - pad && field.top >= top) return; // in view: nothing moves
  // Enough to show the whole box with its buttons, but never so much that the field itself goes off the top.
  const by = Math.min(whole.bottom - (bottom - pad), field.top - (top + pad));
  if (by > 0) window.scrollBy(0, by);
}
if (window.visualViewport) visualViewport.addEventListener("resize", keepTypingInView);
// A mouse button or finger is down: a redraw now would replace what it's pressing, so a redraw that can wait does (BT104).
let pointerHeld = false;
document.addEventListener("pointerdown", () => { pointerHeld = true; }, true);
for (const t of ["pointerup", "pointercancel"]) document.addEventListener(t, () => setTimeout(() => { pointerHeld = false; }), true);
const whenPointerFree = f => { if (!pointerHeld) return f(); document.addEventListener("pointerup", () => setTimeout(f), { once: true, capture: true }); };

// A double click on Get help, Aa or "My situation is different" opened it and closed it again: the second click is
// ignored (BT105).
document.addEventListener("click", e => {
  if (e.detail >= 2 && e.target.closest && e.target.closest("#helpBtn, #readBtn, #moreToggle")) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
// The tab's title says where the person is, as the page does (BT105). Only the question, never an answer.
function screenTitle() {
  const sit = sitKey && SITUATIONS[sitKey];
  const where = mode === "step" && sit ? `Question ${cur + 1} of ${visible().length}: ${visible()[cur]?.label || ""}`
    : mode === "summary" && sit ? `Your ${sit.title} forms` : mode === "triage" ? "Which papers do you have?" : mode === "notsure" ? "Which one fits?" : "";
  document.title = where ? `${where} · Indiana Court Form Helper` : "Indiana Court Form Helper";
}

function render() {
  drawnAt = performance.now(); screensDrawn++;
  dropStaleCaseConfirm();
  draft = null; // a new screen: what was typed has been saved or left
  if (mode !== "pick") gonePageNote = ""; // said on the first screen; gone once the person moves on
  if (mode !== "summary") inlineEdit = null; // a box opened on the summary closes with it, as Cancel would
  // Get help sits above the screen. Left open, a phone's next question starts far below the fold.
  if (!helpPanel.hidden) { helpPanel.hidden = true; helpBtn.setAttribute("aria-expanded", "false"); }
  window.scrollTo(0, 0); // each screen starts at the top (the summary then scrolls to the row you edited)
  app.dataset.screen = mode; // lets the stylesheet lay out each screen its own way on wide screens
  ({ pick: renderPick, triage: renderTriage, notsure: renderNotSure, step: renderStep, summary: renderSummary })[mode]();
  justMarked = false; barGrew = 0;
  markNewTabLinks();
  screenTitle();
  saveProgress();
  updatePrivacyNote();
  syncHistory();
}

// The browser's or phone's Back button. One extra history entry while the person is past the first
// screen means Back steps back inside the app, the same as its own Back button, instead of leaving it.
const inGuard = () => !!history.state && history.state.icfh === 1;
let ignorePop = false; // this page itself stepped off the extra entry
function dropGuard() { ignorePop = true; history.back(); }
// After "Choose a different form", Back returns to the answers. From anywhere else, Back leaves from the first screen,
// so nobody is trapped going back and forth.
const backToAnswers = () => mode === "pick" && pickedOther && !!sitKey && hasAnswers();
function syncHistory() {
  // A side trip into the sorting questions or "Which one fits?" keeps it: the answers are still waiting.
  if (mode === "step" || mode === "summary") pickedOther = false;
  // From the first screen, Back leaves the app, unless it has something to close or return to first.
  if (mode === "pick" && helpPanel.hidden && !backToAnswers()) { if (inGuard() && !ignorePop) dropGuard(); return; }
  if (!inGuard()) { try { history.pushState({ icfh: 1 }, ""); } catch { /* not allowed here: Back leaves, with the usual warning */ } }
}
window.addEventListener("popstate", () => {
  if (ignorePop) { ignorePop = false; syncHistory(); return; }
  if (inGuard()) { if (mode === "pick" && helpPanel.hidden && !backToAnswers()) dropGuard(); return; } // Forward onto the extra entry
  const big = document.querySelector("dialog.pageview[open]");
  // Back closes a page shown large, and stays on this screen; and a box opened on the summary, as Cancel does. A change
  // not saved in either asks first; kept, Back is undone.
  if (big) { if (!big.beforeClose || big.beforeClose()) big.close(); syncHistory(); return; }
  if (mode === "summary" && inlineEdit) { if (okToDropInline()) closeInline(); syncHistory(); return; }
  if (!helpPanel.hidden) { setHelp(false); return; }
  if (backToAnswers()) { document.getElementById("backToWork").click(); return; }
  if (mode === "pick") return;
  const back = document.getElementById(mode === "summary" ? "toQuestions" : "back");
  if (back) back.click(); else syncHistory();
});
window.appParts++;
if (window.appParts === window.appPartsNeeded) render();
