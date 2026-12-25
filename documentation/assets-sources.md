# Image, film, logo and font sources

Every picture is stored in the repository and served by the site itself. The list by role is `apps/public-website/src/content/assets.ts`; names, sources and crops are in `apps/public-website/scripts/photos.json`; the files are written by `npm run images`.

## The three kinds of picture

| Label on the site | `kind` in `photos.json` | What it is |
| --- | --- | --- |
| Photo d'illustration | none (default) | A licensed photograph of models and gyms that have nothing to do with XTRA BBF |
| Visuel de projet | `project` | A rendering or publication of the La Marsa project, made public by XTRA BBF or its partner |
| Photo du club d'origine | `origin` | A real picture of the club at Cité El Khadhra |

The label comes from the data, so a picture cannot be shown under another category. A photograph of the finished club will use the kind `club` and carries no label.

Pictures are cropped, and nothing else: no cut-out, no colour grading, no retouching. They match because photographs with the same dark light were chosen.

## Photo d'illustration

Source: Pexels. Licence: [Pexels licence](https://www.pexels.com/license/), free for commercial use, no credit required. It does not cover brands visible in a picture, and it forbids suggesting that a person shown endorses the club. Keep the label, and never present these people as members or coaches.

| Name | Where | Source |
| --- | --- | --- |
| `hero` | Hero, wide screens | [5327467](https://www.pexels.com/photo/5327467/) |
| `hero-portrait` | Hero, phones (same photograph, other crop) | [5327467](https://www.pexels.com/photo/5327467/) |
| `premiere-fois` | First visit | [4753986](https://www.pexels.com/photo/4753986/) |
| `final` | Closing section | [32695892](https://www.pexels.com/photo/32695892/) |
| `materiel-halteres` | Equipment | [14289784](https://www.pexels.com/photo/14289784/) |
| `materiel-barres` | Equipment | [5327468](https://www.pexels.com/photo/5327468/) |
| `materiel-bancs` | Equipment | [5327556](https://www.pexels.com/photo/5327556/) |
| `materiel-machines` | Equipment | [17706037](https://www.pexels.com/photo/17706037/) |
| `materiel-cardio` | Equipment | [7690217](https://www.pexels.com/photo/7690217/) |
| `materiel-fonctionnel` | Equipment | [4753897](https://www.pexels.com/photo/4753897/) |
| `objectif-muscle` | Goals | [19254705](https://www.pexels.com/photo/19254705/) |
| `objectif-force` | Goals | [5327523](https://www.pexels.com/photo/5327523/) |
| `objectif-poids` | Goals | [1552244](https://www.pexels.com/photo/1552244/) |
| `objectif-endurance` | Goals | [7690214](https://www.pexels.com/photo/7690214/) |
| `objectif-forme` | Goals | [4753990](https://www.pexels.com/photo/4753990/) |
| `objectif-mobilite` | Goals | [4164770](https://www.pexels.com/photo/4164770/) |
| `musculation` | Activities | [3490348](https://www.pexels.com/photo/3490348/) |
| `cardio` | Activities | [19254708](https://www.pexels.com/photo/19254708/) |
| `circuit` | Activities | [4162444](https://www.pexels.com/photo/4162444/) |
| `trx` | Activities | [4162447](https://www.pexels.com/photo/4162447/) |
| `cardio-mix` | Activities | [7690212](https://www.pexels.com/photo/7690212/) |
| `caf` | Activities | [6389888](https://www.pexels.com/photo/6389888/) |
| `abdos` | Activities | [2294362](https://www.pexels.com/photo/2294362/) |
| `stretching` | Activities | [4753983](https://www.pexels.com/photo/4753983/) |

## Visuel de projet

Copied from the public pages of the club's current website, https://xtrabbfpremium.com/. **All rights belong to XTRA BBF or its partner. There is no licence: this is a proposal to the owner, whose agreement is needed before any use beyond it.** The files offered there are small, so they look soft on large screens. Ask for the originals.

| Name | Source on xtrabbfpremium.com | Width |
| --- | --- | --- |
| `projet-facade` | `/media/premium/facade-512.webp` | 512 px |
| `projet-plateau` | `/media/premium/plateau-567.webp` | 567 px |
| `projet-accueil` | `/media/premium/accueil-567.webp` | 567 px |
| `projet-vestiaires` | `/media/premium/vestiaires-232.webp` | 232 px |
| `projet-sanitaires` | `/media/premium/sanitaires-256.webp` | 256 px |
| `journal-2026-11-20` | `/media/journal/2026-11-20-512.webp` | 512 px |
| `journal-2026-11-25` | `/media/journal/2026-11-25-567.webp` | 567 px |
| `journal-2026-11-26` (Building Fit Pro) | `/media/journal/2026-11-26-512.webp` | 512 px |
| `journal-2026-11-27` | `/media/journal/2026-11-27-567.webp` | 567 px |

The dates, captions and Instagram links of the journal were read on that website. The Instagram posts themselves were not opened.

That website's `robots.txt` asks automated visitors to stay away. It was opened in a browser for the comparison requested for this project, and should not be crawled.

## Photo du club d'origine

| File | What it is |
| --- | --- |
| `club-origine` | One frame of a film published by the club, shot at Cité El Khadhra |
| `public/videos/coaching`, `force`, `cardio` | Three silent loops of 2 to 3 seconds from the club's films, with the captions written over them removed |

**People can be recognised.** The club must have their agreement before the site goes online.

## Logo

The site uses a provisional wordmark set in type (`src/components/Wordmark.astro`, the only file that draws it). It is not a logo and does not imitate the club's. The real logo appears only inside the club's own project visuals. To install it, put the vector file in `public/brand/` and replace the content of that component; then renew `public/favicon.svg` and `public/og.jpg`.

## Fonts

| Font | Use | Licence |
| --- | --- | --- |
| Bodoni Moda | Titles | SIL Open Font License 1.1 |
| Mona Sans | Text and buttons | SIL Open Font License 1.1 |

Both are served from `public/fonts`; nothing is requested from Google Fonts.
