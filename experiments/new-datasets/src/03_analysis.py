"""Main analysis on the 87 sites evaluated by both studies. Prints everything; writes tables to out/."""
import sys, itertools, numpy as np, pandas as pd
from scipy.stats import fisher_exact, chi2_contingency, mannwhitneyu, spearmanr
from sklearn.metrics import cohen_kappa_score
OUT = sys.argv[1]; T = sys.argv[2]
f = pd.read_pickle(f'{OUT}/features_87.pkl'); s = pd.read_pickle(f'{OUT}/rub_sheet.pkl')
FAC = [f'F{i:02d}' for i in range(1, 29)]
NAMES = dict(F09='HSK-Setup', F12='Multicreation', F13='Setup-Authentication', F17='Sign-In-UI', F18='Autofill-Feature',
             F24='Delete-Option', F25='Authenticator-Cleanup')
def agree(x):
    x = pd.Series(x).dropna(); n = len(x)
    if n < 2: return np.nan
    c = x.value_counts(); return (c * (c - 1)).sum() / (n * (n - 1))
def ent(x):
    p = pd.Series(x).dropna().value_counts(normalize=True); k = max(len(p), 2)
    return float(-(p * np.log(p)).sum() / np.log(3))  # log3 to match paper's 3-code scale
def cramer(a, b):
    t = pd.crosstab(a, b)
    if t.shape[0] < 2 or t.shape[1] < 2: return 0.0
    chi2 = chi2_contingency(t, correction=False)[0]; n = t.values.sum()
    return float(np.sqrt(chi2 / (n * (min(t.shape) - 1))))
P = lambda *a: print(*a)

# ---------- A. Mechanism of the roaming-authenticator split ----------
P('\n=== A. authenticatorAttachment vs F09 (paper HSK-Setup) ===')
f['platform_only'] = f['attach'].eq('platform')
P(pd.crosstab(f['platform_only'], f['F09'], margins=True))
t = pd.crosstab(f['platform_only'], f['F09'] == 1); P('Fisher p =', fisher_exact(t)[1])
f['plat_uvreq'] = f['platform_only'] & f['uv_create'].eq('required')
P(pd.crosstab(f['plat_uvreq'], f['paper_cluster']))

# ---------- B. Independent second coding of overlapping factors ----------
P('\n=== B. Inter-study agreement on overlapping concepts ===')
conf = f['Accounts|Confirm'].astype(str).str.strip()
f['rub_reauth'] = ~conf.isin(['-', '--', 'nan'])
f['rub_cond'] = f['Modes|Conditional Mediation'].astype(str).str.upper().eq('TRUE')
f['rub_multi'] = f['API Calls|Multiple pks'].astype(str).str.upper().eq('TRUE')
rows = []
for fac, rub, lab in [('F13', 'rub_reauth', 'Re-authentication before adding a passkey'),
                      ('F18', 'rub_cond', 'Autofill / conditional mediation'),
                      ('F12', 'rub_multi', 'More than one passkey per account'),
                      ('F09', 'platform_only', 'Roaming authenticators blocked (inverted)')]:
    if rub not in f or f[rub].isna().all(): continue
    a = f[fac].replace(0, np.nan); m = a.notna()
    pa = (a[m] >= 2).astype(int); rb = f.loc[m, rub].astype(int)
    if fac == 'F09': rb = 1 - rb
    k = cohen_kappa_score(pa, rb) if pa.nunique() > 1 or rb.nunique() > 1 else np.nan
    rows.append(dict(factor=fac, concept=lab, n=int(m.sum()), raw_agreement=round((pa == rb).mean(), 3), kappa=round(k, 3),
                     paper_yes=int(pa.sum()), rub_yes=int(rb.sum()),
                     both_yes=int(((pa == 1) & (rb == 1)).sum()), paper_only=int(((pa == 1) & (rb == 0)).sum()),
                     rub_only=int(((pa == 0) & (rb == 1)).sum())))
B = pd.DataFrame(rows); P(B.to_string()); B.to_csv(f'{T}/B_interstudy_agreement.csv', index=False)
f[['Websites', 'F13', 'rub_reauth', 'Accounts|Confirm', 'F18', 'rub_cond', 'F12', 'rub_multi']].to_csv(f'{T}/B_site_level.csv', index=False)

# ---------- C. Candidate new dimensions ----------
P('\n=== C. Candidate new dimensions (not in the 28 factors) ===')
def yes(col, val='TRUE'): return f[col].astype(str).str.upper().eq(val)
cand = pd.DataFrame(index=f.index)
cand['uv_create'] = f['uv_create']
cand['uv_get'] = f['uv_get']
cand['residentKey'] = f['residentKey'].str.replace(r'\(legacy\)', '', regex=True)
cand['attestation'] = f['attestation'].replace({'(absent)': 'none', 'indirect': 'direct/indirect', 'direct': 'direct/indirect'})
cand['excludeCreds_listed'] = f['excludeCreds'].eq('listed')
cand['login_discoverable'] = yes('Modes|Discoverable')
cand['login_nondiscoverable'] = f['Modes|Non-Discoverable'].astype(str).str.upper().map({'TRUE': 'yes', '2FA': '2FA-only', 'FALSE': 'no'})
cand['signals_api'] = yes('Modes|Signals')
cand['n_algs_le2'] = f['n_algs'] <= 2
cand['rs256_offered'] = f['algs'].str.contains(r'(?:^|,)-257(?:,|$)')
cand['enum_passkey_login'] = yes('Account Enumeration|... via passkey login')
cand['enum_password_login'] = yes('Account Enumeration|... via classic login')
VULN = [c for c in f.columns if c.endswith('|reg') or c.endswith('|auth')]
vul = f[VULN].astype(str).isin(['Success', 'Partial', 'Derived'])
tested = f[VULN].astype(str).isin(['Success', 'Partial', 'Derived', 'Failure'])
cand['any_server_check_missing'] = (vul.sum(axis=1) > 0)
cand['n_server_checks_missing'] = vul.sum(axis=1)
vrate = pd.DataFrame({'check': VULN, 'tested': tested.sum().values, 'vulnerable': vul.sum().values})
vrate['rate'] = (vrate.vulnerable / vrate.tested).round(3)
P(vrate.sort_values('rate', ascending=False).to_string()); vrate.to_csv(f'{T}/C_server_check_rates.csv', index=False)

# agreement + redundancy with existing 28 factors
rows = []
for c in cand.columns:
    x = cand[c]
    if c == 'n_server_checks_missing': continue
    vs = {fac: cramer(x[f[fac] != 0], f.loc[f[fac] != 0, fac]) for fac in FAC}
    best = max(vs, key=vs.get)
    vc = x.value_counts(dropna=True)
    rows.append(dict(dimension=c, n=int(x.notna().sum()), distribution='; '.join(f'{k}={v}' for k, v in vc.items()),
                     agreement=round(agree(x), 3), entropy=round(ent(x), 3), most_related_factor=best,
                     cramers_v=round(vs[best], 3)))
C = pd.DataFrame(rows).sort_values('agreement'); P(C.to_string()); C.to_csv(f'{T}/C_new_dimensions.csv', index=False)
P('\nserver checks missing per site: ', cand['n_server_checks_missing'].describe().round(2).to_dict())
P(pd.crosstab(cand['n_server_checks_missing'], f['paper_cluster']))

# ---------- D. Do the new dimensions track cluster, popularity, category, adoption time? ----------
P('\n=== D. Associations ===')
j = pd.read_csv(f'{OUT}/joined_sites.csv'); j['radar_first_listed'] = pd.to_datetime(j['radar_first_listed'], utc=True, errors='coerce')
f2 = f.merge(j[['Websites', 'radar_first_listed', 'tfa_passwordless', 'tfa_mfa']], on='Websites', how='left')
f2['log_rank'] = np.log10(f2['Ranking'].clip(upper=1e6))
f2['unranked'] = f2['Ranking'] >= 3_000_000
f2['first_year'] = f2['radar_first_listed'].dt.year
rows = []
for c in cand.columns:
    x = cand[c]
    for cov in ['paper_cluster', 'Category', 'unranked', 'first_year']:
        y = f2[cov]; m = x.notna() & y.notna()
        tab = pd.crosstab(x[m], y[m])
        if tab.shape[0] < 2 or tab.shape[1] < 2: continue
        p = chi2_contingency(tab)[1]
        rows.append(dict(dimension=c, covariate=cov, n=int(m.sum()), cramers_v=round(cramer(x[m], y[m]), 3), p_chi2=round(p, 4)))
    if x.dtype == bool or x.nunique() == 2:
        xb = x.astype(str) == str(sorted(x.dropna().unique())[-1])
        a, b = f2.loc[xb, 'log_rank'], f2.loc[~xb, 'log_rank']
        if len(a) > 2 and len(b) > 2:
            rows.append(dict(dimension=c, covariate='log_rank (MWU)', n=len(a) + len(b), cramers_v=np.nan,
                             p_chi2=round(mannwhitneyu(a, b).pvalue, 4)))
D = pd.DataFrame(rows)
from statsmodels.stats.multitest import multipletests
D['p_holm'] = multipletests(D['p_chi2'], method='holm')[1].round(4)
P(D.sort_values('p_chi2').head(20).to_string()); D.to_csv(f'{T}/D_associations.csv', index=False)
P(pd.crosstab(f2['first_year'], f2['paper_cluster']))
P('2FA dir passwordless vs cluster'); P(pd.crosstab(f2['tfa_passwordless'].fillna('-') + '/' + f2['tfa_mfa'].fillna('-'), f2['paper_cluster']))

# ---------- E. Is the 87-site overlap representative of RUB's 208 evaluated sites? ----------
P('\n=== E. Overlap vs rest of the RUB evaluated set ===')
ev = s[s['Accounts|Availability'].astype(str).str.upper().eq('TRUE')].drop_duplicates('reg').copy()
ev['in_paper'] = ev['reg'].isin(f['reg'])
import json
def att(x):
    try: return (json.loads(x).get('authenticatorSelection') or {}).get('authenticatorAttachment', '(absent)')
    except Exception: return None
def uvc(x):
    try: return (json.loads(x).get('authenticatorSelection') or {}).get('userVerification', '(absent)')
    except Exception: return None
ev['attach'] = ev['API Calls|nav.cred.create'].map(att); ev['uv'] = ev['API Calls|nav.cred.create'].map(uvc)
ev['nvul'] = ev[VULN].astype(str).isin(['Success', 'Partial', 'Derived']).sum(axis=1)
ev['enum_pk'] = ev['Account Enumeration|... via passkey login'].astype(str).str.upper().eq('TRUE')
ev['signals'] = ev['Modes|Signals'].astype(str).str.upper().eq('TRUE')
for c in ['attach', 'uv']: P(pd.crosstab(ev[c], ev['in_paper'], normalize='columns').round(2))
P(ev.groupby('in_paper')[['nvul', 'enum_pk', 'signals']].mean().round(3), ev['in_paper'].value_counts().to_dict())
cand.assign(Websites=f['Websites'], paper_cluster=f['paper_cluster']).to_csv(f'{T}/C_site_level_new_dimensions.csv', index=False)
