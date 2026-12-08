// The counties, links, official PDFs and libraries the app uses.
/* =====================================================================
   OFFICIAL FORMS
   Every question below fills a field on an official Indiana form approved
   by the Coalition for Court Access. The PDFs live in forms/ (see
   forms/README.md for sources and form numbers). Field names in the
   `pdf` entries are the exact field names inside those PDFs.
   ===================================================================== */

// Indiana counties in official county-number order (01 Adams ... 92 Whitley).
const COUNTIES = ["Adams","Allen","Bartholomew","Benton","Blackford","Boone","Brown","Carroll","Cass","Clark","Clay","Clinton","Crawford","Daviess","Dearborn","Decatur","DeKalb","Delaware","Dubois","Elkhart","Fayette","Floyd","Fountain","Franklin","Fulton","Gibson","Grant","Greene","Hamilton","Hancock","Harrison","Hendricks","Henry","Howard","Huntington","Jackson","Jasper","Jay","Jefferson","Jennings","Johnson","Knox","Kosciusko","LaGrange","Lake","LaPorte","Lawrence","Madison","Marion","Marshall","Martin","Miami","Monroe","Montgomery","Morgan","Newton","Noble","Ohio","Orange","Owen","Parke","Perry","Pike","Porter","Posey","Pulaski","Putnam","Randolph","Ripley","Rush","St. Joseph","Scott","Shelby","Spencer","Starke","Steuben","Sullivan","Switzerland","Tippecanoe","Tipton","Union","Vanderburgh","Vermillion","Vigo","Wabash","Warren","Warrick","Washington","Wayne","Wells","White","Whitley"];

const LINKS = {
  acp: "https://www.in.gov/attorneygeneral/about-the-office/appeals/victim-services/address-confidentiality-program/",
  answerInstructions: "https://indianalegalhelp.org/wp-content/uploads/2026/08/Answer-20260801.pdf",
  continuance: "https://indianalegalhelp.org/how-to-ask-for-a-new-court-date/",
  continuanceInstructions: "https://indianalegalhelp.org/wp-content/uploads/2024/12/Continuance-Motion-202409.pdf",
  fileInPerson: "https://indianalegalhelp.org/how-to-file-forms-with-the-court-in-person/",
  efile: "https://indianalegalhelp.org/how-to-electronically-file-forms-with-the-court/",
  courtDirectory: "https://www.in.gov/courts/files/court-directory.pdf",
  getHelp: "https://indianalegalhelp.org/get-help/",
  feeWaiverInstructions: "https://indianalegalhelp.org/wp-content/uploads/2023/08/GeneralFeeWaiver_0420INSTRUCTIONS-4.21.23.pdf",
  helpDesk: "https://indianalegalhelp.org/when-is-the-legal-help-desk-available-and-what-issues-does-it-cover/",
  answerTopic: "https://indianalegalhelp.org/legal-topic/answer/",
  // Where the forms that start a case come from, for someone filing the fee waiver with them.
  smallClaimsManual: "https://www.in.gov/courts/files/small-claims-manual.pdf",
  ilhForms: "https://indianalegalhelp.org/info/",
};

// Facts the tool repeats from Indiana Legal Help that can change: the fees and the Help Desk's hours and focus. The
// tool says when they were checked ("As of ..."). scripts/watch-sources.mjs checks every week that each `says` phrase
// is still on its page; when one isn't, update the tool's wording, then `says` and `checked`.
const QUOTED = {
  fees: { href: "https://indianalegalhelp.org/filing-fee-frequently-asked-questions/", checked: "2026-12-04",
    says: ["file a new case in civil court: $157", "sheriff service of process: $185"] },
  helpDesk: { href: LINKS.helpDesk, checked: "2026-12-04",
    says: ["open weekdays from 10am-2pm ET", "housing legal navigators", "Currently it focuses on housing legal issues like eviction"] },
  // The court rules and other pages the tool quotes, so a changed rule is noticed too (BT116): Trial Rule 6 changed on
  // July 1, 2026. Each phrase is the rule's own words, as the tool quotes or relies on them.
  serviceFaq: { href: "https://indianalegalhelp.org/service-frequently-asked-questions/", checked: "2026-12-09",
    says: ["it's important for both sides to know about it and receive official forms", "service of process"] },
  evictionFaq: { href: "https://indianalegalhelp.org/eviction-frequently-asked-questions/", checked: "2026-12-09",
    says: ["without hearing your side of the story"] },
  trialRule3_1: { href: "https://rules.incourts.gov/Content/trial/rule3-1/current.htm", checked: "2026-12-09",
    says: ["such additional matters specified by state or local rule required to maintain the information management system"] },
  trialRule11_1: { href: "https://rules.incourts.gov/Content/trial/rule11-1/current.htm", checked: "2026-12-09",
    says: ["mailing address, telephone number, and email address, if available"] },
  trialRule41: { href: "https://rules.incourts.gov/Content/trial/rule41/current.htm", checked: "2026-12-09",
    says: ["failure to comply with these rules", "operates as an adjudication upon the merits"] },
  trialRule55: { href: "https://rules.incourts.gov/Content/trial/rule55/current.htm", checked: "2026-12-09",
    says: ["failed to plead or otherwise comply with these rules"] },
  trialRule86: { href: "https://rules.incourts.gov/Content/trial/rule86/current.htm", checked: "2026-12-09",
    says: ["Protection Order Registry"] },
  smallClaimsRule4: { href: "https://rules.incourts.gov/Content/small-claims/rule4/current.htm", checked: "2026-12-09",
    says: ["deemed at issue without responsive pleadings"] },
  // The case type headings and Marion County's nine township small claims courts, which the case number check names.
  adminRule8: { href: "https://rules.incourts.gov/Content/admin/rule8/current.htm", checked: "2026-12-09",
    says: ["Small Claims Case Types", ...["Center Division", "Decatur Division", "Lawrence Division", "Perry Division", "Pike Division",
      "Warren Division", "Washington Division", "Wayne Division", "Franklin Township"].map((c, i) => `49K0${i + 1} Marion County Small Claims Court, ${c}`)] },
};

// Words on the forms, as the official instructions define them under "Terms You May Need to Know" (or, for a form's
// name, under "Forms Included in this Packet"). Quoted word for word, never reworded; a definition written for
// someone being sued is quoted only as far as it fits anyone. `match` finds the word in the tool's own explanations:
// case matters for Answer and Appearance, which are everyday words too.
const TERM_SRC = {
  answer: page => ({ text: `Answer instructions, page ${page}`, href: `${LINKS.answerInstructions}#page=${page}` }),
  cont: page => ({ text: `Continuance instructions, page ${page}`, href: `${LINKS.continuanceInstructions}#page=${page}` }),
  // The Small Claims Manual's Definitions, pages 6 to 10 (updated 12/23/2025): words the instructions don't define (BT136).
  manual: page => ({ text: `Small Claims Manual, page ${page}`, href: `https://www.in.gov/courts/files/small-claims-manual.pdf#page=${page}` }),
};
// Who each definition fits, by form and answers. The Answer instructions are written for someone being sued, so their
// Plaintiff, Complaint and Answer ("suing you", "against you") fit only that person: not someone who started the case
// (a continuance filed by the person who sued, or a fee waiver to start one). Defenses fit only the Answer. The fee
// waiver's own forms say "There is no other party to serve", so the Certificate of Service doesn't fit it either.
const SUED = (key, a) => key === "sorting" || key === "respond" || key === "appearance" || (key === "continuance" && a.role === "other");
const CASE_FORMS_ONLY = key => key === "sorting" || key === "respond" || key === "appearance" || key === "continuance";
const ANY_FORM = () => true;
const GLOSSARY = [
  { term: "Plaintiff", fits: SUED, match: /\bplaintiff(?:'s|s)?\b/i, src: TERM_SRC.answer(3),
    says: "The person or company that is suing you." },
  { term: "Defendant", fits: CASE_FORMS_ONLY, match: /\bdefendant(?:'s|s)?\b/i, src: TERM_SRC.answer(3),
    says: "The person being sued in a civil legal case, or lawsuit." },
  { term: "Complaint", fits: SUED, match: /\bcomplaint\b/i, src: TERM_SRC.answer(3),
    says: "The official legal document filed by the Plaintiff to start a civil lawsuit against you. It lists the reasons they are suing you and tells the court what they want to happen in the case." },
  { term: "Answer", fits: SUED, match: /\bAnswer(?:s)?\b/, src: TERM_SRC.answer(3),
    says: "Your formal response to the lawsuit (Complaint) filed against you. In this document, you tell the court which parts of the Complaint you agree with, which you disagree with, and which you aren't sure about. You can also use this form to list your defenses." },
  { term: "Defenses", fits: (key) => key === "respond", match: /\bdefenses?\b/i, src: TERM_SRC.answer(3),
    says: "These are legal reasons why you should win the case or face reduced damages, even if some of the things the Plaintiff says in the Complaint are true. Important: You must list your defenses in this initial Answer. If you do not list them now, you may lose your right to use them later in the case." },
  { term: "Appearance", alt: { continuance: { src: TERM_SRC.cont(2), says: "This is the form that tells the court how to contact you if they need to." } }, fits: ANY_FORM, match: /\bAppearance\b/, src: TERM_SRC.answer(2),
    says: "This is the form that tells the court and the other party how to contact you if they need to." },
  { term: "Continuance", fits: (key) => key === "continuance" || key === "sorting", match: /\bcontinuance\b/i, src: TERM_SRC.cont(3),
    says: "A \"Continuance\" is when a person asks the court to delay a trial or hearing. You can do this if you have a good reason, which you need to show by giving proof, like a written statement. These forms will give you the place to provide the written statement. The court will decide if it's okay to postpone the hearing." },
  { term: "Related cases", alt: { continuance: { src: TERM_SRC.cont(3) } }, fits: ANY_FORM, match: /\brelated cases?\b/i, src: TERM_SRC.answer(4),
    says: "Sometimes there can be other cases that have the same parties." },
  { term: "Certificate of Service", alt: { continuance: { src: TERM_SRC.cont(3) } }, fits: CASE_FORMS_ONLY, match: /\bcertificate of service\b/i, src: TERM_SRC.answer(4),
    says: "You are required to give a copy of every form you file with the court to every other person involved in the case. You must say when you gave them the copies and how you gave them the copies." },
  { term: "Perjury", alt: { continuance: { src: TERM_SRC.cont(3) } }, fits: ANY_FORM, match: /\bperjury\b/i, src: TERM_SRC.answer(3),
    says: "When a person makes a false statement under oath in the things they say in case documents or when they testify in court, when they know the statement is false or they don't believe the statement is true." },
  // From the Small Claims Manual's Definitions (BT136). "Default judgment" comes before "Judgment", so the longer one is
  // the button. A "third party" isn't a party to the case.
  { term: "Notice of Claim", fits: ANY_FORM, match: /\bnotice of claim\b/i, src: TERM_SRC.manual(9),
    says: "Written statement of a claim against the defendant that serves as a notice that the lawsuit has been filed and that the party is ordered to appear in court." },
  { term: "Default judgment", fits: ANY_FORM, match: /\bdefault judgments?\b/i, src: TERM_SRC.manual(7),
    says: "Decision for the plaintiff when the defendant fails to appear in court." },
  { term: "Judgment", fits: ANY_FORM, match: /\bjudgments?\b/i, src: TERM_SRC.manual(8), says: "The decision of the court." },
  { term: "Party", fits: ANY_FORM, match: /\bpart(?:y|ies)\b/i, notAfter: /\bthird\s+$/i, src: TERM_SRC.manual(9), says: "Any person suing or being sued." },
  { term: "Dismissal", fits: ANY_FORM, match: /\bdismiss(?:al|ed|es)?\b/i, src: TERM_SRC.manual(8), says: "The removal of a claim from the court prior to a trial." },
  { term: "Proceedings supplemental", fits: ANY_FORM, match: /\bproceedings supplemental\b/i, src: TERM_SRC.manual(9),
    says: "A written filing asking the court to take steps to collect a judgment." },
];
// A definition as the form being filled cites it: the continuance's own instructions say four of these words too.
const termDef = (g, key) => ({ says: g.says, src: g.src, ...(g.alt && g.alt[key]) });
const termSource = d => `<small class="src">Source: <a href="${d.src.href}" target="_blank" rel="noopener">${esc(d.src.text)}</a></small>`;
const termHtml = (g, key) => { const d = termDef(g, key); return `<strong>${esc(g.term)}:</strong> \u201c${esc(d.says)}\u201d ${termSource(d)}`; };

// Official PDFs and which of their pages end up in the filled document.
// Page numbers are 0-based pages of the original PDF. `ilh` is where Indiana Legal Help posts the form: `page` links to
// `pdf`, and `pdf` is the same file as `source`. scripts/watch-sources.mjs checks both every week, so a revised form
// gets noticed.
const OFFICIAL = {
  answerPacket: {
    file: "answerPacket",
    source: "forms/answer-packet-CCA-GF-1225-6003-CCA-GF-0626-6008.pdf",
    ilh: { page: LINKS.answerTopic, pdf: LINKS.answerInstructions },
    font: "Helvetica", maxSize: 11,
    // Pages 1-4 are instructions. Pages 5-6 = Appearance, 7-8 = Answer.
    docs: {
      appearance: { name: "Appearance", number: "CCA-GF-1225-6003", pages: [4, 5] },
      answer: { name: "Answer", number: "CCA-GF-0626-6008", pages: [6, 7] },
    },
    // Where "/s/ Name" goes when the user e-files (text baseline on each signature line).
    signatures: [{ page: 5, x: 127, y: 547, w: 266 }, { page: 5, x: 111, y: 170.5, w: 390 }, { page: 7, x: 111, y: 157, w: 426 }],
  },
  feeWaiverPacket: {
    file: "feeWaiverPacket",
    source: "forms/fee-waiver-packet-CCA-GF-0420-3012-3006-3007.pdf",
    ilh: { page: LINKS.fileInPerson, pdf: "https://indianalegalhelp.org/wp-content/uploads/2023/08/GeneralFeeWaiver0420_FILLABLE-4.21.23.pdf" },
    font: "TimesRoman", maxSize: 12,
    removeButtons: ["Button8"], // a "Print" button that shouldn't be in a filed form
    docs: {
      appearance: { name: "Appearance", number: "CCA-GF-0420-3012", pages: [0, 1] },
      motion: { name: "Verified Motion for Fee Waiver", number: "CCA-GF-0420-3006", pages: [2, 3] },
      order: { name: "Order on Fee Waiver", number: "CCA-GF-0420-3007", pages: [4] },
    },
    signatures: [{ page: 1, x: 327, y: 557.5, w: 210 }, { page: 3, x: 362, y: 262, w: 162 }],
  },
  continuancePacket: {
    file: "continuancePacket",
    source: "forms/continuance-packet-CCA-GF-1219-3000-3002.pdf",
    ilh: { page: LINKS.continuance, pdf: LINKS.continuanceInstructions },
    font: "Helvetica", maxSize: 11,
    // Pages 1-3 are instructions. 4-5 = Appearance, 6-7 = Verified Motion, 8-9 = Order.
    docs: {
      appearance: { name: "Appearance", number: "CCA-GF-1219-3000", pages: [3, 4] },
      motion: { name: "Verified Motion for Continuance", number: "CCA-GF-1219-3002", pages: [5, 6] },
      // The Order's first page has no footer; its second page prints CCA-GF-1219-3002.
      order: { name: "Order on Verified Motion for Continuance", number: "CCA-GF-1219-3002", pages: [7, 8] },
    },
    signatures: [{ page: 4, x: 127, y: 525, w: 266 }, { page: 4, x: 113, y: 121.5, w: 280 }, { page: 6, x: 183, y: 588, w: 354 }, { page: 6, x: 113, y: 184.5, w: 280 }],
  },
};

// PDF tools, loaded only when the summary needs them. They're served from this site (vendor/), not a CDN, since
// school, library and court networks often block cdnjs (BT77). They are cdnjs's files byte for byte: the tests check
// each against the hash cdnjs publishes for it. No integrity attribute: on this site it guards nothing the page itself
// doesn't, and it stops a page opened straight from the disk from loading them. A file cut short on the way is caught
// by its global missing instead.
const LIBS = {
  pdfLib: { src: "vendor/pdf-lib/1.17.1/pdf-lib.min.js", global: "PDFLib" },
  pdfJs: { src: "vendor/pdf.js/3.11.174/pdf.min.js", global: "pdfjsLib" },
  pdfJsWorker: { src: "vendor/pdf.js/3.11.174/pdf.worker.min.js" },
};

const FORM = {
  caption: "Caption (top of each form)",
  answers: "Your other answers",
  appearance: "Appearance by Self-Represented Person in Civil Case",
  answer: "Answer",
  service: "Certificate of Service",
  fwAppearance: "Appearance by Unrepresented Person",
  fwMotion: "Verified Motion for Fee Waiver",
  fwOrder: "Order on Fee Waiver (the judge completes the rest)",
  sign: "Signatures",
  contMotion: "Verified Motion for Continuance",
  contOrder: "Order on Verified Motion for Continuance (the judge completes the rest)",
};
const formNumber = (sit, form) => (sit.formNumbers && sit.formNumbers[form]) || FORM_NUMBER[form];
const FORM_NUMBER = {
  [FORM.appearance]: "CCA-GF-1225-6003", [FORM.answer]: "CCA-GF-0626-6008",
  [FORM.fwAppearance]: "CCA-GF-0420-3012", [FORM.fwMotion]: "CCA-GF-0420-3006", [FORM.fwOrder]: "CCA-GF-0420-3007",
  [FORM.contMotion]: "CCA-GF-1219-3002", [FORM.contOrder]: "CCA-GF-1219-3002",
};
window.appParts++;
