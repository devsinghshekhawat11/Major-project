# DECISIONS — judgment calls and their reasons

## Environment and data
1. **Data source.** Files were downloaded fresh from the Zenodo API (record 20709272) into `data/raw/` and set read-only. Copies were already in the project root. All 12 MD5s matched the Zenodo record and the local copies (`data/raw_checksums.txt`), so the two sources are interchangeable.
2. **Smart App Control.** On this machine Windows Smart App Control blocked every compiled numpy build. I did not change it myself. The user turned it off, and nothing else was changed.
3a. **Root `requirements.txt` was overwritten (disclosed).** The project root held a copy of the authors' original `requirements.txt` (MD5 d82de8542166643b161e808944d452cf). My `pip freeze` overwrote it with our pinned list (MD5 now 283c31c8…). The original is byte-identical in `data/raw/requirements.txt`. I re-hashed the other 11 root originals after the run, and all still match `data/raw_checksums.txt`.
3b. **Two environments.** `.venv_authors` is built only from the authors' requirements.txt and pinned in `requirements_authors.txt`. Task 1a runs their scripts with this interpreter, falling back to the analysis venv with a warning in the report if it is absent. `.venv` is the analysis environment, pinned in `requirements.txt`.
3. **Python version.** The only interpreter installed is Python 3.15.2, which is newer than the authors' "3.8+". The authors' `requirements.txt` is unpinned, so I installed current versions and pinned them in our `requirements.txt` (numpy 2.5.5, pandas 3.1.1, scipy 1.18.1, scikit-learn 1.9.1, matplotlib 3.11.2, openpyxl 3.1.5, seaborn 0.13.2). seaborn is included only so the authors' script can run.
4. **Two runs of the authors' scripts (1a).** Run 1 uses a clean environment, which shows the `click` crash. Run 2 adds a 2-line stub module named `click` on `PYTHONPATH`. This lets `cluster-analysis.py` run **without editing it**, because the import is unused. Each script runs in a fresh copy under `build/authors_run/`, so raw files are never overwritten.
5. **"Their-script value" for mean/median/mode.** `euclidean-distance.py` never prints these values; it only draws them as legend labels. I import the unmodified file and call its own functions, and I capture the values passed to `plt.axvline`.

## Task 1
6. **"My value" for Tables 2 and 3** uses round-half-up on the exact rate (conventional rounding). The exact rate is also reported. Where a cluster is entirely N/A for a factor, the rate is reported as *undefined*, not 0.
7. **Table 3 average row.** No script produces it. I tested four candidate definitions. The printed values equal the mean of the 28 ceiling-rounded script values, with undefined cells counted as 0.
8. **Mode.** I report the authors' method (most frequent exact float value) as the primary reproduction, plus 10 alternative binnings. I avoided a KDE mode because its bandwidth choice adds another arbitrary parameter.
9. **Cluster label matching.** Clusters are matched by membership, not by label number. fcluster numbers differ from the paper's numbers: in `website_clusters.xlsx`, Experimental = 1 and Standard = 3.

## Task 2
10. **Agreement statistics use only cells where both factors are applicable.** I added Cohen's κ, which was not requested, because raw agreement between two near-constant factors (e.g. F08, F19) is high by chance.
11. **V1 merge.** F09/F10 agreement is exactly 111/111, so they were merged into one column `F09+F10`, carrying the common value.
12. **V1 recode of F20/F21.** {2,3} → 3 and 1 → 1, as specified. Note that the 3 rule exceptions (Minter, Crowdin) also become 3.
13. **V1c (extra).** I added V1 with *all* roaming-authenticator information removed (F09+F10, F20, F21). It separates "redundancy" from "the underlying design decision".
14. **Decision trees.** These use all 28 V0 columns as numeric ordinal features, with `random_state` fixed. I report training accuracy and leave-one-out accuracy. F09 and F10 are identical, so which one the tree picks is a tie broken by column order.
15. **"Relabelled sites" in 2e.** Each new cluster is mapped to the paper cluster it overlaps most. A site counts as relabelled when its mapped label differs from its paper label.

## Task 3
16. **Permutation null (3a).** Each column is shuffled independently, N/A cells included, so each factor's N/A count is preserved. The normalized mean is re-normalized by each permutation's own maximum, exactly as the paper would. The un-normalized mean and mean-squared distance are also reported, because the max confounds the normalized statistic.
17. **Analytic expectation.** With N/A present, the per-pair denominator varies, so I use Σ π_f·2s²_f / Σ π_f (π_f = share of pairs where f is co-applicable). This is exact with no N/A. I verified it exactly on the 19 complete factors, and it matches the permutation mean to 3e-4.
18. **Per-factor "pair agreement"** counts unordered applicable pairs with identical codes. Entropy uses log base 3 over {1,2,3}, excluding N/A.
19. **V2 recode order.** The F24 rule runs first, then F23 (→ F15, F16), then F15 (→ F16). The F15 rule therefore also applies to F15 cells that were just recoded from N/A. F28 keeps 2 genuine N/A cells where F24 = full.
20. **V2-alt.** DEL_LEVEL = number of F24–F28 coded partial or full (0–5), computed from V2. Remaining N/A count as "not satisfied". For the paper metric, the level is mapped linearly onto 1–3 (1 + 2c/5) so that 0 is not read as N/A. For Gower it is stored as c+1 with range 5.
21. **Gower range = theoretical scale range** (2 for 1–3; 5 for DEL_LEVEL), not the observed range. The observed range would make Gower dataset-relative again, which is the problem H5 is about. All 28 original factors use both codes 1 and 3 (see the per-factor counts in the inventory), so for them the observed and theoretical ranges coincide and the choice changes nothing today. It matters only for future samples or subsets.
22. **"rms_abs" metric (extra).** The paper's RMS divided by its theoretical maximum of 2, not the observed max. It isolates the normalization effect from the distance definition.
23. **H4 site-level test (extra).** The "weakest sites" are the 8 with F23 or F24 = non-match. Their mean distance to all others is compared between V1 (structural N/A dropped) and V2 (coded non-match), using only absolute-scale metrics.

## Task 4
24. **Combinations.** (paper, V0) and (Gower, V2) as requested. I added (Gower, V0) and (paper, V2) to separate the metric effect from the recode effect.
25. **Ward.** Ward needs Euclidean input, so it runs on classical (Torgerson) MDS coordinates built from the positive eigenvalues. The negative-eigenvalue share is reported: 3% for the paper metric, about 28% for Gower.
26. **Merge-height gap at k** = the range of cut heights that yields exactly k clusters, i.e. height(merge k→k−1) − height(merge k+1→k). Best k = the largest gap.
27. **Bootstrap (Hennig clusterboot).** Average linkage on the resampled distance submatrix, with duplicates kept (distance 0). Jaccard is computed on the unique resampled sites, taking for each original cluster the best match among bootstrap clusters. The run uses k = 3 and the best k. One RNG stream is seeded from SEED + 4.
28. **Permutation null for silhouette.** I report the null at the observed best k, at k = 3, and with the null also maximized over k = 2..10. The last one is the fair comparison, because the observed best k was itself chosen by maximization.
29. **Outlier rule.** A site is flagged when its mean distance to its own cluster exceeds that cluster's 95th percentile, as specified. By construction this flags about 5% of each cluster. It is descriptive, not a test.
30. **109-site runs (added after review).** On the full sample, every k-selection criterion picked k = 2 = {LGTM, Tailscale} vs the rest. Silhouette rewards isolating far outliers, and the column-shuffle null also scatters those two all-non-match profiles. So the full-sample "beats the null" result could be detecting only the outliers. I repeated 4a–4f with LGTM and Tailscale removed for paper/V0, Gower/V2 and paper/V1 (tags `/109`).
30b. **4g "best-supported" solution = Gower/V2/109, k = 2 (105 vs 4).** It uses the corrected metric and variant, has the highest silhouette among the 109-site runs (0.339), is bootstrap-stable (0.997 / 0.96), and beats the maximized null (p = 0.03). Its k = 3 version (104 / 4 / 1) is profiled for comparison. LGTM and Tailscale are reported separately as outliers. Cluster names come from the data: the largest is "Main group", and the others are named by the factors they most lack.

## Seeds and reproducibility
31. A single seed, `SEED = 20260725`, is set in `src/common.py`. Task 3 uses `default_rng(SEED)` and Task 4 uses `default_rng(SEED + 4)`. Re-running `python run_all.py` from a clean state regenerates all outputs.
