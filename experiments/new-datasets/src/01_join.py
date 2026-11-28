"""Join the paper's 111 sites to State of Passkeys (RUB sheet + merged directory), 2FA Passkeys
Directory (git repo), and Tranco. Reads raw data paths from argv; writes out/joined_*.csv."""
import sys, json, re, os, subprocess, pandas as pd, tldextract
PAPER, RUB, TFA, OUT = sys.argv[1:5]
ext = tldextract.TLDExtract(suffix_list_urls=())
def reg(u):
    u = str(u).strip().lower()
    if not u.startswith('http'): u = 'https://' + u
    e = ext(u); return f"{e.domain}.{e.suffix}" if e.suffix else e.domain

p = pd.read_excel(PAPER)
p.columns = [c.strip() for c in p.columns]
p['reg'] = p['URL'].map(reg)
# paper cluster label by membership (see FINDINGS)
p['paper_cluster'] = p['Cluster'].map({1:'Standard',2:'Selective',3:'Experimental'})

# --- RUB sheet (two header rows) ---
s = pd.read_csv(f'{RUB}/sheet.csv', header=[0,1])
top = pd.Series([c[0] for c in s.columns]).where(lambda x: ~x.str.startswith('Unnamed')).ffill()
# registration-side checks occupy columns 32-56, authentication-side 57-82 (same sub-headers)
s.columns = [(f"{t.split('.')[0]}|{c[1]}" + ('|reg' if 32 <= i <= 56 else '|auth' if 57 <= i <= 82 else ''))
             for i, (t, c) in enumerate(zip(top, s.columns))]
assert s.columns.is_unique, s.columns[s.columns.duplicated()]
s = s.rename(columns={'Target|Name':'name','Target|Domain':'domain','Target|Rank':'rub_rank'})
s['reg'] = s['domain'].map(reg)
s.to_pickle(f'{OUT}/rub_sheet.pkl')
# --- RUB merged directory (872 sites, with per-directory created_at) ---
m = json.load(open(f'{RUB}/2025-04-22-12-36-53-merged.json'))
rows = []
for r in m:
    dates = []
    for dname, entries in r.get('directories', {}).items():
        for e in entries if isinstance(entries, list) else [entries]:
            for k in ('created_at', 'created_date', 'added', 'date_added'):
                v = e.get(k) if isinstance(e, dict) else None
                if v:
                    try:
                        dt = pd.to_datetime(int(v), unit='s', utc=True) if str(v).isdigit() else pd.to_datetime(v, utc=True)
                        dates.append(dt)
                    except Exception: pass
    rows.append(dict(reg=reg(r['domain']), radar_signin=r.get('signin'), radar_mfa=r.get('mfa'),
                     radar_ndirs=len(r.get('directories', {})),
                     radar_first_listed=min(dates) if dates else pd.NaT))
md = pd.DataFrame(rows).sort_values('radar_first_listed').drop_duplicates('reg')
md.to_csv(f'{OUT}/radar_merged.csv', index=False)
# --- 2FA passkeys directory: entries + first commit date per entry file ---
rows = []
for root, _, files in os.walk(f'{TFA}/entries'):
    for fn in files:
        if not fn.endswith('.json'): continue
        path = os.path.join(root, fn)
        name, v = next(iter(json.load(open(path)).items()))
        rel = os.path.relpath(path, TFA)
        first = subprocess.run(['git','-C',TFA,'log','--follow','--diff-filter=A','--format=%ad','--date=short','--',rel],
                               capture_output=True, text=True).stdout.split()
        doms = [fn[:-5]] + v.get('additional-domains', [])
        for d in doms:
            rows.append(dict(reg=reg(d), tfa_name=name, tfa_passwordless=v.get('passwordless'), tfa_mfa=v.get('mfa'),
                             tfa_recovery=v.get('recovery'), tfa_regions=','.join(v.get('regions', [])) if isinstance(v.get('regions'), list) else v.get('regions'),
                             tfa_categories=v.get('categories') if isinstance(v.get('categories'), str) else ','.join(v.get('categories', []) or []),
                             tfa_added=first[-1] if first else None))
tf = pd.DataFrame(rows).drop_duplicates('reg')
tf.to_csv(f'{OUT}/tfa_entries.csv', index=False)

j = p[['Websites','URL','reg','paper_cluster','Ranking','Category']].copy()
sub = s[['reg','name','domain','rub_rank','Accounts|Availability']].drop_duplicates('reg')
j = j.merge(sub, on='reg', how='left').merge(md, on='reg', how='left').merge(tf, on='reg', how='left')
j['in_rub_sheet'] = j['domain'].notna()
j['rub_evaluated'] = j['Accounts|Availability'].astype(str).str.upper().eq('TRUE')
j['in_radar'] = j['radar_ndirs'].notna(); j['in_tfa'] = j['tfa_name'].notna()
j.to_csv(f'{OUT}/joined_sites.csv', index=False)
print(j[['in_rub_sheet','rub_evaluated','in_radar','in_tfa']].sum())
print(j.groupby('paper_cluster')[['in_rub_sheet','rub_evaluated','in_radar','in_tfa']].sum())
print('RUB sheet rows', len(s), 'availability counts:\n', s['Accounts|Availability'].value_counts().head(10))
