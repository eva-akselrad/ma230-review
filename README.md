# MA230 Testing Initiative (Midterm 2 and Final review)

Endless practice for MA230 (Discrete Structures): the **Final exam** (16 chambers, the default) and **Midterm 2** (14 chambers, Chapters 5–6). Each course keeps its own progress; credits and achievements are shared. Courses live in `public/js/sections/index.js`; final-only generators are in `public/js/sections/final/`. Worked sheets: `/final-sheet` and `/sheet`. Live at https://review.evaakselrad.com.

Portal-flavoured, original: a deadpan "Proctor" runs fourteen test chambers (voice lines in `public/js/ui/voice.js`). Every question is generated on the spot, so you never run out. The app keeps you on one section until you've mastered it, then moves you to the next one in sheet order, mixing in the occasional review question from sections you've already finished.

## Mastery

A section is mastered when all of these hold (see `RULES` in `public/js/core/engine.js`):

- at least 12 answered
- 9 of the last 10 right
- the last 5 in a row right
- every question type in the section answered right at least once

A missed question type comes back (as a new variant) two questions later. Progress is stored in `localStorage`, and optionally on the server under a username (no password, on purpose): `src/worker.js` serves `GET`/`PUT /api/progress/<name>` from the `PROGRESS` KV namespace, and `public/js/core/sync.js` uploads a second after each answer and pulls the newer copy on load.

## Sections

| # | Section | Sheet |
|---|---|---|
| 1 | Σ and Π notation | 1 |
| 2 | Proof by induction | 2 |
| 3 | Sums by formula (Gauss sum, geometric sum, evens) | 3 |
| 4 | Recursion & iteration | 4 |
| 5 | Second-order recurrences | 5 |
| 6 | Set-builder & subsets | 6 |
| 7 | Venn diagrams (clickable) | 7 |
| 8 | Power sets | 8 |
| 9 | Proving set statements | 9 |
| 10 | Functions on finite sets (arrow diagrams) | 10 |
| 11 | Functions on infinite sets | 11 |
| 12 | Countability | 12, 15 |
| 13 | Relation properties | 13 |
| 14 | Equivalence classes | 14 |

## Layout

```
public/
  index.html, sections.html, sheet.html   pages (Stage Menu navigation)
  css/app.css
  js/main.js                              mounts the view for each page
  js/core/   rng, exact fractions + answer parser, KaTeX rendering, question builders, set expressions, mastery engine
  js/sections/<topic>.js                  one module per section: { id, title, chapter, sheet, blurb, kinds }
  js/ui/     quiz view, figures (Venn, arrow diagrams), sections + sheet pages
  vendor/    KaTeX, Stage Menu
test/generators.test.mjs                  generates every question type hundreds of times and checks it
```

### Adding questions

Each section module exports `kinds`: `{ name: { label, gen } }`. Typed answers are only ever plain whole numbers, comma lists, letters or bit strings; `num()` turns fractions, powers and 7+ digit answers into multiple choice automatically. A generator returns a question built with the helpers in `js/core/q.js`: `mc`, `tf`, `multi`, `num`, `list`, `setInput`, `text`, `venn`, `order`. Add a kind and it joins the rotation and the mastery requirements automatically. To add a section, write a module and list it in `js/sections/index.js`.

Correctness is checked by brute force where possible: set statements are tried on all 256 Venn-region patterns, relation properties on a window of integers, equivalence classes by listing every string.

## Develop

```
npm install
npm test          # node test/generators.test.mjs [runs per type]
npm run dev       # wrangler dev
npm run deploy    # wrangler deploy (static assets Worker, custom domain review.evaakselrad.com)
```

Navigation is [Stage Menu](https://github.com/eva-akselrad/stage-menu), vendored in `public/vendor/`.
