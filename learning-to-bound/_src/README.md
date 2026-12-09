# Learning to Bound project page: build sources

`../index.html` is generated from the files in this folder. Edit here and rebuild; do not edit the built page by hand.

This folder is not published. GitHub Pages skips folders whose names start with an underscore.

## Rebuild

    npm ci
    node build.mjs ..              # writes ../index.html and ../katex/

The build checks every count quoted in the text against `data/tables.json` and stops if one no longer matches. It also refuses em dashes, and the words "under review", "oral" and "poster".

## What is where

| File | Purpose |
|---|---|
| `src/page.html` | The template: all copy and structure. `{{name}}` placeholders are filled by `build.mjs`. TeX goes in `\( \)` and `\[ \]` and is rendered at build time. |
| `src/styles.css` | All CSS, shared in design with the Neural Dual Bounds page. The text fonts load from the site root. |
| `src/app.js` | Confidence-level toggles, row read-outs on the bound chart, BibTeX copy. The page is complete without it. |
| `data/parse_tables.py` | Reads Tables 2, 3 and 15 of the paper out of `pdftotext -layout` output into `data/tables.json`. |
| `build.mjs` | Renders the math with KaTeX, draws the figures as SVG and HTML, runs the checks, writes the page. |
| `og.mjs` | Renders `../og-card.png`, the 1200 by 630 link preview. |
| `test/shot.mjs` | Screenshots on desktop, phone and dark, with checks for console errors, horizontal overflow and the toggles. |

## Refresh the numbers from a new version of the paper

    pdftotext -layout paper.pdf paper_layout.txt
    python3 data/parse_tables.py paper_layout.txt data/tables.json
    node build.mjs ..

Table numbers are hard-coded in `parse_tables.py`. If the camera-ready renumbers them, update them there. If a count quoted in the text changes, the build stops and names it; update the check and the sentence together.

## Test

    python3 -m http.server 8765 --bind 127.0.0.1     # from the repository root
    node test/shot.mjs                               # screenshots go to shots/, which git ignores
    node og.mjs .. http://127.0.0.1:8765             # regenerate the link preview

These need Playwright. Set `CHROME_PATH` to use a specific browser binary.

## Updated by hand

- Links. The page links arXiv 2610.39305. When the AAAI proceedings version is out, add it to the hero buttons and the resources list in the `#paper` section of `src/page.html`, and update the BibTeX.
- The acceptance figure in the hero (13.2%, 5,545 of 42,024), the same figure the homepage shows.
- `../paper-first-page.jpg`: page 1 of the arXiv PDF, cropped, 560 px wide.
- The hero chart is a schematic with illustrative values, and says so on the page. The counts under it are from Table 2.
