# Why Passkey UX Varies Across Websites, and How FIDO Guidance Can Fix It

Final-year (major) project of **Dev Singh Shekhawat**, presented at the end-semester review on **3 December 2026**.

The project reproduces, corrects and explains Ramat et al., *"Passkeys in the Wild: A Systematic Study of FIDO2 User Experience Consistency Across Websites"* (SOUPS 2026), which coded 111 websites on 28 passkey UX factors and clustered them. We show where that analysis holds, where its numbers and clusters come from, and link the 111 sites to protocol-level data (Jannett et al., *The State of Passkeys*, USENIX Security 2026) to find variation the UX factors miss.

## Start here

| What | File |
|---|---|
| **Paper** (8 pages, PDF) | [`paper/PAPER.pdf`](paper/PAPER.pdf) |
| Paper source (self-contained HTML, rendered to PDF with Chromium) | [`paper/source/PAPER.html`](paper/source/PAPER.html) |
| **Endsem slide deck** (21 slides, with speaker notes and timings) | [`slides/SLIDE DECK.pptx`](slides/SLIDE%20DECK.pptx) |
| Deck generator (pptxgenjs) and its images | [`slides/src/`](slides/src/) |
| New-dataset linkage experiment (report, scripts, outputs) | [`experiments/new-datasets/`](experiments/new-datasets/) |
| Survey of extra datasets considered | [`datasets/EXTRA_DATASETS.md`](datasets/EXTRA_DATASETS.md) |
| **Full reproduction pipeline** (original data, code, frozen baseline, 21 regression tests, every generated table and figure, one entry point) | [`reproduction/`](reproduction/) |
| Reproduction logs | [`docs/`](docs/) |
| Sensitivity matrix (Table B5) | [`tables/table_B5_sensitivity_matrix.csv`](tables/table_B5_sensitivity_matrix.csv) |

## Key results

1. **The original pipeline reproduces exactly**: the distance matrix is bit-identical, the 89 / 20 / 2 clustering matches (ARI = 1.00), and the authors' scripts regenerate their workbooks byte for byte. 12 of the 84 Table 3 cells are one point above conventional rounding because the authors' script uses `math.ceil`; this is a reporting artefact, not a data error.
2. **Two factors are duplicates.** F09 (security-key setup) and F10 (cross-device setup) agree on 111/111 sites. The "Selective" cluster is exactly "F09 = non-match", i.e. sites that block roaming authenticators; removing the duplicated information dissolves most of it.
3. **The headline consistency score (0.57) mostly restates factor prevalence**: the baseline mean pairwise distance is within 0.2% of its marginals-only (column-shuffle) expectation, and the scale is anchored by one extreme pair (Free Tax USA vs LGTM).
4. **Three clusters are not what the data prefer.** Every criterion picks k = 2, which only separates LGTM and Tailscale; the k = 3 silhouette (0.20) is below the 0.25 "substantial structure" threshold.
5. **Protocol-level variation the UX factors miss** (87 of 111 sites linked to State of Passkeys): username-first login leaks account existence (39/40 vs 0/47 usernameless); user-verification policy is inconsistent (18 sites differ between registration and login); 36 of 64 tested sites skip at least one server-side check. Every Selective site sends `authenticatorAttachment: "platform"` (13/13).
6. **Recommendations** for the FIDO design guidelines, for factor-based audits, and for sites at the protocol level (paper §IX).

Full details: [`docs/FINDINGS.md`](docs/FINDINGS.md) and the paper.

## Repository layout

```
paper/
  PAPER.pdf                     final paper
  source/PAPER.html             source the PDF is rendered from
slides/
  SLIDE DECK.pptx               endsem slide deck
  src/build.js                  deck generator + images (dots.png, fig-000.png, fig-001.png, silk_b.png)
experiments/new-datasets/
  REPORT.md                     linkage experiment write-up
  src/01_join.py … 04_extra.py  join, features, analysis, extra checks
  out/*.csv                     all generated tables
datasets/EXTRA_DATASETS.md      external datasets considered, links and licences
docs/
  FINDINGS.md                   full findings and verdict per hypothesis (H1–H6)
  BASELINE_METHODS.md           how the original analysis was re-run
  BASELINE_RESULTS.md           reproduced numbers
  DECISIONS.md                  judgment calls made during the re-analysis
  DEVIATIONS.md                 where we departed from the original method and why
  AUTHOR_QUERIES.md             open questions for the original authors
tables/table_B5_sensitivity_matrix.csv
reproduction/                   full re-analysis pipeline (see "Map of the paper" below)
  run_all.py                    single entry point: regenerates everything, then runs the tests
  data/raw/                     the 12 files of Zenodo record 20709272 (CC BY 4.0), read-only
  src/                          pipeline modules, baseline package, paper generator
  baseline/                     frozen baseline: data, checksums, paper assets (Tables B1-B6, Figs B1-B4)
  tables/ figures/ reports/     Phase 1 audit outputs
  variation/                    Section VII exploratory checks
  tests/                        21 regression tests with frozen expectations
```

## Reproducing

**Paper PDF** from the HTML source (Chromium via Playwright, Letter size, page size taken from the CSS):

```js
const { chromium } = require('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.goto('file://' + require('path').resolve('paper/source/PAPER.html'), { waitUntil: 'networkidle' });
await p.pdf({ path: 'paper/PAPER.pdf', preferCSSPageSize: true, printBackground: true });
await b.close();
```

**Slide deck**:

```bash
cd slides/src
npm install pptxgenjs react react-dom react-icons sharp
node build.js "../SLIDE DECK.pptx"
```

`build.js` optionally loads a theme post-processor from `./apply_theme.js` (or `$APPLY_THEME_JS`); without it the deck is built with its inline styling.

**New-dataset experiment** (Python 3, pandas, scipy, scikit-learn, tldextract): the scripts expect local copies of the external data, which are not redistributed here:

- State of Passkeys artifacts, https://github.com/RUB-NDS/state-of-passkeys-artifacts (commit 7850bc9, Apache-2.0): `notebooks/sheet.csv` and the `*-merged.json` directory file.
- 2FA Passkeys Directory, https://github.com/2factorauth/passkeys (commit 6dbfa2e, CC BY 4.0).
- The original study's data, Zenodo DOI [10.5281/zenodo.20709272](https://doi.org/10.5281/zenodo.20709272) (CC BY 4.0), for `analyze.xlsx`; a copy is in `reproduction/data/raw/analyze.xlsx`.

Run the scripts in order, passing data and output paths as arguments: `01_join.py <analyze.xlsx> <rub_dir> <2fa_repo> <out_dir>`, then `02_features.py`, `03_analysis.py` and `04_extra.py` (each takes `<out_dir>` first; see the `sys.argv` line at the top of each script for the second argument). Outputs are written to `out/`. See `REPORT.md` §1 for versions and join rules.

**Full re-analysis and the paper itself** (Python 3.13; about 10 minutes):

```bash
cd reproduction
python -m venv .venv && .venv/bin/pip install -r requirements-lock.txt
python -m venv .venv_authors && .venv_authors/bin/pip install -r requirements-authors-lock.txt   # runs the authors' scripts unchanged
.venv/bin/python run_all.py
```

`run_all.py` deletes and regenerates every derived file, table, figure and report from `data/raw/`, writes the paper to `reproduction/paper/PAPER.html` and `PAPER.pdf` (Edge if present, else Chromium via Playwright: `pip install playwright`, then `playwright install chromium` or set `CHROMIUM_PATH`), and ends with the 21 regression tests; it exits non-zero if any fails. On Windows use `.venv\Scripts\python`. See [`reproduction/README-reanalysis.md`](reproduction/README-reanalysis.md).

## Map of the paper

Every number in the paper is read from a generated file, never typed in: `src/paper_build.py` builds Sections I–VII and IX–XI from the files below, `src/paper_candidate.py` adds Section VIII from `src/baseline/external_values.py` (transcribed from `experiments/new-datasets/REPORT.md`), and `src/paper_final.py` applies the final title, authors and repository link. All paths are under `reproduction/` unless they start with `experiments/`.

| Paper | Produced by | Files |
|---|---|---|
| §III Data and reproduction (MD5s, authors' scripts, bit-identical matrix, Table 2/3 checks, mode) | `task1_reproduce.py` | `data/raw_checksums.txt`, `tables/t1a_*`, `t1b_*`, `t1c_*`, `t1d_discrepancy_table.csv`, `reports/01_reproduction.md` |
| §IV Baseline D1–D5, Fig. 1 | `task2_redundancy.py`, `phase2_build.py`, `phase2_assets.py` | `baseline/data/`, `baseline/DEVIATIONS.md`, `baseline/CHECKSUMS.txt`, `baseline/paper_assets/figure_B4_dependency_crosstabs.*`, `tables/t2a_*` |
| §V Distances, shuffle null, Table I, Fig. 2 | `task3_metric.py`, `phase2_build.py`, `phase2_assets.py` | `baseline/work/baseline_distance_summary.csv`, `baseline_mode_sensitivity.csv`, `tables/t3a_*`, `baseline/paper_assets/table_B1_*`, `figure_B1_*` |
| §VI Clusters, Tables II–III, Fig. 3 | `task4_clustering.py`, `phase2_sensitivity.py`, `phase2_assets.py` | `baseline/work/baseline_cv_*.csv`, `sens_*.csv`, `pvalues_holm.csv`, `baseline/paper_assets/table_B4_*`, `table_B5_*`, `figure_B3_*` |
| §VII Why factors vary, Tables IV–V | `phase3_variation.py`, `paper_build.py` | Table V checks: `variation/*.csv`. Table IV (factor sources) and the reasons column are a reading of the codebook and the guidance pages [3]–[11], written in `paper_build.py`; pattern labels per factor in `src/baseline/factors.py` |
| §VIII Variation the UX factors miss, Tables VI–VII | `experiments/new-datasets/src/01–04` | `experiments/new-datasets/out/*.csv`, `REPORT.md` |
| Original paper's printed values used for comparison | – | `src/baseline/paper_values.py` |

## Data and credit

- Original study and data: B. Ramat et al., SOUPS 2026; data and scripts on Zenodo (CC BY 4.0), redistributed unchanged in `reproduction/data/raw/` with MD5s in `reproduction/data/raw_checksums.txt`. The original paper PDF is not included (cite it instead).
- Protocol-level data: L. Jannett et al., USENIX Security 2026; RUB-NDS artifacts (Apache-2.0).
- No new personal data was collected.
