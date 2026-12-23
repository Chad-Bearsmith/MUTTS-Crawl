"""Build a standalone design review from five sets of matched trials."""
import csv
import json
import math
import statistics as stats
from collections import Counter
from pathlib import Path

root = Path('.artifacts/review59')
name = 'MUTTS-Review-59'
def read(file):
    return list(map(json.loads,(root/(file+'.jsonl')).read_text().splitlines()))

def table(suffix, rows):
    with (root/(name+'-'+suffix+'.csv')).open('w', encoding='utf-8-sig',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)

def summary(rows):
    rounds=sorted(r['round'] for r in rows)
    return dict(n=len(rows),mean=round(stats.mean(rounds),3),median=stats.median(rounds),
                p90=rounds[math.ceil(len(rows)*.9)-1],longest=max(rounds),
                over10=sum(t>10 for t in rounds),over20=sum(t>20 for t in rounds),
                r1won=sum(r['round']==1 and r['outcome']=='won' for r in rows),
                r1lost=sum(r['round']==1 and r['outcome']=='defeat' for r in rows),
                before=sum(not r['turn'] and r['outcome']=='won' for r in rows),
                lostBefore=sum(not r['first'] and r['outcome']=='defeat' for r in rows),
                won=sum(r['outcome']=='won' for r in rows),guards=sum(r['guards'] for r in rows),
                automaticGuards=sum(r['forced'] for r in rows))

sheets=json.loads((root/'builds-4.json').read_text())
assert len(sheets)==3072
coverage=[]
for tier in dict.fromkeys(s['tier'] for s in sheets):
    group=[s for s in sheets if s['tier']==tier]
    assert len(group)==256 and set(Counter(s['plan'] for s in group).values())=={4}
    coverage.append(dict(tier=tier,bp=group[0]['bp'],n=len(group),
                         changed=sum(s['changed'] for s in group),
                         **{side+'_'+k:sum(s[side][k] for s in group)
                            for side in ['before','after'] for k in group[0]['after']}))
table('Generation',coverage)
fight_rows=[]
paired={}
fields='outcome round turn first guards success forced steps picks'.split()
for sample,n in [('main',1040),('earned',128),('additional',64)]:
    for side in ['live','full']:
        rows=read(side+'-'+sample)
        d={r['id']:r for r in rows}
        assert len(d)==len(rows)==n
        for i,r in d.items():
            paired.setdefault(i,{})[side]=r

# Preserve the intermediate comparisons independently from the final pairs.
stages = ['live', 'innate', 'paired', 'manual', 'full']
checkpoints = []
for arm in stages:
    for sample, count in [('earned',128), ('additional',64)]:
        group = read(arm+'-'+sample)
        assert len({r['id'] for r in group}) == len(group) == count
        for r in sorted(group, key=lambda x: x['id']):
            a = paired[r['id']]['live']
            assert r['outcome'] in ('won','defeat')
            assert all(r[k]==a[k] for k in ['seed','player','tier','bp','place','zone'])
            if not r['changed']:
                assert all(r[k]==a[k] for k in fields)
            checkpoints.append(dict(arm=arm, **{k:r[k] for k in ['id','player','bp','seed','lead']+fields}))
table('Checkpoints', checkpoints)
lineup=read('lineup')
assert len(lineup)==192
for band in (200,250,300):
    assert len({x['live']['lead'] for x in lineup if x['live']['bp']==band})==64
    assert len({x['live']['player'] for x in lineup if x['live']['bp']==band})==64
for row in lineup:
    if any(v['outcome']=='cap' for v in row.values()):
        alt,=read('lineup-'+str(row['live']['id']))
        for arm in row:
            assert alt[arm]['seed']==row[arm]['seed']
            if row[arm]['outcome']=='cap':
                assert alt[arm]['steps']>row[arm]['steps']
                row[arm]=alt[arm]
    paired[5000+row['live']['id']]=row
assert len(paired)==1424
for i,row in sorted(paired.items()):
    a,b=row['live'],row['full']
    assert all(r['outcome'] in ('won','defeat') for r in row.values()), i
    assert all(a.get(k)==b.get(k) for k in ['seed','bp','player','tier','place','zone','group','lead','rival'])
    if not b['changed']:
        assert all(a[k]==b[k] for k in fields)
    sample='lineup' if i>=5000 else 'additional' if i>=4128 else 'earned' if i>=4000 else 'guardian' if i>=2496 else 'world'
    fight_rows.append(dict(sample=sample,job=a['id'],bp=a['bp'],power=a['power'],player=a['player'],
       seed=a['seed'],tier=a['tier'],group=a.get('group',''),lead=a['lead'] if not a.get('rival') else 'Specialist',
       place=a.get('place',''),zone=a.get('zone',''),changed=b['changed'],
       **{s+'_'+k:row[s][k] for s in ('live','full') for k in fields}))
table('Fights',fight_rows)
table('Lineup',[dict(job=row['live']['id'],bp=row['live']['bp'],player=row['live']['player'],
                     seed=row['live']['seed'],lead=row['live']['lead'],arm=k,
                     **{f:r[f] for f in fields+'attacks unguarded skipped denied resisted after prevented auto double'.split()})
                for row in sorted(lineup,key=lambda v:v['live']['id']) for k,r in row.items()])
summaries=[]
def compare(sample,bp,group,arms=('live','full')):
    summaries.extend(dict(sample=sample,bp=bp,arm=arm,**summary([r[arm] for r in group])) for arm in arms)

for key,select in [
    ('Guardian',lambda i:i>=2496 and i<4000),
    ('World',lambda i:i<2496),
    ('Earned',lambda i:4000<=i<4128),
    ('Additional',lambda i:4128<=i<5000),
    ('Lineup',lambda i:i>=5000),
]:
    g=[r for i,r in paired.items() if select(i)]
    arms=list(g[0]) if key=='Lineup' else ('live','full')
    compare(key,'All',g,arms)
    for bp in sorted({r['live']['bp'] for r in g}):
        compare(key,bp,[r for r in g if r['live']['bp']==bp],arms)
    if key in ('Earned','Additional'):
        for p in sorted({x['live']['player'] for x in g}):
            compare('Earned '+p,'All',[x for x in g if x['live']['player']==p])
    if key in ('Guardian','World'):
        # Exactly the Review 58 dual-ready subset for these bands.
        dual=[r for r in g if r['live']['bp']>=200 and r['live']['player']!='Tide Reader']
        compare(key,'200+ dual',dual)
        if key=='Guardian':
            assert len(dual)==441 and summary([x['live'] for x in dual])['r1won']==291
        else:
            compare('Patrol','All',[r for r in g if r['live']['group']])
for arm in stages:
    c = [x for x in checkpoints if x['arm']==arm]
    assert len(c)==192
    summaries.append(dict(sample='Checkpoints',bp='All',arm=arm,**summary(c)))
table('Summary',summaries)
ai=[]
for arm in lineup[0]:
    ai.append(dict(arm=arm,**{k:sum(row[arm][k] for row in lineup) for k in
                'attacks unguarded skipped denied resisted after prevented guards success forced double auto changed'.split()}))
table('Decisions',ai)
for r in summaries:
    if r['bp'] in ('All','200+ dual'):
        print(*(r[k] for k in ['sample','bp','arm','n','mean','median','p90','longest','r1won','before','won','over20']))
print(ai[-1])
# Expose only the changed purchases in the offline design inspector.
def brief(p):
    return [p['name'],p.get('total',p.get('magnitude')),p['fn'],p['labels']]
compact=[dict(plan=s['plan'],tier=s['tier'],seed=s['seed'],shelter=s['shelter'],
              edits=[[brief(e['was']),brief(e['now'])] for e in s['edits']],
              before=s['before']['repeat'],after=s['after']['repeat'])
         for s in sheets if s['changed']]
payload=json.dumps(dict(coverage=coverage,results=summaries,ai=ai,examples=compact,longest=max(lineup,key=lambda x:x["full"]["round"])["full"]["round"]),separators=(',',':'))
html=Path(__file__).with_name('report.html').read_text().replace('/*DATA*/',payload.replace('<','\\u003c'))
(root/(name+'.html')).write_text(html)
