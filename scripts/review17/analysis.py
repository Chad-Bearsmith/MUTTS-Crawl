"""Matched branches. Use --partial for progress only."""
import csv
import gzip
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path
root=Path(sys.argv[1])
partial='--partial' in sys.argv
oldbase=Path(sys.argv[2])
def load(path):
    with gzip.open(path,'rt') as f:
        return json.load(f)
def key(r):
    return (r['seed'],r['index'],r['k'])
ref={key(r):r for f in oldbase.glob('*-take-routes-16.json.gz') for r in load(f)}
allrows=[]
records=[]
details={}
def get(r,stair,limit):
    leg=r.get('lower',r['current']) if stair else r['current']
    return leg.get('elite' if r['group']>=limit and 'elite' in leg else 'current')
def win(f):
    return f['won'] if f else 0
tests=[('A',False,4),('S',True,4),('F',False,3),('SF',True,3),('L',False,2),('SL',True,2)]
for origin in ['old','new']:
    rows=[r for f in sorted((root/origin).glob('*.json')) for r in json.loads(f.read_text())]
    if not rows:continue
    earned={d['seed']:d for f in (root/'earned').glob('*-take.data.gz') for d in [load(f)['rows'][-1]]}
    if not partial:
        assert len(earned)==20
        assert len(rows)==(512 if origin=='old' else 32*sum(r['band']==200 for r in earned.values()))
    assert len(set(map(key,rows)))==len(rows)
    print(origin,len(rows),'groups',sorted(Counter(r['group']for r in rows).items()))
    for r in rows:
        if origin=='old':
            x=ref[key(r)]
            assert (x['draw'],x['a'],x['tier'],x['count'],x['clearA'],x['reached'])==(r['draw'],r['a'],r['tier'],r['count'],win(r['current'].get('current')),int('current' in r['current']))
        assert (r['count']==2)==('lower' in r)
        for branch in ['current','lower']:
            if branch not in r:continue
            t=r[branch]
            for f in t['stairs']:
                assert f['tier']!='Heroic Boss'
            if 'lower' in r:
                assert t['stairs'][0]['draw']==r['current']['stairs'][0]['draw']
            if 'current' not in t:continue
            assert len(t['stairs'])==r['count']-1
            assert t['current']['tier']==r['tier']
            if 'elite' in t:
                assert r['group']<4 and t['elite']['tier']=='Heroic Elite'
                assert t['current']['plan']==t['elite']['plan']==r['a']
                assert t['current']['draw']==t['elite']['draw']==r['draw']
                assert t['current']['injury']==t['elite']['injury']
        allrows.append({'cohort':origin,**r})
    summary=[]
    for label,step,limit in tests:
        selected=[get(r,step,limit) for r in rows]
        finals=list(filter(None,selected))
        won=sum(win(f) for f in finals)
        before=[get(r,False,4) for r in rows]
        a=sum(win(f)>win(b) for f,b in zip(selected,before))
        b=sum(win(f)<win(b) for f,b in zip(selected,before))
        delta=defaultdict(int)
        for r,f,old in zip(rows,selected,before):
            delta[r['seed']]+=win(f)-win(old)
        stat=dict(cohort=origin,policy=label,n=len(rows),boss=sum(r['group']<limit for r in rows),reached=len(finals),acted=sum(f['acted'] for f in finals),cleared=won,gained=a,lost=b,better=sum(v>0 for v in delta.values()),worse=sum(v<0 for v in delta.values()),per_count=[sum(win(f) for f,r in zip(selected,rows) if r['count']==i) for i in [1,2,3]])
        summary.append(stat)
        print(label,*list(stat.values())[3:])
        for f,r in zip(selected,rows):
            leg=r.get('lower',r['current']) if step else r['current']
            records.append(dict(cohort=origin,policy=label,**{k:r[k] for k in ['seed','index','visit','k','count','draw','a','group']},stairs='/'.join(t['tier'] for t in leg['stairs']),tier='Heroic Boss' if r['group']<limit else 'Heroic Elite',reached=int(bool(f)),acted=f['acted'] if f else '',first=f['first'] if f else '',cleared=win(f)))
    stairs=[r for r in rows if r['count']==2]
    print('stair',len(stairs),[(sum(bool(r[k].get('current'))for r in stairs),sum(r[k]['stairs'][0]['acted'] for r in stairs))for k in ('current','lower')])
    p=[r['current']for r in rows if 'elite'in r['current']]
    print('matched finals',len(p),[(sum(r[k]['won'] for r in p),sum(r[k]['acted']for r in p))for k in ('current','elite')])
    details[origin]=summary
if not partial:
    with (root/'routes.csv').open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=records[0])
        w.writeheader()
        w.writerows(records)
    (root/'comparison.json').write_text(json.dumps(dict(summary=details,routes=allrows,earned=list(earned.values())),separators=(',',':')))
