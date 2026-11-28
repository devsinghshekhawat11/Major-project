"""Extract per-site WebAuthn parameters and RUB security/feature codes for the 87 jointly evaluated sites."""
import sys, json, re, pandas as pd, numpy as np
OUT, V0 = sys.argv[1], sys.argv[2]
s = pd.read_pickle(f'{OUT}/rub_sheet.pkl'); j = pd.read_csv(f'{OUT}/joined_sites.csv')
s = s[s['Accounts|Availability'].astype(str).str.upper().eq('TRUE')].drop_duplicates('reg')
def js(x):
    try: return json.loads(x)
    except Exception: return None
rows = []
for _, r in s.iterrows():
    c = js(r['API Calls|nav.cred.create']) or {}; g = js(r['API Calls|nav.cred.get']) or {}
    a = c.get('authenticatorSelection', {}) or {}
    ac = g.get('allowCredentials')
    hints = c.get('hints')
    rk = a.get('residentKey') or ({True:'required(legacy)',False:'discouraged(legacy)'}.get(a.get('requireResidentKey')) )
    tr = sorted({t for e in (ac or []) for t in (e.get('transports') or [])})
    rows.append(dict(reg=r['reg'], create_parsed=bool(c), get_parsed=bool(g),
        attach=a.get('authenticatorAttachment','(absent)'), residentKey=rk or '(absent)',
        uv_create=a.get('userVerification','(absent)'), uv_get=g.get('userVerification','(absent)') if g else None,
        attestation=c.get('attestation','(absent)'), n_algs=len(c.get('pubKeyCredParams',[]) or []),
        algs=','.join(str(p.get('alg')) for p in c.get('pubKeyCredParams',[]) or []),
        excludeCreds=('absent' if 'excludeCredentials' not in c else ('empty' if not c['excludeCredentials'] else 'listed')) if c else None,
        hints=','.join(hints) if hints else '(absent)',
        timeout_create=c.get('timeout'), timeout_get=g.get('timeout') if g else None,
        allowCreds=('absent/empty' if not ac else 'listed') if g else None,
        allow_transports=','.join(tr) if tr else '(none)',
        extensions=','.join(sorted((c.get('extensions') or {}).keys())) or '(none)',
        rp_id_is_subdomain=(c.get('rp',{}) or {}).get('id','').count('.')>1 if c else None))
f = pd.DataFrame(rows)
keep = {k: k.split('|')[-1] for k in s.columns if k.split('|')[0] in ('Modes','Unnamed: 15','Accounts') } 
rub = s.set_index('reg')
codes = pd.DataFrame(index=rub.index)
for col in rub.columns:
    if '|' not in col: continue
    t, sub = col.split('|', 1)
    if t in ('Target','Registration','Authentication','Responsible Disclosure'): continue
    if t == 'API Calls' and sub not in ('Multiple pks', 'Single Use CID'): continue
    codes[col] = rub[col]
f = f.merge(codes, left_on='reg', right_index=True, how='left')
v0 = pd.read_csv(V0)
jj = j[['Websites','reg','paper_cluster','Ranking','Category']].merge(v0, on='Websites')
full = jj.merge(f, on='reg', how='inner')
full.to_csv(f'{OUT}/features_87.csv', index=False); full.to_pickle(f'{OUT}/features_87.pkl')
print(len(full), full.create_parsed.sum(), full.get_parsed.sum())
for c in ['attach','residentKey','uv_create','uv_get','attestation','n_algs','excludeCreds','hints','allowCreds','allow_transports','extensions']:
    print('\n==', c); print(pd.crosstab(full[c].fillna('NA'), full['paper_cluster']))
