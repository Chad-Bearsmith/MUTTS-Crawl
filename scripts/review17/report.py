"""Build the self-contained comparison from the audited route rows."""
import json
import sys
from pathlib import Path

root = Path(sys.argv[1])
evidence = json.loads((root / 'report.json').read_text())
cohorts = evidence['cohorts']
policies = ['A', 'S', 'F', 'SF', 'L', 'SL', 'P', 'PF', 'PL']
records = {}
for d in evidence['records']:
    key = (d['cohort'], d['seed'], d['index'], d['k'])
    if key not in records:
        records[key] = [d['index'], d['k'] + 1, d['count'], d['a'], d['group'], {}]
    t = records[key]
    assert [d['count'], d['a'], d['group']] == t[2:5]
    assert not d['cleared'] or d['acted']
    assert d['policy'] not in t[5]
    t[5][d['policy']] = 3 if d['cleared'] else 2 if d['acted'] else int(d['reached'])
assert all(set(t[5]) == set(policies) for t in records.values())
for group, parties in cohorts.items():
    for p in parties:
        cases = [r for (c,s,x,k),r in records.items() if c == group and s == p['seed']]
        assert len(cases) == (32 if p['band'] == 200 else 0)
        p['cases'] = [r[:5] + [''.join(str(r[5][k]) for k in policies)] for r in cases]
        if group == 'new' and p['seed'] in [8,16,26,36]:
            extra = json.loads((root / f"followup-{p['seed']}.json").read_text())
            assert len(extra)==32 and len(set(r['draw'] for r in extra))==32
            assert all(16 <= r['k'] < 32 for r in extra)
            p['later'] = sum(r.get('final',{}).get('won',0) for r in extra)
            print('Later',p['seed'],p['plan'],p['later'])
template = Path(__file__).with_name('report.html').read_text()
payload = json.dumps(cohorts, separators=(',', ':'),ensure_ascii=False).replace('<',r'\u003c')
Path(sys.argv[2]).write_text(template.replace('/* DATA */null',payload))
