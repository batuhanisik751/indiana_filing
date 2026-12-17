# Indiana Court Form Helper: Product Specification

Dec 17, 2026 · @Gaurav Gurunath Choughule

## Overview

Indiana Court Form Helper is a free web tool that helps self-represented Indiana litigants fill out official, Coalition for Court Access (CCA)-approved court forms, one question at a time. Each answer fills its spot on the real official PDF. The person reviews a summary that flags missing or likely-wrong answers, then previews and downloads the filled form with steps for what to do next.

| Item | Detail |
| --- | --- |
| Status | MVP prototype, under user testing |
| Built by | Team 5, AI for Impact, Northeastern University, Fall 2026 |
| Built for | Indiana Supreme Court Office of Judicial Administration |
| Reviewed by | Indiana Legal Help (ILH) |
| Forms filled | Appearance, Answer, General Fee Waiver packet, Continuance packet |
| Code | [github.com/batuhanisik751/indiana\_filing](https://github.com/batuhanisik751/indiana_filing) |

The tool gives legal information, not legal advice, and it does not file anything with the court.

## Problem and goals

People sued in Indiana civil cases often respond without a lawyer, on forms written for courts. Mistakes such as a skipped paragraph, a wrong county, or monthly hours entered as weekly can cost them a defense or a fee waiver. The tool lowers those mistakes without telling anyone what to say.

**Goals**

- Fill the actual official PDFs, never a recreated form, so the CCA’s form approval still holds.
- Ask one plain question at a time and explain each one from an official source.
- Catch likely mistakes before filing, and let people fix them by changing their own answers.
- Hand over a ready-to-file PDF, split for e-filing when needed, with sourced next steps.
- Work on public computers and phones without sending personal data anywhere.

**Non-goals**

- Giving legal advice, or writing any answer for the person.
- Filing with the court or connecting to Indiana’s e-filing system.
- Deciding whether a person qualifies for a fee waiver or has a valid defense.
- Storing any data on a server.

## Users and settings

The main user is a self-represented litigant in an Indiana civil case, most often someone being sued. Many use a shared computer or a phone.

| User | Need | Setting |
| --- | --- | --- |
| Person being sued (debt, small claims, eviction, injury, other civil) | Appearance, Answer, or a new hearing date | Home phone or laptop |
| Person starting a case who can’t pay the fee | General Fee Waiver packet | Home, library |
| Kiosk user | Same forms, with nothing left behind for the next person | Library or courthouse kiosk |
| Navigator or court staff | Point people to a tool that gives information, not advice | ILH Help Desk, clerk’s office |

The first screen lists the five civil case kinds the forms fit, ordered by 2024 Indiana filings: Civil Collections (140,846), Small Claims (77,278), Eviction (68,866), Civil Tort (13,086), and Civil Plenary (10,718). Source: [2024 Indiana Judicial Service Report](https://secure.in.gov/courts/iocs/files/2024-indiana-judicial-service-report.pdf).

Two more cards follow them: “I’m starting a case and can’t afford the filing fee” opens the fee waiver, and “I can’t go to court on my court date” opens the continuance. Above the first card, the screen says the tool explains each question, gives no legal advice and files nothing.

## Scope

The tool fills four situations, all on official CCA forms published by [Indiana Legal Help](https://indianalegalhelp.org).

| Situation | Official forms filled |
| --- | --- |
| Respond to a complaint | Appearance by Self-Represented Person in Civil Case (CCA-GF-1225-6003) and Answer (CCA-GF-0626-6008) |
| Tell the court I’m representing myself | Appearance (CCA-GF-1225-6003) |
| Start a case without paying the fee | Appearance by Unrepresented Person (CCA-GF-0420-3012), Verified Motion for Fee Waiver (CCA-GF-0420-3006), Order on Fee Waiver (CCA-GF-0420-3007) |
| Move a court date | Appearance (CCA-GF-1219-3000), Verified Motion for Continuance (CCA-GF-1219-3002), Order on Verified Motion for Continuance |

“I’m not sure which one fits” matches each choice to the papers the person has and points to free help.

**Out of scope for now:** protection orders, divorce, paternity, expungement and estates. Their official forms are stored in `forms/`, and the first screen links to their official self-help pages. Family law fee waivers go to ILH’s Family Filing Fee Waiver form instead.

## User journey

A person goes from picking their situation to a filled official PDF in one sitting, fixing flagged answers on the way.

![User journey: every flag sends the person back to their own answer before the PDF](user-journey.png)

A Missing or Check flag on the summary opens its question; the answer is rechecked when saved. “Not sure which one fits” and the sorting questions sit before the first step.

## Functional requirements

Each requirement below is built and covered by automated tests in `tests/features/`.

| Area | Requirement |
| --- | --- |
| Questions | One question per screen. Only questions that apply are shown, and an answer that adds a question says so. |
| Explanations | Every question says what it means, cites its official source, and says where its answer prints. “Show it on the form” highlights that spot on the blank form. |
| Word list | Legal words can be tapped on questions, the what-fits screens and next steps, and show definitions quoted word for word from the official instructions and the Small Claims Manual. |
| Not sure and skip | “I’m not sure” leaves a question blank, remembers it, and flags it on the summary with where to look. |
| Progress | One counter names the question, like “Question 3 of 24”. The bar fills only with needed answers, and the summary says how many are filled in. |
| Case number | Reads the county and court from the case number and asks the person to confirm them. |
| Answer paragraphs | Asks which paragraphs are admitted, denied, or can’t be admitted or denied. Flags a paragraph in two lists or left out. |
| Defenses | Not required, but labelled “Important”: the instructions say defenses not listed now may be lost. More shows the instructions’ definition and seven common examples, word for word. Typing None clears the flag. |
| Typed-answer checks | Flags likely mistakes in addresses, phone and fax numbers, emails, dates, and case numbers. A possible SSN, account number or password gets its own red “Private” flag, listed first. |
| Fee waiver money | Accepts “$1,200” style amounts. Asks about income for the person and the people they support. Asks how wages are paid (hourly, salary, by the job), the pay period, and hours per week or month. Adds up the totals. |
| Wage math | Monthly wages are the actual pay, to the cent: hourly rate × hours (weekly hours × 52 ÷ 12), or a salary or job pay turned into a month’s pay. For a salary, the per-hour line is the month’s pay ÷ hours, so rate × hours may differ by a few cents. |
| Signing | Before signing a Verified Motion, quotes its “I affirm under penalties for perjury” oath and ILH’s definition of perjury. The fee waiver also quotes its sworn statements 1 and 2. |
| Summary | A checklist of Private, Missing and Check flags, each with a Fix link and its reason. Every answer has an Edit link, with in-place editing for typed answers. With nothing flagged, it says what the checks can’t see. |
| PDF | Fills the official PDF in the browser. Downloads all forms together to print, or each form alone to e-file. Signs “/s/ Name” for e-filers, or leaves lines to sign by hand, named by form. |
| Preview | Shows the filled pages. On an enlarged page, each answer can be tapped to change it. |
| Next steps | Lists deadline, what happens if a date is missed, signing, filing, fees, sending copies, court dates, what happens at the court date, and free help. Each step cites its official source. |
| Steps PDF | “Save or print these steps (PDF)” makes a PDF of every step with its sources, on the device. It says it isn’t a court form. |
| Get help | On every screen: ILH Help Desk, free legal help directory, Indiana Free Legal Answers, court staff, Self-Service Legal Center. |
| Saving | Off by default. When on, it says answers stay on this device only, and to turn it off on a shared computer. Deleted after 30 days unused. “Clear my data” erases everything. |

## Legal information boundary

The tool reports what official sources say and never advises. These rules apply to every line of text in it.

- Every explanation, flag reason and next step names and links its source: ILH instructions and pages, Indiana Trial Rules, Small Claims Rules, Access to Court Records Rule 5, the E-Filing User Guide, the Small Claims Manual, or Indiana Legal Services.
- Glossary definitions are quoted word for word from the official instructions.
- The tool never writes an answer. Where a flag points out a likely mistake, it may show the form’s own wording, like “None” or “all except 3”.
- Where a rule comes close, like Trial Rule 55 on missing a court date, the step leads with what the rule says can happen. What it doesn’t name sits under More, with a pointer to court staff and free legal help.
- No text says losing is automatic.
- Questions only the person can decide, like which defenses apply, say the tool can’t decide them and point to free legal help.

One shared line, “This tool explains what each question means. It does not give legal advice and does not file anything with the court.”, appears on the first screen, by the downloads, and in the steps PDF.

`vercel.json` asks search engines not to list the site until a lawyer reviews the wording.

## Privacy, security and accessibility

Nothing a person types leaves their device: the PDF is filled in the browser, and the page contacts no other site.

**Privacy**

- Saving is off by default, because many people use library or courthouse kiosks. The tool warns not to turn it on there.
- When saving is on, one copy is kept in the person’s own browser and deleted after 30 days unused.
- “Clear my data” erases answers in every open tab and the saved copy, and turns saving back off for the next person.
- Answers to hidden questions, like a home address after choosing the Address Confidentiality Program, leave the saved copy at once.
- Address, phone and email checks run only on the device. No address is looked up online.

**Security**

- A Content-Security-Policy allows scripts only from the site itself, with no inline scripts, and refuses framing.
- Also sent: `nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `X-Robots-Tag: noindex`.
- The PDF tools are served from the site (`vendor/`), pinned to cdnjs’s published SHA-384 hashes.

**Accessibility**

- Every answer box is named by its question for screen readers. Progress bars, choices and dialogs carry labels.
- Text size and contrast controls, light and dark themes, and phone-friendly layouts are tested.
- Not yet done: a check with a real screen reader (NVDA, VoiceOver), which ILH raised for kiosk users and ADA compliance.

## Architecture and technology

The tool is a static web page: plain HTML, CSS and JavaScript, with no server code, database or build step.

![Architecture: all filling happens on the device; servers only serve files and check sources](architecture.png)

- **Page:** `form-builder-mvp.html` loads 22 scripts from `app/`, one per topic, sharing one scope. It also works opened straight from disk.
- **PDF:** the three official packets are stored base64-encoded in `forms/data/`, one script per packet, loaded only when needed. [pdf-lib](https://pdf-lib.js.org) 1.17.1 fills them; [PDF.js](https://mozilla.github.io/pdf.js/) 3.11.174 shows the preview. Both are served from `vendor/`, since school, library and court networks often block CDNs.
- **Long answers** continue on an added “Attachment to” page, and the form’s last line says so.
- **Hosting:** Vercel serves the files with the security headers in `vercel.json`. With Deployment Checks on, a push goes live only after its tests pass.

## Upkeep

A weekly automated check catches a revised form or a changed quoted fact on ILH’s site, so the stored copies can’t go stale unnoticed.

- **What’s checked:** `scripts/watch-sources.mjs` confirms each stored form is still linked from its ILH page and is byte for byte the same file. It also confirms each quoted fact in `QUOTED` is still on its page: the filing fees ($157 and $185), the Help Desk’s hours and housing focus, words quoted from Trial Rules 3.1, 11.1, 41, 55 and 86, Small Claims Rule 4, Administrative Rule 8, and ILH’s Service and Eviction FAQs.
- **When and who hears:** GitHub Actions runs it every Monday. A failed run opens a GitHub issue titled “Source watch found a change”, or comments on the open one, so everyone watching the repository is notified. The run’s log says what changed.
- **Keeping it running:** GitHub turns off scheduled runs in a public repository after 60 days with no activity. If the Actions tab says the workflow is disabled, someone must enable it or run the watch by hand.
- **What users see:** the fees and Help Desk text start with “As of” the date they were last confirmed, and the fee text says to ask the clerk.
- **Updating a form:** replace the PDF in `forms/`, check its field names, run `node scripts/build-form-data.mjs`, then update the form’s ILH address and rerun the watch.
- **Updating a quoted fact:** change the tool’s wording, then the fact’s phrases and checked date in `QUOTED`. A test keeps the footer’s hand-typed date equal to it.

The watch doesn’t catch new rules, new forms, or wording changes in pages the tool links but doesn’t quote.

## Quality and testing

The suite drives the real page in a real browser: 974 tests, all passing in Chromium on the team’s latest full run. On one Windows copy of the code, the PDF tool hash check fails even though the files match the repository; the cause is still open.

| Suite | What it covers |
| --- | --- |
| `tests/features/` | 38 files, one per feature or review round, with edge cases marked “edge:”. Includes a first-time-user review and five rounds of break testing |
| `flows.test.mjs` | Every form walked to a filled official PDF |
| `checks.test.mjs` | The checks behind each flag |
| `saving.test.mjs` | Saving, clearing data, and behaviour across tabs |
| `loading.test.mjs` | The live site’s security headers, a file that fails to load, and the pinned PDF tool hashes |
| `quality.test.mjs` | 117 test forms: 74 with one planted mistake, 43 correct but mistake-like |
| `tests/sources/` | An unchanged copy of the Small Claims Manual, so word-for-word quotes are checked against it |

On the quality set, the checks caught all 74 planted mistakes and flagged none of the 43 correct cases ([REPORT.md](https://github.com/batuhanisik751/indiana_filing/blob/main/tests/quality/REPORT.md)). Real use will be messier than a fixed set.

GitHub Actions runs the suite in Chromium, WebKit (Safari’s engine) and Firefox on macOS for every push to `main` and every pull request. Vercel can hold a deploy until those checks pass.

## Success measures, limitations and open questions

**Success measures in place today**

- Checks catch all planted mistakes on the quality set, with no false flags on correct answers.
- Every form walks to a filled official PDF in three browser engines.
- The weekly watch confirms stored forms and quoted facts still match ILH.

No measures from real users exist yet, because the tool doesn’t collect data by design.

**Known limitations**

- Checks can’t tell whether an address, phone number or email actually works.
- The Answer’s defenses are free text. The tool can’t judge whether a defense or its supporting facts are enough.
- Fees differ by case kind and county. The tool quotes ILH’s civil figures and sends people to the clerk.
- The first PDF needs a connection to the site. Opened straight from disk, the preview runs more slowly.
- No lawyer has reviewed the wording yet.

**Open questions**

- [ ] How will success be measured with real users without collecting their data, for example through kiosk observation or Help Desk feedback?
- [ ] Who maintains the tool after the course, watches the repository for source-watch issues, and keeps the scheduled run enabled?
- [ ] When will a lawyer review the wording, so the noindex header can come off?
- [ ] Which case type comes next: family law, given ILH’s planned Help Desk expansion?
- [ ] When can a real screen reader check be done with kiosk users?
- [ ] Wording left for OJA to decide: the email choice for court papers, the Answer and Appearance signature and service-date wording, and papers titled “Petition”, which no source the tool uses covers.

## Sources

- [Project repository and README](https://github.com/batuhanisik751/indiana_filing)
- [Indiana Legal Help](https://indianalegalhelp.org): official CCA forms and instructions
- [Indiana Legal Help: Filing Fee Questions](https://indianalegalhelp.org/filing-fee-frequently-asked-questions/)
- [Indiana Legal Help Desk hours and focus](https://indianalegalhelp.org/when-is-the-legal-help-desk-available-and-what-issues-does-it-cover/)
- [2024 Indiana Judicial Service Report](https://secure.in.gov/courts/iocs/files/2024-indiana-judicial-service-report.pdf)
- Indiana Legal Help’s review of the prototype (Answer and Fee Waiver feedback)
