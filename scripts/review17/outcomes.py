"""Reconcile all three passes and export matched, per-route evidence."""
from collections import Counter, defaultdict
from pathlib import Path
import csv
import gzip
import json
import sys

root = Path(sys.argv[1])
baseline = Path(sys.argv[2])
data = json.loads((root/'comparison.json').read_text())
records = list(csv.DictReader((root/'routes.csv').open()))
fields = ['seed', 'index', 'visit', 'k', 'count', 'draw', 'a', 'group']
families = [('P', 4), ('PF', 3), ('PL', 2)]
out = []
cohorts = {}
checks = []
for cohort in ['old', 'new']:
    entries = [r for r in data['routes'] if r['cohort'] == cohort]
    assert len(set(r['a'] for r in entries)) == 64
    folder = baseline if cohort == 'old' else root/'earned'
    earned = []
    for file in folder.glob('*-take.data.gz'):
        with gzip.open(file) as f:
            rows = json.load(f)['rows']
        assert all(x['band'] < 200 for x in rows[:-1])
        earned.append(rows[-1])
    assert len(earned) == 20
    assert {e['seed'] for e in earned if e['band']==200} == {r['seed'] for r in entries}
    cohorts[cohort] = sorted(earned, key=lambda e:e['seed'])
    old = {(r['seed'],r['index'],r['k']):r for r in entries}
    tests = json.loads((root/f'pressure-{cohort}.json').read_text())
    for d in tests:
        r = old[d['seed'],d['index'],d['k']]
        assert r['draw']==d['draw'] and r['count']==1 and d['plan']==r['a']
        f = r['current']['current']
        assert all(d['tests'][0][k]==f[k] for k in ('acted','won'))
        checks.append({'cohort':cohort,**d})
    assert all(n==4 for n in Counter(d['seed'] for d in tests).values())
    trial = {}
    for file in sorted((root/'paced').glob(cohort+'-*.json')):
        seed = int(file.stem.split('-')[1])
        for i,m in enumerate(json.loads(file.read_text())):
            k = (seed,2+i//16,i%16)
            assert old[k]['draw']==m['draw']
            trial[k]=m['match']
    assert set(old)==set(trial)
    for policy, limit in families:
        for k,r in old.items():
            leg = trial[k]
            key = 'elite' if r['group']>=limit and 'elite' in leg else 'current'
            f = leg.get(key,{})
            assert leg['stairs'] == r.get('lower',r['current'])['stairs']
            if f:
                assert f['plan']==r['a'] and f['draw']==r['draw']
                assert f['tier']==('Heroic Boss' if r['group']<limit else 'Heroic Elite')
            records.append(dict(cohort=cohort,policy=policy,**{k:r[k] for k in fields},
                stairs='/'.join(t['tier'] for t in leg['stairs']),
                tier='Heroic Boss' if r['group']<limit else 'Heroic Elite',
                reached=int(bool(f)),acted=f.get('acted',''),first=f.get('first',''),
                cleared=f.get('won',0),changed=int(bool(f.get('blocks')))))
    print(cohort,'observation count',len(entries),'unique builds',len({e['plan'] for e in earned if e['band']==200}))
    for policy in ['A','S','F','SF','L','SL','P','PF','PL']:
        part = [r for r in records if r['cohort']==cohort and r['policy']==policy]
        score = lambda r:int(r['cleared'])
        assert len(part)==len(entries)
        delta=Counter()
        wins=Counter()
        a=b=0
        for d in part:
            seed=int(d['seed'])
            r = old[seed,int(d['index']),int(d['k'])]
            assert int(d['draw'])==r['draw']
            gain=score(d)-r['current'].get('current',{}).get('won',0)
            delta[seed]+=gain
            wins[seed]+=score(d)
            a+=gain>0
            b+=gain<0
        reached=sum(int(t['reached']) for t in part)
        acted=sum(int(t['acted'] or 0) for t in part)
        print(policy,reached,acted,sum(wins.values()),'+',a,'-',b,'parties',sum(v>0 for v in delta.values()),sum(v<0 for v in delta.values()),'zeros',[k for k,v in wins.items() if v==0])
        if policy=='PL':
            for key in ['count','index','tier','first']:
                groups=defaultdict(list)
                for t in part:
                    groups[t[key]].append(t)
                print(key,[(name,len(v),sum(map(score,v)))for name,v in groups.items()])
            print('low',[(k,v) for k,v in wins.items() if v<=5])
            print('split',[(sum(score(t) for t in part if (int(t['k'])<8)==early),sum(int(t['acted'] or 0) for t in part if (int(t['k'])<8)==early))for early in (True,False)])
for t in records:
    for key in ['seed','index','k','group','visit','draw','count','reached','acted','cleared']:
        t[key]=int(t[key]) if t[key]!='' else None
    t.setdefault('changed',0)
for policy in ['P','PF','PL']:
    mask=[r for r in records if r['policy']==policy]
    print(policy,len(set(d['a'] for d in mask if d['tier']=='Heroic Boss')),sum(t['changed']for t in mask))
with (root/'evidence.csv').open('w',newline='') as f:
    w=csv.DictWriter(f,fieldnames=records[0])
    w.writeheader()
    w.writerows(records)
(root/'report.json').write_text(json.dumps(dict(cohorts=cohorts,records=records,checks=checks),separators=(',',':')))
