"""Focused follow-ups: high-severity verification gaps, passkey-only account enumeration, UV consistency."""
import sys, numpy as np, pandas as pd
from scipy.stats import fisher_exact
OUT, T = sys.argv[1], sys.argv[2]
f = pd.read_pickle(f'{OUT}/features_87.pkl')
V = lambda c: f[c].astype(str).isin(['Success', 'Partial', 'Derived'])
Tt = lambda c: f[c].astype(str).isin(['Success', 'Partial', 'Derived', 'Failure'])
# high-impact checks: an attacker who succeeds can log in / bind a credential they should not
CRIT = {'challenge reuse/session binding': ['Challenge|Reuse|reg', 'Challenge|Reuse|auth', 'Challenge|Session Binding|reg', 'Challenge|Session Binding|auth'],
        'origin not checked': ['Origin|Cross Site|reg', 'Origin|Cross Site.1|auth'],
        'RP ID hash not checked': ['RP ID Hash|Cross Site|reg', 'RP ID Hash|Cross Site.1|auth', 'RP ID Hash|Downscoping|reg', 'RP ID Hash|Downscoping|auth'],
        'clientData.type not checked': ['Context|Swap|reg', 'Context|Swap|auth', 'Context|Nonsense|reg', 'Context|Nonsense.1|auth'],
        'user presence not checked': ['User Present|-|reg', 'User Present|-.1|auth'],
        'user verification not checked (when required)': ['User Verified|-|reg', 'User Verified|-.1|auth'],
        'signature not checked': ['Signature|-|auth'],
        'credential ID reuse (overwrite)': ['Credential ID Unused|ID+Pubkey Swap|reg', 'Credential ID Unused|ID Swap|reg']}
rows = []; anycrit = pd.Series(False, index=f.index); anytested = pd.Series(False, index=f.index)
for k, cols in CRIT.items():
    v = pd.concat([V(c) for c in cols], axis=1).any(axis=1); t = pd.concat([Tt(c) for c in cols], axis=1).any(axis=1)
    anycrit |= v; anytested |= t
    rows.append(dict(gap=k, sites_tested=int(t.sum()), sites_vulnerable=int(v.sum()), rate=round(v.sum() / t.sum(), 3),
                     sites=', '.join(f.loc[v, 'Websites'])))
G = pd.DataFrame(rows); print(G.to_string()); G.to_csv(f'{T}/F_critical_verification_gaps.csv', index=False)
print('sites with >=1 critical gap:', int(anycrit.sum()), 'of', int(anytested.sum()), 'tested')
print(pd.crosstab(anycrit[anytested], f.loc[anytested, 'paper_cluster']))
# account enumeration
pk = f['Account Enumeration|... via passkey login'].astype(str).str.upper().eq('TRUE')
pw = f['Account Enumeration|... via classic login'].astype(str).str.upper().eq('TRUE')
print('\nenumeration: passkey', int(pk.sum()), 'password', int(pw.sum()), 'passkey-only (password safe)', int((pk & ~pw).sum()), 'of', len(f))
print(pd.crosstab(pk, f['allowCreds'].fillna('NA')), pd.crosstab(pk, f['Modes|Non-Discoverable'].astype(str)))
print(f.loc[pk & ~pw, 'Websites'].tolist())
# UV consistency
uvmis = f['uv_create'].ne(f['uv_get']) & f['uv_get'].notna()
print('\nUV create != get:', int(uvmis.sum())); print(pd.crosstab(f['uv_create'], f['uv_get'].fillna('NA')))
# UV required but not enforced
uvreq = f['uv_create'].eq('required') | f['uv_get'].eq('required')
uvn = V('User Verified|-|reg') | V('User Verified|-.1|auth')
print('UV requested-required & tested:', int((uvreq & (Tt('User Verified|-|reg') | Tt('User Verified|-.1|auth'))).sum()), ' not enforced:', f.loc[uvreq & uvn, 'Websites'].tolist())
# passkey-only login without UV
pl = f['Modes|Discoverable'].astype(str).str.upper().eq('TRUE')
print('discoverable (passwordless) login with UV not required at get:', int((pl & ~f['uv_get'].eq('required')).sum()), 'of', int(pl.sum()))
# deprecated / weak params
print('attestation direct/indirect:', int(f['attestation'].isin(['direct', 'indirect']).sum()), 'excludeCreds missing/empty:', int((~f['excludeCreds'].eq('listed')).sum()))
print('no RS256 (-257):', f.loc[~f['algs'].str.contains(r'(?:^|,)-257(?:,|$)'), 'Websites'].tolist())
print('signals API:', f.loc[f['Modes|Signals'].astype(str).str.upper().eq('TRUE'), ['Websites', 'F25']].values.tolist())
print(pd.crosstab(f['Modes|Signals'].astype(str), f['F25']))
pd.DataFrame({'Websites': f.Websites, 'cluster': f.paper_cluster, 'critical_gap': anycrit, 'tested': anytested, 'enum_passkey': pk,
              'enum_password': pw, 'uv_create': f.uv_create, 'uv_get': f.uv_get, 'attach': f.attach}).to_csv(f'{T}/F_site_level.csv', index=False)
