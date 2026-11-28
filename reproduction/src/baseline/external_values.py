"""Results of the exploratory linkage to the State of Passkeys measurements (Jannett et al., USENIX
Security 2026), transcribed from experiments/new-datasets/REPORT.md (dated 2026-11-27, produced by the
project thread "Test new datasets for passkey findings"). The raw outputs live with that experiment; these
are the only externally sourced numbers used by the candidate paper. Each block names its REPORT section.
"""

ARTIFACT = {"repo": "RUB-NDS/state-of-passkeys-artifacts", "commit": "7850bc9", "date": "2026-10-21",
            "licence": "Apache-2.0", "rows": 872, "fully_evaluated": 208}
# REPORT §1 joins
JOIN = {"listed": 108, "evaluated": 87, "standard": (73, 89), "selective": (13, 20), "experimental": (1, 2),
        "twofa_dir": 51}
# REPORT §2 N1 login mode
N1 = {"username_first": 40, "usernameless": 40, "second_factor": 7, "agreement": 0.42,
      "leak_username_first": 39, "leak_other": 0, "n_other": 47, "password_safe_passkey_leaks": 11,
      "jannett_full_set_same": 25}
# REPORT §2 N2 user verification
N2 = {"create": {"required": 45, "preferred": 31, "discouraged": 3, "unset": 8},
      "get": {"required": 41, "preferred": 29, "discouraged": 5, "unset": 10}, "agreement": 0.40,
      "differ_create_get": 18, "passwordless_no_uv": 35, "passwordless_n": 67, "uv_not_enforced": 6,
      "uv_tested": 34, "v_f17": 0.53, "selective_profile": (12, 13), "standard_profile": (4, 73),
      "p_profile": 0.002, "n_tests": 65, "overlap_required_pct": 52, "other_required_pct": 28}
# REPORT §2 N3 server-side checks (result of Jannett et al.'s attack harness)
N3 = {"tested": 64, "any_gap": 36, "agreement": 0.61, "up_off": 18, "challenge": 15, "clientdata_type": 7,
      "cred_overwrite": (7, 63), "uv_off": (6, 35), "origin": 5, "rpid_hash": 4, "bad_sig": 2, "p_cluster": 0.13,
      "v_max": 0.30}
# REPORT §2 smaller parameter differences
SMALL = {"attestation": 30, "exclude_missing": 31, "no_rs256": 5, "signals_api": 5, "n": 87}
# REPORT §3 mechanism behind D1
PLATFORM = {"selective_platform": (13, 13), "standard_platform": 12, "standard_not_platform": 62,
            "fisher_p": "5 × 10⁻⁹"}
# REPORT §3 inter-study reliability
KAPPA = [("F18 Autofill-Feature", "conditional mediation offered", 87, 0.94, 0.89),
         ("F12 Multicreation", "multiple passkeys per account", 87, 0.98, 0.66),
         ("F09 HSK-Setup", "registration not platform-restricted", 87, 0.86, 0.61),
         ("F13 Setup-Authentication", "re-authentication before adding", 87, 0.76, 0.47)]
# REPORT §4 negatives
NEG = {"first_listed_dates": 35, "mfa_only_selective": (0, 6), "uv_unranked_p": 0.04}
