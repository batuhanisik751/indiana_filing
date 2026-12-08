# indiana_filing

**Indiana Court Form Helper** is a step-by-step web tool for self-represented Indiana litigants. People pick what their case is about (or the form they need) and answer one question at a time. Each answer fills its spot on an official Indiana court form. At the end, a summary shows the completed form and flags anything missing or incomplete, and people fix it by changing their own answers.

The tool explains what each question means and never writes an answer for you. Where a flag points out a likely mistake, it may show the form's own way of writing it, like "all except 3" for the Answer's lists or "None" for a phone number you don't have. It does not give legal advice and does not file anything with the court.

Every question says where its answer prints and links to the blank official form. "Show it on the form" opens a small picture of the form with that spot highlighted, and it stays open from one question to the next.

Every question also has an "I'm not sure" button: the question is left blank, remembered, and flagged on the summary (with where to look for that kind of answer) until it's answered. On the summary, every answer has an Edit link; an edit can be saved or cancelled, and any questions the change opens are asked before going back, including earlier answers that come back. A typed answer opens in a box right in its row, with Save and Cancel, and is checked the same way as on its question; the flags, the score and the filled form update at once. A choice, and a change that brings up another question (like a case number for another county or court), go through the question itself, and "Open the full question" is always there. Emptying the box takes the old answer off the device right away, as on the question screen, and Cancel puts it back. "Choose a different form" on the summary and on every question, except while editing one answer, goes to the first screen; the answers stay until another form is confirmed.

The progress bar fills with the needed answers filled in, on every question and on the summary: a blank, "I'm not sure" or an optional question leaves it where it is, and the words beside it say which question this is ("Question 8 of 20 · 5 of 17 needed answers"). The summary shows how many of the needed answers are filled in. Each Missing flag says why that answer matters, from the court rule or the official form, with a link to the rule when there is one. It also warns about what may be a complete Social Security number, account or card number, PIN or password in a typed answer, because [Access to Court Records Rule 5](https://rules.incourts.gov/Content/records/rule5/current.htm) says these come out of court papers unless the case needs them. The warning never repeats the number, and it can't catch everything. It flags an address that seems to be missing its street or box number, unit number, city, state or ZIP code, or whose ZIP code is badly formed or doesn't match the state. That check runs only on the device, so an address is never sent anywhere to be looked up, and it can't tell whether an address is real or whether a building has apartment numbers. It also flags a phone or fax number with the wrong number of digits, or one that can't be a real U.S. number. It can't tell whether a number works. And it flags an email that looks mistyped, naming the likely fix, like gmial.com for gmail.com. That check also runs only on the device, the email still prints as typed, and it can't tell whether an address works.

A "Get help" button at the top of every screen opens a short list of free help, which the footer repeats: the Indiana Legal Help Desk (housing legal navigators, with its hours), Indiana Legal Help's directory of free and low-cost legal help, Indiana Free Legal Answers, what court staff can help with, and the Indiana courts' Self-Service Legal Center.

At the end, people can preview the filled official form and download it as a PDF. On a page of the preview shown large, each answer printed on it can be tapped (or reached with Tab) to change it in a small box over the page, checked the same way as on its question; the page is then made again with the change. A choice opens its question, a total worked out from other answers can't be tapped, and a page added to continue a long answer says to change it where it starts. Downloads come as all forms together to print, or each form on its own to e-file (Indiana's E-Filing User Guide says appearance documents go under the Appearance filing code, other documents under a separate code, and a proposed order under the "Proposed Order" code). People who e-file can sign with "/s/" and their name, which the guide allows; people who file on paper get blank signature lines to sign by hand.

Below the download, "What to do next" lists the steps for that situation and filing method: deadline, signing, filing online or at the courthouse, fees, sending copies, court dates and free help. Every statement names and links its official Indiana source (Indiana Legal Help, the Indiana E-Filing User Guide, the Small Claims Manual, the court rules). For what can happen to the person who owes after a money judgment, the main source is Indiana Legal Services, a nonprofit law firm that gives free civil legal help to eligible low-income people; the Small Claims Manual covers collecting a judgment from the winner's side. Where a rule comes close but doesn't settle something, like what missing a hearing can mean in a debt or injury case, the steps quote the rule, say what it doesn't name, and point to court staff and free legal help instead of guessing.

MVP prototype, Team 5, AI for Impact (Northeastern University, Fall 2026), built for the Indiana Supreme Court Office of Judicial Administration.

## Kinds of cases

The first screen starts with the five kinds of civil cases the tool's forms fit, in order of how many were filed in Indiana courts in 2024, according to the [2024 Indiana Judicial Service Report](https://secure.in.gov/courts/iocs/files/2024-indiana-judicial-service-report.pdf) ("Cases Filed – All Courts," printed page 57, PDF page 63):

| Choice | Indiana case type | Filed in 2024 |
|---|---|---|
| I'm being sued over a debt | Civil Collections (CC) | 140,846 |
| I'm being sued in small claims court | Small Claims (SC) | 77,278 |
| I got eviction papers | Eviction (EV) | 68,866 |
| I'm being sued over an injury or damage | Civil Tort (CT) | 13,086 |
| I'm being sued in another kind of civil case | Civil Plenary (PL) | 10,718 |

Each one asks what the main paper is called (Notice of Claim or Complaint; "I'm being sued in small claims court" skips this) and, for a Notice of Claim, whether the person can make their court date. Then it explains what official sources say about that kind of paper and lets the person choose: the Appearance, the Appearance and Answer, or the continuance forms. On the summary, "Change these answers" reopens these questions, including the kind of case.

"My situation is different," below them, opens the forms directly (the table below), "I'm not sure which one fits," and links to the official self-help pages for protection orders, divorce, paternity, expungement and estates, whose forms the tool can't fill yet.

## Forms

| Choice | Official forms it fills |
|---|---|
| I'm not sure which one fits | Matches each choice to the papers the person has, and points to free legal help, court staff and mycase.in.gov |
| I'm being sued and need to respond to the complaint | Appearance by Self-Represented Person in Civil Case (CCA-GF-1225-6003) and Answer (CCA-GF-0626-6008) |
| I'm being sued and want to tell the court I'm representing myself | Appearance by Self-Represented Person in Civil Case (CCA-GF-1225-6003) |
| I'm starting a case and can't afford the filing fee | Appearance by Unrepresented Person (CCA-GF-0420-3012), Verified Motion for Fee Waiver (CCA-GF-0420-3006) and Order on Fee Waiver (CCA-GF-0420-3007) |
| I need to ask the court to move my hearing date | Appearance by Self-Represented Person in Civil Case (CCA-GF-1219-3000), Verified Motion for Continuance (CCA-GF-1219-3002) and the Order on Verified Motion for Continuance for the judge |

All forms are approved by the Coalition for Court Access and published on [IndianaLegalHelp.org](https://indianalegalhelp.org). See [forms/README.md](forms/README.md) for sources and form numbers.

## Blank official forms

The blank forms the tool fills are in [`forms/`](forms/), unchanged from Indiana Legal Help's copies, with their instructions:

| Packet | Forms inside | Download | Official source |
|---|---|---|---|
| Answer | Appearance (CCA-GF-1225-6003), Answer (CCA-GF-0626-6008) | [PDF](https://github.com/batuhanisik751/indiana_filing/raw/main/forms/answer-packet-CCA-GF-1225-6003-CCA-GF-0626-6008.pdf) | [Indiana Legal Help: Answer](https://indianalegalhelp.org/legal-topic/answer/) |
| Fee waiver | Appearance (CCA-GF-0420-3012), Verified Motion for Fee Waiver (CCA-GF-0420-3006), Order on Fee Waiver (CCA-GF-0420-3007) | [PDF](https://github.com/batuhanisik751/indiana_filing/raw/main/forms/fee-waiver-packet-CCA-GF-0420-3012-3006-3007.pdf) | [Indiana Legal Help: How to File Forms with the Court in Person](https://indianalegalhelp.org/how-to-file-forms-with-the-court-in-person/) |
| Continuance | Appearance (CCA-GF-1219-3000), Verified Motion for Continuance (CCA-GF-1219-3002), Order on Verified Motion for Continuance | [PDF](https://github.com/batuhanisik751/indiana_filing/raw/main/forms/continuance-packet-CCA-GF-1219-3000-3002.pdf) | [Indiana Legal Help: How to Ask for a New Court Date](https://indianalegalhelp.org/how-to-ask-for-a-new-court-date/) |

These copies were downloaded on November 2, 2026. Indiana Legal Help may post newer versions, so check the official source before filing.

### Keeping up with Indiana Legal Help

The forms are stored in the tool, so the tool works offline and never sends anything anywhere. That also means a revised form, or a changed fact the tool repeats, would go unnoticed. So `scripts/watch-sources.mjs` checks them against Indiana Legal Help's site:

- each stored form is still linked from its Indiana Legal Help page, and the file there is byte for byte the same as the one in `forms/`;
- each fact the tool repeats, listed in `QUOTED` in `app/official-forms.js`, is still said on its page: the filing fees, the Help Desk's hours and housing focus, the words the tool quotes from the court rules (Trial Rules 3.1, 11.1, 41, 55 and 86, Small Claims Rule 4, and Administrative Rule 8's case types and Marion County courts), and Indiana Legal Help's Service and Eviction FAQs.

GitHub Actions runs it every Monday (`.github/workflows/watch-sources.yml`), and its log says what changed. GitHub emails a failed scheduled run only to whoever last changed that workflow's schedule, so a failed run also opens an issue titled "Source watch found a change" (or adds to the open one), which notifies everyone watching the repository. GitHub turns off scheduled runs in a public repository after 60 days with no activity; if the Actions tab says the workflow is disabled, enable it there, or run the watch by hand. To run it by hand, from the repo root:

```bash
node scripts/watch-sources.mjs
```

The tool says when the fees and the Help Desk description were checked ("As of 12/04/2026, Indiana Legal Help says..."). When the watch reports a change, update the tool's wording, then that fact's `says` phrases and `checked` date in `QUOTED`. The footer in `form-builder-mvp.html` repeats the Help Desk's date by hand, because it has to show even when the scripts don't load; a test fails if it doesn't match `QUOTED`. For a revised form, see [forms/README.md](forms/README.md#updating-a-form).

### Forms for other case types

`forms/` also holds official forms for five other case types. The tool doesn't fill these yet. Each folder's README lists every file, its form numbers and where it came from.

| Case type | What's there | Folder | Official source |
|---|---|---|---|
| Protection orders | Petitions for an Order for Protection (for yourself or for a child), the Confidential Form, a cover sheet, instructions, and forms for later steps like dismissing, changing or extending an order | [`forms/protection-orders/`](forms/protection-orders/) | [Indiana courts: Protection, No Contact and Workplace Violence Restraining Orders](https://www.in.gov/courts/iocs/publications/po-forms/) |
| Divorce | Four packets (with or without children, spouses agree or don't), Spouse's Waiver of Service, Motion to Dismiss | [`forms/divorce/`](forms/divorce/) | [Indiana Legal Help](https://indianalegalhelp.org/legal-topic/divorce-with-children-when-spouses-agree/) |
| Paternity | Petition for Paternity packet, Paternity Waiver of Service | [`forms/paternity/`](forms/paternity/) | [Indiana Legal Help: Petition for Paternity](https://indianalegalhelp.org/legal-topic/petition-for-paternity/) |
| Expungement | Conviction and non-conviction petitions and orders, inserts, fee waiver, and instructions | [`forms/expungement/`](forms/expungement/) | [Indiana Legal Help: Expungement](https://indianalegalhelp.org/legal-topic/expungement-criminal-and-non-conviction/) |
| Estates | Small Estate Affidavit only. It isn't filed with the court, and we found no self-help forms for estate cases that are | [`forms/estates/`](forms/estates/) | [Indiana Legal Help: Small Estate](https://indianalegalhelp.org/legal-topic/small-estate/) |

The protection order forms are the Indiana courts' own forms, not Coalition for Court Access forms, and have no fill-in fields. These copies were downloaded on November 3, 2026.

## Try it

Open `form-builder-mvp.html` in a browser, or run a local server:

```bash
node scripts/serve.mjs
```

Then go to http://localhost:5190/. If that port is busy, pass another one, for example `node scripts/serve.mjs 5191`.

To copy the tool somewhere, keep the `app/` and `forms/` folders next to `form-builder-mvp.html`.

`vercel.json` serves the page at the site's root when hosted on Vercel, and asks search engines not to list it (`X-Robots-Tag: noindex`), because no lawyer has yet reviewed the wording. Remove that header once it's ready to be found. It also sends security headers: a Content-Security-Policy that allows scripts only from this site (no inline scripts, so the page's own small start-up scripts are in `boot/`), and refuses framing, plus `nosniff`, `Referrer-Policy` and `Permissions-Policy`. `tests/loading.test.mjs` serves the page with exactly those headers and fails if anything is refused, so run it after changing them or adding a library.

## Tests

`tests/` drives the real page in Chromium: the checks behind each flag, every form walked to a filled official PDF, saving, and what happens when a file doesn't load. Run them before each change:

```bash
cd tests && npm install && npx playwright install chromium && npm test
```

`tests/features/` has one file per feature, 10 or more tests each, with the edge cases named "edge:" (for example `07-email-check.test.mjs`). To run only those, or only one feature:

```bash
cd tests && npm run features
```

```bash
cd tests && node --test features/07-email-check.test.mjs
```

`tests/quality/` measures the checks on a fixed test set (item 18 on the MVP list): 117 filled-in forms, 74 with one planted mistake each and 43 with correct answers that look a little like mistakes. On the last run the checks caught all 74 mistakes and flagged none of the 43 correct cases. [quality/REPORT.md](tests/quality/REPORT.md) has the numbers by kind of check, what was missed and why the numbers may be better than real use. `quality.test.mjs` (part of `npm test`) fails if a change catches less or flags more; when a change does better, run `npm run quality` to make the report again.

To run the same tests in WebKit, the engine inside Safari, install it once with `npx playwright install webkit`, then run `npm run webkit`. This is the closest these tests get to an iPhone; it isn't a real phone or screen reader. `BROWSER=firefox npm test` runs them in Firefox (`npx playwright install firefox` first).

GitHub Actions runs the whole suite in all three browsers on every push to `main` and every pull request (`.github/workflows/tests.yml`), on macOS, since several layout tests measure the page with the system font iPhones and Macs use. Vercel still builds every push, but with Deployment Checks turned on in the Vercel project (Settings, Build and Deployment, Deployment Checks, with the "Tests" checks chosen), a push reaches the live site only once its tests pass. A failing check can be skipped with Force Promote on the deployment's page.

To test a hosted copy instead of the local file, give its address, for example `BASE_URL=https://indiana-court-form-helper.vercel.app/ npm test`. That also checks the site serves every file and asks search engines not to list it.

## Where the code is

`form-builder-mvp.html` is the page itself. Its code is in `app/`, one file per topic. They are plain scripts that share one global scope and load in the order listed at the bottom of the page, so opening the page directly still works, with no server or build step. A script can use anything from an earlier one while it loads, and anything from any of them once the app is running. If one of them doesn't load, for example on a bad connection, the page says so and asks for a reload. A host should serve them together, because an old cached copy of one file next to new copies of the others can break the page. To add a file, list it at the bottom of the page, end it with `window.appParts++;`, and add one to `window.appPartsNeeded` in `boot/start.js`. That count is how the page knows every file arrived whole.

| File | What it holds |
|---|---|
| `styles.css` | The look of the whole page, in light and dark |
| `official-forms.js` | The counties, links, official PDFs and libraries the app uses |
| `helpers.js` | Small tools: escaping text, numbers, money, dates and case numbers |
| `questions.js` | Every question the forms ask, with its help text |
| `continuance-fields.js` | How the court type fits on the forms, and where continuance answers land on its PDFs |
| `situations.js` | The four things someone can do here, and which questions and forms each one uses |
| `form-fields.js` | Where the Appearance, Answer and fee waiver answers land on their PDFs |
| `pdf-engine.js` | Loads the PDF tools, fits the text to the boxes and builds the filled PDF |
| `pdf-preview.js` | The preview and the download buttons on the summary |
| `next-steps.js` | "What to do next": the steps for each situation and their official sources |
| `sorting.js` | The kinds of cases on the first screen and the sorting questions after them |
| `saving.js` | The saved copy, what happens between tabs, and clearing data |
| `state.js` | What the page is holding right now, the Get help panel, and which questions are showing |
| `check-advice.js` | What "I'm not sure" says about where to look for an answer |
| `check-text.js` | Checks on typed text: dates, private numbers, answers that say nothing, and phone numbers |
| `check-address.js` | Works out what a typed address seems to be missing, on this device only |
| `checks.js` | The score on the summary, and every flag it shows |
| `screens.js` | The first screen, "Which one fits?", and the question screen |
| `where.js` | "Show it on the form": where each answer prints, and the picture of the form |
| `answers.js` | Saving an answer, pressing "I'm not sure", and going back to fix one |
| `summary.js` | The summary screen |
| `main.js` | Draws the current screen, handles the Back button and starts the app |

## Privacy

Nothing anyone types is sent anywhere, and the PDF is filled in the browser. The page uses the device's own fonts and serves the PDF tools itself, so using it contacts no other site. The PDF tools download only when the summary first builds the form or someone opens the picture of the form on a question.

Saving is off unless the person turns it on, because many people use a shared or public computer, like a library or courthouse kiosk. "Turn on saving," at the top of every screen, and a checkbox on the first screen turn it on. When it's on, answers are saved only in the person's own browser, so a refresh or a closed tab doesn't erase them, and the first screen offers to continue where they left off. Turning it off asks first, because it deletes what's saved. With saving off, the browser warns before a page with answers is closed or refreshed. In a private or incognito window, saved answers are gone when the window closes.

"Clear my data," also at the top of every screen, erases every answer on the page, in any other open tab, and the saved copy, and turns saving back off, so the next person on a shared computer starts with it off. "Delete saved answers" and "Start over" erase that form's answers, here and in any other open tab with the same form, and the saved copy, and turn saving off; a different form open in another tab is left alone, and if it holds the saved copy, saving stays on. With saving off, nothing is kept: a saved copy found when the page opens (for example one saved before saving became opt-in) is deleted. Only answers to questions that are shown are saved, so a hidden answer (like a home address after choosing the Address Confidentiality Program) leaves the saved copy as soon as that choice is made. If contact details are cleared this way and don't come back, the page says which ones. Text erased from a box leaves it right away too. With saving off, pressing Back after leaving the page clears the answers instead of showing them again. If saved answers aren't changed for 30 days, they are deleted the next time the page is opened. The top of the page says whether answers are being saved, including when the browser blocks saving or the form is open in two tabs. Only one copy is kept. If another tab saved something different, a tab asks before replacing it, and answers from different tabs are never mixed. A tab whose answers aren't in the copy says so, warns before closing, and can still save its own answers instead.

## How the PDF is made

The official PDFs in `forms/` are packed into one script per packet in `forms/data/` (run `node scripts/build-form-data.mjs` after replacing one), and the app loads only the packet the person needs. The app fills them with [pdf-lib](https://pdf-lib.js.org) 1.17.1 and shows the preview with [PDF.js](https://mozilla.github.io/pdf.js/) 3.11.174. Both, and the PDF.js worker, are in `vendor/` with their licenses, so networks that block CDNs (as many school, library and court networks do) don't stop the PDF. They are the files cdnjs serves, byte for byte: `tests/loading.test.mjs` checks each against its published SHA-384 hash, so to update one, replace the file and its hash there together. The first PDF still needs the connection to this site. If only the preview fails to load, the downloads still work. Opened straight from the disk, the page can't start the PDF.js worker, so PDF.js runs on the page itself, more slowly.

Answers that are longer than the lines on the official form (Answer items 3 to 6, and the reason on the Verified Motion for Continuance) continue on a page added right after that form, titled "Attachment to" the form, and the form's last line says "(continued on attached page)." The summary points this out. Characters the forms' standard font can't print are printed as the closest plain letter (for example "Ł" as "L") or "?", and the summary points those out too. Long names and other text that must be printed smaller than 7.5 points to fit a box on the official form (for example, a long company name in the caption) are pointed out as well, so people can check them in the preview.

The official forms print some text, and have answer lines, in the top inch of the page, where the E-Filing User Guide asks filers to leave space. That is the official layout, so the tool doesn't move anything.
