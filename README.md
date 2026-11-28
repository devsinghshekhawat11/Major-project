# Why Passkey UX Varies Across Websites, and How FIDO Guidance Can Fix It

Final-year (major) project of **Dev Singh Shekhawat**, presented at the end-semester review on **3 December 2026**.

The project reproduces, corrects and explains Ramat et al., *"Passkeys in the Wild: A Systematic Study of FIDO2 User Experience Consistency Across Websites"* (SOUPS 2026), which coded 111 websites on 28 passkey UX factors and clustered them. We show where that analysis holds, where its numbers and clusters come from, and link the 111 sites to protocol-level data (Jannett et al., *The State of Passkeys*, USENIX Security 2026) to find variation the UX factors miss.

## Start here

| What | File |
|---|---|
| **Paper** (8 pages, PDF) | [`paper/paper_candidate.pdf`](paper/paper_candidate.pdf) |
| Paper source (self-contained HTML, rendered to PDF with Chromium) | [`paper/source/paper_candidate.html`](paper/source/paper_candidate.html) |
| **Endsem slide deck** (18 slides, with speaker notes and timings) | [`slides/slides_candidate.pptx`](slides/slides_candidate.pptx) |
| Deck generator (pptxgenjs) and its images | [`slides/src/`](slides/src/) |
| New-dataset linkage experiment (report, scripts, outputs) | [`experiments/new-datasets/`](experiments/new-datasets/) |
| Survey of extra datasets considered | [`datasets/EXTRA_DATASETS.md`](datasets/EXTRA_DATASETS.md) |
| Reproduction logs | [`docs/`](docs/) |
| Sensitivity matrix (Table B5) | [`tables/table_B5_sensitivity_matrix.csv`](tables/table_B5_sensitivity_matrix.csv) |

## Key results

1. **The original pipeline reproduces exactly**: the distance matrix is bit-identical, the 89 / 20 / 2 clustering matches (ARI = 1.00), and Tables 2–3 match cell for cell. Odd values in Table 3 come from `math.ceil` in the authors' script, not data errors.
2. **Two factors are duplicates.** F09 (security-key setup) and F10 (cross-device setup) agree on 111/111 sites. The "Selective" cluster is exactly "F09 = non-match", i.e. sites that block roaming authenticators; removing the duplicated information dissolves most of it.
3. **The headline consistency score (0.57) mostly restates factor prevalence**: the mean pairwise distance is within about 1% of its marginals-only expectation, and the scale is anchored by one extreme pair (Free Tax USA vs LGTM).
4. **Three clusters are not what the data prefer.** Every criterion picks k = 2, which only separates LGTM and Tailscale; the k = 3 silhouette (0.20) is below the 0.25 "substantial structure" threshold.
5. **Protocol-level variation the UX factors miss** (87 of 111 sites linked to State of Passkeys): username-first login leaks account existence (39/40 vs 0/47 usernameless); user-verification policy is inconsistent (18 sites differ between registration and login); 36 of 64 tested sites skip at least one server-side check. Every Selective site sends `authenticatorAttachment: "platform"` (13/13).
6. **Recommendations** for the FIDO design guidelines, for factor-based audits, and for sites at the protocol level (paper §IX).

Full details: [`docs/FINDINGS.md`](docs/FINDINGS.md) and the paper.

## Repository layout

```
paper/
  paper_candidate.pdf           final paper
  source/paper_candidate.html   source the PDF is rendered from
slides/
  slides_candidate.pptx         endsem deck
  src/build.js                  deck generator + images (dots.png, fig-000.png, fig-001.png, silk_b.png)
experiments/new-datasets/
  REPORT.md                     linkage experiment write-up
  src/01_join.py … 04_extra.py  join, features, analysis, extra checks
  out/*.csv                     all generated tables
datasets/EXTRA_DATASETS.md      candidate external datasets, links and licences
docs/
  FINDINGS.md                   full findings and verdict per hypothesis (H1–H6)
  BASELINE_METHODS.md           how the original analysis was re-run
  BASELINE_RESULTS.md           reproduced numbers
  DECISIONS.md                  judgment calls made during the re-analysis
  DEVIATIONS.md                 where we departed from the original method and why
  AUTHOR_QUERIES.md             open questions for the original authors
tables/table_B5_sensitivity_matrix.csv
```

## Reproducing

**Paper PDF** from the HTML source (Chromium via Playwright, Letter size, page size taken from the CSS):

```js
const { chromium } = require('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.goto('file://' + require('path').resolve('paper/source/paper_candidate.html'), { waitUntil: 'networkidle' });
await p.pdf({ path: 'paper/paper_candidate.pdf', preferCSSPageSize: true, printBackground: true });
await b.close();
```

**Slide deck**:

```bash
cd slides/src
npm install pptxgenjs react react-dom react-icons sharp
node build.js ../slides_candidate.pptx
```

`build.js` optionally loads a theme post-processor from `./apply_theme.js` (or `$APPLY_THEME_JS`); without it the deck is built with its inline styling.

**New-dataset experiment** (Python 3, pandas, scipy, scikit-learn, tldextract): the scripts expect local copies of the external data, which are not redistributed here:

- State of Passkeys artifacts, https://github.com/RUB-NDS/state-of-passkeys-artifacts (commit 7850bc9, Apache-2.0): `notebooks/sheet.csv` and the `*-merged.json` directory file.
- 2FA Passkeys Directory, https://github.com/2factorauth/passkeys (commit 6dbfa2e, CC BY 4.0).
- The original study's data, Zenodo DOI [10.5281/zenodo.20709272](https://doi.org/10.5281/zenodo.20709272) (CC BY 4.0), for `analyze.xlsx`.

Run the scripts in order, passing data and output paths as arguments: `01_join.py <analyze.xlsx> <rub_dir> <2fa_repo> <out_dir>`, then `02_features.py`, `03_analysis.py` and `04_extra.py` (each takes `<out_dir>` first; see the `sys.argv` line at the top of each script for the second argument). Outputs are written to `out/`. See `REPORT.md` §1 for versions and join rules.

The full re-analysis pipeline of the original study (frozen baseline, regression tests and the single entry point that regenerates every number in the paper) lives in the project codebase; this repository holds the paper, deck, linkage experiment and the reproduction logs.

## Data and credit

- Original study and data: B. Ramat et al., SOUPS 2026; data and scripts on Zenodo (CC BY 4.0).
- Protocol-level data: L. Jannett et al., USENIX Security 2026; RUB-NDS artifacts (Apache-2.0).
- No new personal data was collected.
