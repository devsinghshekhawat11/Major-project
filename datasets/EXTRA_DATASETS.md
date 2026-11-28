# Extra datasets for the "Passkeys in the Wild" re-analysis

Checked 2026-11-27. Every link below was opened and loaded on that date unless marked otherwise.
"Verified" means I read the page; it does not mean I downloaded and opened the data files.

The paper's current limits that these address: (a) 111 sites taken from one directory (FIDO), (b) codes made by hand from UX walkthroughs, so the F09/F10 "roaming authenticator" split is inferred, never observed in the WebAuthn options, (c) no popularity weighting or sampling frame, (d) no link to real-world usage.

## Tier 1: directly usable, open data, per site

### 1. State of Passkeys artifacts (Jannett et al., USENIX Security 2026)
- **What:** PASSKEYS-RADAR (aggregated 12 community passkey directories since 2021), well-known endpoint scans over 18M CrUX domains, and a per-site analysis sheet (`sheet.csv` / `sheet.xlsx`) for 208 manually registered sites. Variables include add/delete passkey flows, authentication modes, passkey scope, user identifier, attestation, **authenticator selection** and **user verification**.
- **Links:** repo https://github.com/RUB-NDS/state-of-passkeys-artifacts · Zenodo DOI https://doi.org/10.5281/zenodo.17898769 (evaluated version https://doi.org/10.5281/zenodo.18418005) · paper https://www.usenix.org/conference/usenixsecurity26/presentation/jannett
- **License:** Apache-2.0 (repo LICENSE). Zenodo record page did not load for me (rate limit), so confirm its licence there.
- **How it extends the paper (strongest candidate):**
  1. **Test H1/H2 mechanistically.** Join on domain with the 111 sites. If F09/F10 non-match sites are the ones whose `authenticatorSelection` sets `authenticatorAttachment: "platform"`, the Selective cluster is proven to be one WebAuthn parameter. This turns DECISIONS D1 ("consistent with one WebAuthn configuration choice, unverified") into a verified claim.
  2. **Inter-rater check.** Their deletion-flow and user-verification codes give an independent second coding for the overlapping factors (e.g. delete-passkey and identity-verification factors). Report Cohen's κ.
  3. **Coverage bias.** Compare the 111-site FIDO sample against their 872-site merged directory set to show what the FIDO directory over- or under-represents.

### 2. FidentiKit census of the Tranco top 100K (Bhardwaj & Sastry, PAM 2026)
- **What:** Browser crawl of the Tranco top 100K (March 2025). Passkey yes/no per site, detection method (UI, WebAuthn API calls, network, JS library, third-party IdP), site category, geography, rank bin. About 9.4K passkey sites reported (figure from a summary, verify in paper).
- **Links:** paper https://arxiv.org/abs/2602.15135 (CC BY-SA 4.0) · data/API https://netsys.surrey.ac.uk/softwares/fidentikit (JSON download at `/softwares/fidentikit/data`, OpenAPI at `/openapi.json`) · code https://github.com/socsys/fidentikit (MIT per project page)
- **License of the data:** not stated. Ask the authors before redistributing; citing and analysing is fine.
- **How it extends the paper:**
  1. **Sampling frame.** Place each of the 111 sites in a Tranco rank bin and category; test whether Standard vs Selective membership depends on popularity or category (χ² / logistic regression).
  2. **External validity.** Show how large the population the 111 sites stand for actually is (~9K passkey sites in the top 100K).
  3. Their logged `authenticatorAttachment` / `userVerification` / `residentKey` heuristics can, where present, play the same role as dataset 1 for H1/H2.

### 3. 2factorauth Passkeys Directory API
- **What:** Crowdsourced, per-domain JSON: `passwordless` (allowed/required), `mfa` (allowed/required), `documentation`, `recovery`, `notes`, `regions`. Files: `all.json`, `supported.json`, `passwordless.json`, `mfa.json`, each PGP-signed.
- **Links:** docs https://passkey.2fa.directory/api · base `https://passkeys-api.2fa.directory/v1/` · repo https://github.com/2factorauth/passkeys
- **License:** CC BY 4.0 (repo README; icons excluded). Maintainers ask for sponsorship for commercial use.
- **How it extends the paper:**
  1. **New covariates.** "Passwordless vs MFA-only" is not one of the 28 factors. Test whether MFA-only sites fall disproportionately into Selective (plausible: second-factor deployments often follow security-key-era guidance).
  2. **Regional scope.** `regions` lets you check whether the geographic mix of the sample drives any cluster.
  3. **Git history = longitudinal.** The commit history dates when each site gained passkeys; test whether early adopters (pre-2023 guidance) differ from late adopters. This directly tests the paper's "trace variation to FIDO/platform guidance" argument.

### 4. Tranco list
- **What:** Research top-1M domain ranking, archived daily, with permanent list IDs (citable, reproducible).
- **Links:** https://tranco-list.eu/ (CSV zip, API, BigQuery `tranco.daily.daily`, Python package `tranco`)
- **License:** not stated for Tranco itself; upstream sources listed (CrUX CC BY-SA 4.0, Majestic CC BY 3.0, Cloudflare Radar CC BY-NC 4.0). Cite the list ID you use.
- **How it extends the paper:** popularity weighting. Add rank as a covariate, report popularity-weighted implementation rates for Table 2, and check whether LGTM and Tailscale (the outliers in H5/H6) are low-traffic sites. Quote a fixed list ID for reproducibility.

## Tier 2: context and triangulation (aggregate, not per site)

### 5. FIDO Alliance Passkey Index (2025, 2026)
- **What:** Aggregate adoption metrics from relying parties (15 in 2026, compiled 21 Sep 2026): 36% of successful sign-ins use passkeys (26% in 2025); passkey sign-in success 93% vs 78% for passwords+MFA; 2.8× faster (n = 9).
- **Links:** https://fidoalliance.org/passkey-index/ · 2026 PDF https://fidoalliance.org/wp-content/uploads/2026/10/Passkey-Index-October-2026.pdf · 2025 PDF https://fidoalliance.org/wp-content/uploads/2025/10/FIDO-Passkey-Index-October-2025.pdf (2025 PDF not opened)
- **License:** none stated; cite as a published report. Not per-site, so it cannot be joined.
- **How it extends the paper:** Discussion-section evidence that UX consistency matters for outcomes (success-rate gap), and a reality check on the paper's motivation. Use as context, not as analysis input.

### 6. HTTP Archive / Web Almanac 2025 Security chapter
- **What:** Crawl statistics; the `publickey-credentials-get` Permissions-Policy directive appears in common header values (roughly 3.5 to 10% depending on list and client; figures came from a summary of the page, verify before quoting).
- **Links:** https://almanac.httparchive.org/en/2025/security (DOI 10.5281/zenodo.18246555). Raw data is HTTP Archive on BigQuery (queries linked from each figure).
- **How it extends the paper:** optional. A BigQuery query for WebAuthn JS calls or `publickey-credentials-*` headers on your 111 domains gives an automated signal of embedded/iframe WebAuthn use. Costs BigQuery quota; lower priority than 1–2.

### 7. FIDO Alliance Passkey Directory (the paper's own source)
- **What:** The interactive directory the 111 sites came from; marks synced vs device-bound.
- **Link:** https://fidoalliance.org/passkeys-directory/ · no API or download; page loads data dynamically.
- **How it extends the paper:** re-snapshot today and report which of the 111 sites have been added, removed or changed type since Jan–May 2025 (directory drift). Scrape only within the site's terms of use.

## Checked and not recommended as analysis data
- **passkeys.directory (1Password)** https://passkeys.directory: browsable only, no API, no licence. Use dataset 3 or 1 instead (dataset 1 already aggregates it).
- **Bitwarden passkeys-index** https://github.com/bitwarden/passkeys-index: open repo, but no licence file found. Usable only for counting/cross-checking; already aggregated by dataset 1.
- **Corbado passkey benchmark** https://www.corbado.com/passkey-benchmark-2026/web-passkey-readiness.md: vendor aggregate by OS/browser; full data is commercial. Cite at most.
- **Zenodo 14745291**, "Passkeys in Interpersonal Threat Models" https://zenodo.org/records/14745291: UI stepthrough sheets of account security interfaces (~170 MB). It is relevant to the delete and identity-verification factors, but its scope is abusability, its coverage is different, and no licence was visible. Possible qualitative cross-check only.
- **User studies** (Wi-Fi captive portal passkeys, arXiv 2603.25290; SSH-Passkeys, arXiv 2507.09022): no released participant data found. Cite them; you can't analyse them.
- **Ramat et al. SOUPS 2025 poster** https://www.usenix.org/conference/soups2025/presentation/ramat-poster: the earlier version of the same study. No separate data. Useful only to document how the factor count changed (27 in the poster, 28 in the paper).

## Suggested order of work
1. Dataset 1 join → verify H1/H2 at the WebAuthn-option level (highest payoff, one new table).
2. Datasets 2 + 4 → rank/category covariates and popularity-weighted Table 2.
3. Dataset 3 git history → adoption date vs cluster (tests the guidance-era explanation).
4. Datasets 5–6 → discussion context only.

Keep the "no new data collected" claim honest: these are third-party secondary datasets, so add a Data section listing each with its licence and snapshot date, and record joins and match rates in DECISIONS.md.
