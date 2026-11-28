# Exploratory experiment: do the new datasets show new ways passkey implementations differ?

Status: **exploratory, kept separate**. Nothing in the paper, baseline, data or the main repo was changed. Everything here lives in `experiments/new-datasets/` and can be deleted as a unit.
Date: 2026-11-27.

## Bottom line

**Yes, with one strong result, two medium ones, and a clear limit on what this data can support.**

The State of Passkeys data (Jannett et al., USENIX Security 2026) contributes almost all of it. It covers 87 of the paper's 111 sites with the WebAuthn options each site actually sends, plus a server-side security test. Three aspects are missing from the 28 factors, vary more than the paper's high-variation threshold (agreement ≤ 0.60), and are mostly unrelated to any existing factor:

| # | New aspect | Spread across the 87 sites | Agreement | Strongest link to an existing factor | Evidence |
|---|---|---|---|---|---|
| N1 | **Login mode, and the account-enumeration leak it causes** | 40 username-first, 40 usernameless only, 7 passkey as 2nd factor only | 0.42 | none (F17 Cramér's V ≈ 0, F18 weak) | **Strong**: deterministic mechanism |
| N2 | **User-verification (UV) policy** | create: 45 required, 31 preferred, 3 discouraged, 8 not set | 0.40 | F17, V = 0.53 | **Medium** |
| N3 | **Server-side verification of the WebAuthn response** | 36 of 64 tested sites skip at least one high-impact check | 0.61 | none (V ≤ 0.30) | **Medium**: third-party test, partly a different field |

The data also does three useful things for the existing paper:
- It **confirms the mechanism behind the Selective cluster, but only in one direction**. Every Selective site in the overlap sends `authenticatorAttachment: "platform"` (13 of 13). But 12 Standard sites send it too (Fisher p = 5×10⁻⁹).
- It gives an **independent second coding of four factors**: F18 κ = 0.89, F12 κ = 0.66 (97.7% raw agreement), F09 κ = 0.61, F13 κ = 0.47.
- It gives a **concrete fix for F25 Authenticator-Cleanup**: the WebAuthn Signals API. Only 5 of 87 sites use it.

The other three datasets add little, as set out below. Treat this as a candidate new section ("Beyond the UX factors: protocol-level variation"), not a replacement for anything.

---

## 1. Data and joins

| Dataset | What I used | Version | Licence | Join to the 111 sites |
|---|---|---|---|---|
| State of Passkeys artifacts | `notebooks/sheet.csv` (872 rows, 208 sites fully evaluated: WebAuthn create/get options, login modes, re-auth, account-enumeration and 50 server-side attack checks); `*-merged.json` (872-site directory union with first-listed dates) | GitHub RUB-NDS/state-of-passkeys-artifacts @ 7850bc9 (2026-10-21) | Apache-2.0 | registrable domain: **108/111** listed, **87/111 fully evaluated** (Standard 73/89, Selective 13/20, Experimental 1/2) |
| 2FA Passkeys Directory | `entries/*.json` + git history (same content as the API) | GitHub 2factorauth/passkeys @ 6dbfa2e (2026-11-22) | CC BY 4.0 | **51/111** |
| Tranco | The paper's own `Ranking` column (already in `analyze.xlsx`); the Tranco 1M copy in the FidentiKit repo and RUB's cached lists (IDs 5XYKN, 5X8WN) | as cached | see Tranco | 111/111 via the paper |
| FidentiKit census | **Not obtained.** The census data is served from netsys.surrey.ac.uk, which this environment's network blocks. The GitHub repo holds only 12 sample scans. | – | data licence not stated | 0 |

Domains were matched as registrable domains (tldextract with its bundled suffix list). `out/joined_sites.csv` has the per-site match flags.

## 2. Findings

### N1. Login mode decides whether passkey login leaks which accounts exist (strong, new)

- Sites split evenly between **username-first** passkey login (the site asks for a username, then calls `get()` with `allowCredentials` listing that user's credentials) and **usernameless** login (discoverable credentials, no username). The split is 40 vs 40, plus 7 sites that use passkeys only as a second factor. Agreement is 0.42.
- **All 39 sites that leak account existence through passkey login use the username-first mode.** No usernameless site leaks (39/40 vs 0/47). The leak is mechanical: for an unknown username the site returns an empty or missing `allowCredentials` or a different error, and an attacker can see that difference.
- **11 sites** protect their password login against enumeration but leak through passkey login: BMW, Docusign, Fastmail, Finom, Larksuite, LGTM, Marketcircle, Money Forward, PayPal, Stripe, Visma. On these sites, adding passkeys made privacy worse. This matches the State of Passkeys paper's own finding (25 such sites in their full set).
- **Not covered by the 28 factors.** Cramér's V with F17 Sign-In-UI is about 0. The only link is weak: autofill (F18) is a little more common on usernameless sites.

Recommendation R1: Prefer usernameless (discoverable) or conditional-mediation login. Where username-first is kept, give unknown usernames the same response as known ones, as the WebAuthn spec's privacy section advises: deterministic dummy `allowCredentials` and an identical error and timing. Audits should record login mode as a factor.

### N2. User verification is not handled consistently (medium, new)

- Registration: 45 sites require UV, 31 prefer it, 3 discourage it, 8 don't set it. Login: 41 / 29 / 5 / 10. Agreement is about 0.40, one of the lowest values for any dimension in either study.
- 18 sites ask for different UV levels at registration and at login.
- **35 of the 67 sites that offer passwordless (discoverable) login do not require UV at login.** A passkey without UV only proves possession of a device, so on these sites the passkey can act as a single possession factor.
- 6 of the 34 tested sites that require UV **accept responses where the UV flag is off**, so the requirement is not enforced: Arbeitsagentur, DEXT, Docusign, Ebay, Fastmail, Migros.
- UV policy is the one new dimension tied to the paper's clusters: 12 of 13 Selective sites require UV (platform plus UV required) against 4 of 73 Standard sites (χ² p = 0.002, not significant after Holm correction over all 65 tests).

Recommendation R2: Set `userVerification: "required"` whenever a passkey replaces the password. Use the same policy at registration and login. Check the UV bit on the server. "Preferred" is right only for second-factor use.

### N3. Server-side checks are often missing, and UX coding can't see it (medium, new, different field)

High-impact checks on the 64 overlap sites the State of Passkeys team actively tested (full table: `out/F_critical_verification_gaps.csv`):

| Gap (the server accepts …) | Sites |
|---|---|
| a response with the user-present flag off | 18 / 64 (28%) |
| a reused challenge, or one bound to another session | 15 / 64 (23%) |
| a mismatched `clientData.type` | 7 / 64 |
| a credential ID that is already registered (overwrite) | 7 / 63 |
| UV off when UV was required | 6 / 35 |
| a wrong origin | 5 / 64 |
| a wrong RP ID hash | 4 / 64 |
| a bad signature | 2 / 64 (Pixiv, Stall-Frei) |

36 of 64 sites (56%) have at least one of these gaps. Gaps don't depend on the paper's cluster (p = 0.13), category or popularity. The count of gaps does vary by category (Holm p = 0.013), but the category cells are small.

The top-origin and cross-origin checks fail on more than 90% of sites. That is near-universal, matters only for embedded iframes, and does not separate sites, so I left those checks out of the gap count.

Caveat: this is the other team's security result, not a UX difference. It belongs in the paper only as "implementations also differ in ways that a UX walkthrough cannot see". It should not be presented as our own finding.

Recommendation R3: Use a maintained, conformance-tested WebAuthn server library, and do not hand-roll verification. Add negative tests for UP, challenge single use and session binding, origin, RP ID hash and credential-ID uniqueness to CI, for example with the open-source PASSKEYS-ATTACKER tool.

### Smaller parameter differences (low severity, worth one line each)

- **Attestation**: 30 / 87 sites request `direct` or `indirect` attestation. Consumer passkeys don't need it, and it adds friction and privacy cost. Recommendation: use `"none"` unless enterprise device policy needs attestation.
- **excludeCredentials**: 31 / 87 sites leave it missing or empty, so a user can register the same authenticator twice and end up with duplicate entries in the passkey manager. This relates to F12 and F15.
- **Algorithms**: 5 sites offer no RS256 (−257): Amazon, Glauca Digital, Nintendo, Nvidia, Yahoo. Some Windows Hello and older authenticators need it.
- **Signals API**: used by 5 / 87 sites. 3 of those 5 pass F25 Authenticator-Cleanup, against 18 of 80 other sites (Fisher p = 0.09; small n). This is the standard mechanism that would close the paper's F25 gap (77% non-match). It strengthens the paper's existing F25 recommendation rather than adding a new aspect.

## 3. What this means for the existing paper

**H1/H2 mechanism (DECISIONS D1, "unverified").** The data partly verifies it.

| | F09 non-match (Selective) | F09 match |
|---|---|---|
| `authenticatorAttachment: "platform"` | **13** | 12 |
| not platform | **0** | 62 |

Every Selective site restricts registration to platform authenticators, so the "one WebAuthn setting" explanation holds for the sites the paper coded as blocking. The 12 Standard sites that also send `"platform"` (Dinero, Docusign, Esl Gaming, Fastmail, Google, hCaptcha, Hyatt, Moneybird, Passage, Turnkey, Visma, Yahoo) mean the setting is **necessary but not sufficient** here. Likely reasons, none verified:
- (a) a separate security-key enrollment path that the RUB capture did not record (Google, Yahoo and Fastmail are known to have one);
- (b) configuration changes between the two measurement periods (paper Jan–May 2025; RUB 2025 onward);
- (c) different client and platform setups.

Suggested wording: "In the 87 sites also measured by Jannett et al., every site we coded as blocking roaming authenticators requests `authenticatorAttachment: platform`".

**Inter-study reliability** (`out/B_interstudy_agreement.csv`). Use this to answer the "no inter-rater data" limitation:

| Factor | Second-coding concept | n | Raw agreement | κ |
|---|---|---|---|---|
| F18 Autofill-Feature | conditional mediation offered | 87 | 0.94 | **0.89** |
| F12 Multicreation | multiple passkeys per account | 87 | 0.98 | 0.66 (both near-constant) |
| F09 HSK-Setup | not platform-restricted | 87 | 0.86 | 0.61 (the 12 cases above) |
| F13 Setup-Authentication | re-authentication before adding | 87 | 0.76 | **0.47** |

F13's moderate κ fits the paper's own point that F13 and F26 depend on session age.

## 4. What did not work (honest negatives)

- **Adoption timing.** First-listed dates exist for only 35 of the 87 sites. The 2FA repo history starts in November 2023, so it cannot date the early adopters. Neither source shows any link between adoption date and cluster. The "guidance-era" test can't be done with this data.
- **2FA Directory MFA-only flag.** The hypothesis that MFA-only sites fall into Selective is not supported: 0 of 6 MFA-only sites are in Selective. Matches are sparse (51/111), and the flags are crowdsourced.
- **Popularity.** The paper already has a rank column, and no new dimension depends on rank after correction. The best raw result, UV vs unranked, has p = 0.04 (Holm 1.0). Popularity weighting would not change any conclusion.
- **FidentiKit.** Not tested, because the census data could not be reached from this environment (see §1). It could give population-level `authenticatorAttachment` and UV rates for about 9K sites, as external validity for N2. Optional follow-up: download `netsys.surrey.ac.uk/softwares/fidentikit/data` on your own machine.
- **Representativeness of the overlap.** The 87 overlap sites lean toward UV "required" (52% vs 28%) compared with the other 120 sites RUB evaluated. Rates for N2 should be quoted for this sample only.

## 5. Threats to validity

- This is secondary data from another team, measured at a different time and on a different client setup. Disagreements can reflect real changes, not coding error.
- N3 depends on their attack harness. Sites that were not tested (23 of 87) are left out, not counted as safe.
- 65 association tests were run. Only one survives Holm correction, so treat every association except N1's mechanism as descriptive.
- N1 holds by construction once login mode is known, so the evidence is the mechanism itself plus the 39/0 split. It is not a statistical inference.

## 6. If merged into the paper

1. Add a short Data subsection for the State of Passkeys artifacts: licence, commit hash, match rate 87/111.
2. Replace "unverified" in D1 with the one-direction verification above, and add the κ table to Limitations / Reliability.
3. Add N1–N3 as a new section "Variation the UX factors miss", with R1–R3 added to the recommendations list. Suggest "login mode" and "UV policy" as two new audit factors for future factor sets.

## Reproduce

```
# raw data (not copied here: the RUB repo is 6.4 GB)
git clone --depth 1 https://github.com/RUB-NDS/state-of-passkeys-artifacts
git clone https://github.com/2factorauth/passkeys
pip install pandas openpyxl tldextract scipy scikit-learn statsmodels
python src/01_join.py <analyze.xlsx> <rub>/notebooks <2fa-repo> <work>
python src/02_features.py <work> <data/derived/V0.csv>
python src/03_analysis.py <work> out
python src/04_extra.py <work> out
```
Outputs: `out/B_*` reliability, `out/C_*` new dimensions and check rates, `out/D_associations.csv` (with Holm), `out/F_*` verification gaps, enumeration and UV per site.
