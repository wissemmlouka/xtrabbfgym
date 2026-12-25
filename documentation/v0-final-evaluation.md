# V0: final evaluation

Checked on 25 December 2026, on the static preview built by the same export as GitHub Pages, and on the full application (API, PostgreSQL, dashboard). Reference: [competitive audit](competitive-audit-v0.md).

## 1. Improvements

- The site tells the club's story: 2019 at Cité El Khadhra, then La Marsa.
- New sections: what makes the place, equipment, first visit, project journal.
- The opening is a film made of five photographs, with a pause button.
- The gallery shows four large, sharp photographs, labelled as illustrations. The project's own visuals are in the journal.
- Goals explain themselves, filter the activities and fill in the form. "Développer ma force" is new.
- Five activity families, all with results. "Ciblé" is new.
- Durations are one choice, taken over by "Être informé des tarifs".
- Every picture says what it is: illustration, project visual, or first club.
- The demonstration form says before and after that nothing is sent.
- A new visual identity: ink, ivory, restrained gold, Bodoni Moda and Mona Sans.

## 2. Weaknesses resolved

| | Before | Now |
| --- | --- | --- |
| A. Storytelling | Two places without a story | "De Cité El Khadhra à La Marsa", with a picture of each |
| B. Equipment | Nothing | Six families with explanation, purpose and picture, in `src/content/equipment.ts` |
| C. First visit | Nothing | Three steps, no free session promised |
| D. Project journal | Nothing | Four publications with date and link, in `src/content/journal.ts` |
| E. Origin of the activities | Presented as if they were La Marsa's | A visible notice; each discipline can be marked "À confirmer" or hidden from the dashboard |

Also corrected: the unconfirmed "offre de lancement", "Maquette" in the navigation, and the logo, replaced by a provisional wordmark in a single component.

## 3. Comparison with the official site

A judgement, not a score. No visitor has been asked.

| Criterion | Advantage | Why |
| --- | --- | --- |
| Brand | Official | It has the real logo. Ours is provisional until the owner approves |
| Visual hierarchy | V0 | One main action per section, varied layouts |
| Content | Even | Same facts. The V0 adds goals to the form and a FAQ on the prototype |
| Photography | V0, with a reservation | More pictures, all labelled; but most show other gyms, while the official gallery shows the project |
| Equipment | V0 | Six families instead of four, each with its purpose |
| Activities | Even | The official site gives more detail per discipline; the V0 shows them all at once |
| First visit | Even | Same three steps |
| Journal | Even | Same publications; the V0 gives more room to their pictures |
| Memberships | V0 | One statement on prices, and the duration goes into the form |
| Conversion | V0 in design, unproven | Goal and duration are kept, two required fields. No conversion rate has been measured, and the preview collects nothing |
| Transparency | Even | Both label pictures and say what is not decided |
| Mobile | V0 for design, not measured against it | No overflow from 360 to 1440 pixels, button always in reach |
| Accessibility | Not compared | The V0 passes the automatic checks below. The same checks were not run on the official site |
| Performance | Not compared | The V0 was measured against our previous version only |
| Technical quality | Not compared | The code of the official site is not available |

## 4. Remaining limitations

- The form of the preview sends nothing. The full application saves requests, but needs a server.
- The remaining project visuals, façade and publications, are 512 to 567 pixels wide.
- The gallery and the picture of the first club are illustrations: no sharp photograph of either club was available.
- Instagram posts were not opened: dates and captions come from the official site.
- Tested in Chromium only. Safari, Firefox and real phones remain to be tried, as does a screen reader.
- French only.

## 5. Information the owner must supply

- Agreement to use the name, the project visuals and the films; agreement of the people who can be recognised.
- Opening date; prices and conditions for 1, 3, 6 and 12 months.
- Phone, e-mail, WhatsApp and opening hours of La Marsa.
- The programme of La Marsa, and its timetable.
- Equipment brands and models, if they may be named.
- Coaches: names, photographs, qualifications, agreement.
- Legal details of the company, and who answers requests about personal data.

## 6. Replace after approval

1. The wordmark, favicon and sharing picture, with the vector logo.
2. The project visuals, with the original files, then with photographs of the finished club.
3. The illustration photographs, first the opening one, then equipment and activities.
4. The illustration in the club story, with a sharp photograph of Cité El Khadhra.

How: [assets-sources.md](assets-sources.md).

## 7. Test results

| Check | Result |
| --- | --- |
| Backend, unit and integration tests on PostgreSQL 17 | 28 unit and 50 integration tests passed, build successful |
| Public site, unit tests | 29 of 29 passed |
| Public site, `astro check` | 0 errors, 0 warnings |
| Dashboard, tests and production build | 25 of 25 passed, build successful |
| Browser tests on the full application | 17 scenarios, two of them on the opening film, added later. First run on 15: 12 passed at first; the other 3 found one defect in the contact list, corrected, then passed |
| Accessibility (axe, WCAG 2.2 A and AA) | No violation on 6 pages, the menu and the form, at 390, 820 and 1440 pixels |
| Sideways overflow at 360, 390, 430, 768, 1024, 1440 pixels | None |
| Links of the preview | 62 internal links and anchors, none broken. External links are listed, not opened |
| Preview: 5 menu links, 6 goals, 4 durations, 6 filters | All correct |
| Preview: empty form, wrong number, complete form | Two refusals explained, then the demonstration screen. No data request left the page |
| WhatsApp | Correct number and message in the link; no message sent |
| Script errors | None |

Speed, with a simulated slow connection (1.6 Mbit/s, 150 ms, processor slowed four times), served from the test machine:

| | Largest element shown | Data at arrival | Data after reading everything | Layout shift |
| --- | --- | --- | --- | --- |
| V0, phone | 0.89 s | 463 KB | 1,697 KB | 0.002 |
| Previous version, phone | 0.76 s | 224 KB | 1,315 KB | 0.001 |
| V0, computer | 0.90 s | 438 KB | 1,769 KB | 0.004 |
| Previous version, computer | 0.77 s | 229 KB | 1,368 KB | 0.001 |

One run each. The V0 is about 0.1 s slower at arrival, for one more title font and more sections. Data at arrival includes the four other photographs of the opening film, fetched once the page is displayed. Real figures will depend on the hosting.
