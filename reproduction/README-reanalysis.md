# Re-analysis and frozen baseline: Ramat et al., "Passkeys in the Wild" (SOUPS 2026)

`README.md` in this folder is the authors' original README, left unchanged. This file describes the re-analysis.

## Layout

| path | content |
|---|---|
| `data/raw/` | read-only copies of the 12 files of Zenodo record 20709272 (CC BY 4.0) |
| `requirements.txt` | the authors' original, byte-identical to `data/raw/requirements.txt` |
| `requirements-lock.txt` | pinned analysis environment (`.venv`) |
| `requirements-authors-lock.txt` | pinned environment with only the authors' requirements (`.venv_authors`, used to run their scripts) |
| `src/` | Phase 1 modules (`step0_inventory`, `task1`–`task4`), Phase 2 modules (`phase2_*`), Phase 3 (`phase3_variation`), the paper generator (`paper_build` → `paper_candidate` → `paper_final`) and the reusable `baseline` package |
| `src/baseline/` | `load_baseline`, `rms_distance`, `gower_matrix`, `per_factor_consistency`, `implementation_rates`, `cluster_validation`; paths come from `src/baseline/config.py` (overridable with `PASSKEYS_*` environment variables) |
| `baseline/` | **the frozen baseline**: `data/`, `DATA_DICTIONARY.md`, `DEVIATIONS.md`, `paper_assets/` (Tables B1–B6, Figures B1–B4), `BASELINE_METHODS.md`, `BASELINE_RESULTS.md`, `AUTHOR_QUERIES.md`, `CHECKSUMS.txt`, `work/` (machine-readable intermediate results) |
| `tests/` | pytest regression tests; frozen expectations in `tests/fixtures/baseline_expected.json` |
| `tools/freeze_expected.py` | re-freezes the test expectations (run only for a deliberate, documented change) |
| `reports/`, `tables/`, `figures/`, `FINDINGS.md` | Phase 1 audit |
| `DECISIONS.md` | every judgment call (Phase 1 and Phase 2) |

## Reproduce

Windows (PowerShell):

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements-lock.txt
py -3 -m venv .venv_authors
.\.venv_authors\Scripts\python -m pip install -r requirements-authors-lock.txt
.\.venv\Scripts\python run_all.py
```

Linux / macOS:

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements-lock.txt
python3 -m venv .venv_authors && .venv_authors/bin/pip install -r requirements-authors-lock.txt
.venv/bin/python run_all.py
```

`run_all.py` regenerates everything (about 4–10 minutes, dominated by bootstrap and permutation runs), builds the
final paper as `paper/PAPER.html` and `paper/PAPER.pdf`, and ends with `pytest`; it exits with a non-zero code if any
regression test fails. The PDF uses Microsoft Edge if installed, else Chromium through Playwright
(`pip install playwright`, then `playwright install chromium` or set `CHROMIUM_PATH` to an installed Chromium).

Verified 2026-11-28 on Linux (Python 3.13) against the committed outputs, which come from Windows (Python 3.15):
all 21 tests pass; every CSV and report is identical apart from line endings, interpreter paths and two
Ward-on-MDS cophenetic values that differ in the 16th significant digit; `paper/PAPER.html` is byte-identical to
`../paper/source/PAPER.html` when built from the committed figure PNGs (regenerated PNGs differ only in rendering
bytes), and the PDF text is identical (8 pages).

## Using the baseline in later analyses

```python
import sys; sys.path.insert(0, "src")
from baseline import load_baseline, rms_distance, per_factor_consistency, cluster_validation
df = load_baseline("V1")            # or "V0", "V1-merge-only", "V2"
D = rms_distance(df)                # authors' RMS distance / 2
```
