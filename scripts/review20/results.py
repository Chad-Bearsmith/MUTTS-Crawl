"""Recompute the Review 20 tables. No third-party libraries or network."""
import csv, gzip, json, statistics as stats, sys
from pathlib import Path
from collections import Counter

root, out = map(Path, sys.argv[1:3])
out.mkdir(parents=True,exist_ok=True)
final = '--partial' not in sys.argv
seeds = [8,16,36,26,17,75,22,34]
def read(f):
    return json.loads((gzip.open(f).read() if str(f).endswith('.gz') else f.read_bytes()))
def save(name, rows):
    if not rows: return
    with (out / (name+'.csv')).open('w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=list(dict.fromkeys(k for r in rows for k in r)))
        w.writeheader()
        w.writerows(rows)
def dataset(folder):
    return [read(f) for f in sorted((root/folder).glob('*.json'),key=lambda f:int(f.stem))]
def key(rows, fields):
    return {tuple(r[x] for x in fields) for r in rows}
def rate(x,n):
    return round(100*x/n,1) if n else None
def mean(rows):
    return round(stats.mean(rows),2) if rows else None

history=[]
cross=[]
targets=[125,137.5,150,175,187.5,200,225,237.5,250,275,287.5,300]
for seed in seeds:
    f=root/'town'/f'{seed}-take.data.gz'
    if not final and not f.exists(): continue
    rows=read(f)['rows']
    last=rows[-1]
    assert last['commands']==len(read(root/'town'/f'{seed}-take.save.gz')['history'])
    assert last['attempt']==160 or last['power']>=300
    history.append(last)
    for target in targets:
        row=next((r for r in rows if r['power']>=target),None)
        if row: cross.append(dict(target=target,**row))
save('progression',history)
save('earned-crossings',cross)
a=Counter(x['target'] for x in cross)
if final:
    audit=read(root/'audit.json')
    assert audit['commands']==sum(x['commands'] for x in history)
    cols=['seed','target','power','attempt']
    assert key(cross,cols)==key(audit['earned'],cols)
    assert len(audit['earned'])==len(cross)
    assert a[200]==len(seeds)
print('Progress',a)
trials=[]
summary=[]
names=['Basic','Heroic','Legendary','Mythic']
def sample(label,rows):
    if not rows:return
    row=rows[0]
    n=len(rows)
    wins=sum(r['won'] for r in rows)
    lost=sum(not r['won'] and not r['action'] for r in rows)
    results=dict(sample=label,n=n,characters=len(key(rows,['seed'])),wins=wins,percent=rate(wins,n),
         early=lost,first=sum(r['position']==1 for r in rows),meanRounds=mean([r['round']-2 for r in rows]),
         injured=sum(r['damage']>0 for r in rows if r['won']))
    summary.append(results)
    print(label,wins,'/',n,'early',lost,'first',results['first'],'rounds',results['meanRounds'])
    for r in rows:
        assert r['result'] in ('won','survived','dead') and r['won']==(r['result']=='won')
        assert r['replay'] in (0,r['steps'])
        if final and r['arm']=='take':
            target=r.get('target',150 if r.get('stage')=='later' else 137.5)
            assert any(r['seed']==x['seed'] and r['power']==x['power'] and x['target']==target for x in cross)
        if final and r['arm']=='probe':
            assert any(r['seed']==x['seed'] and r['power']==x['power'] for x in audit['projection'])
        trials.append(dict(sample=label,**r))
def contrasts(rows, base, target, label):
    if not rows:return
    a,b=zip(*[(x[base]['won'],x[target]['won']) for x in rows])
    print(label,'gained',sum(y>x for x,y in zip(a,b)),'lost',sum(x>y for x,y in zip(a,b)))
for rank,arm in [(0,'take'),(1,'take'),(2,'take'),(3,'take'),(3,'probe')]:
    for stage in (['mid','top'] if rank<2 else ['late']):
        folder=f'{stage}-{rank}-{arm}'
        runs=dataset(folder)
        if final:
            expected=64 if rank<2 else 16 if arm=='probe' else 2*a[137.5+50*rank]
            assert len(runs)==expected,(folder,len(runs),expected)
        for rs in runs:
            assert len(key(rs,['draw','index','seed','die','power','target','arm']))==1
            assert len({r['plans'].split('|')[0] for r in rs})==1
            assert all(r['power']>=r['target'] for r in rs)
            assert [r['code'] for r in rs]=={'mid':['e','ff','fff','ef'],'top':['b','ef','ee','bf'],'late':['e','fff','ef']}[stage]
        if runs and final:
            assert len(key([r[0] for r in runs],['draw']))==len(runs)
            for column in zip(*runs):
                for slot in range(len(column[0]['code'])):
                    assert len({r['plans'].split('|')[slot] for r in column})==len(runs)
        for rs in zip(*runs):sample(('Probe ' if arm=='probe' else '')+f"{rs[0]['target']:g} {rs[0]['code']}",rs)
        if stage=='mid':contrasts(runs,2,3,'Three to mixed')
        if stage=='top':contrasts(runs,0,3,'Boss to Boss + Foe')
for rank in range(3):
    runs=dataset(f'adjacent-{rank}')
    if final:assert len(runs)==(32 if not rank else 2*a[175+50*rank])
    for rs in runs:
        assert len(key(rs,['draw','index','seed','die','power','target','arm']))==1
        assert rs[0]['plans']==rs[1]['plans']
    for rs in zip(*runs):sample(f"{rs[0]['target']:g} {rs[0]['code']}",rs)
combos=dataset('synergy')
follow=dataset('followup')
if final: assert len(combos)==len(follow)==64
for pair in combos:
    assert len(key(pair,['die','shooter','seed','index','draw','order']))==1
    assert pair[0]['match'] and not pair[1]['match'] and pair[1]['helped']==0
if final:
    assert Counter(r[0]['partner'] for r in combos)==Counter(r[1]['partner'] for r in combos)
    for p,q in zip(combos,follow):
        assert len(key(p+q,['seed','index','die','draw']))==1
for label,rs in zip(['Matched','Different'],zip(*combos)):
    sample(label,rs)
    print('marks, extra damage, extra hits, penalty',sum(r['marked'] for r in rs),sum(r['bonus'] for r in rs),
        sum(r['helped']>0 for r in rs),sum(r['hindered']>0 for r in rs))
contrasts(combos,1,0,'Different to matched')
for label,rs in zip(['Marksman','Other partner','Later'],zip(*follow)):sample(label,rs)
players=[]
for label in dict.fromkeys(r['sample'] for r in trials if r.get('target') and r['arm']=='take'):
    for seed in seeds:
        rs=[r for r in trials if r['sample']==label and r['seed']==seed]
        if not rs: continue
        assert len(key(rs,['power','build','target']))==1
        players.append(dict(sample=label,seed=seed,target=rs[0]['target'],build=rs[0]['build'],power=rs[0]['power'],
            n=len(rs),wins=sum(x['won'] for x in rs),early=sum(not x['won'] and not x['action'] for x in rs)))
save('per-character',players)
save('trials',trials)
save('formations',summary)
routes=dataset('routes')
if final: assert len(routes)==64
branches=[]
fights=[]
for i,rs in enumerate(routes):
    assert len(key(rs,['seed','count','site','guardSeeds','tiers','rank','kiln','cycle']))==1
    assert [r['branch'] for r in rs]==['skip','solo','three','mixed','hold','pair']
    assert rs[3]['fights'][0]['won']==rs[4]['fights'][0]['won']
    for r in rs:
        meta={k:v for k,v in r.items() if k!='fights'}
        seq=r['fights']
        guards=[x for x in seq if x['isGuard']]
        assert [str(x['draw']) for x in guards]==r['guardSeeds'].split('|')[:len(guards)]
        assert not r['cleared'] or (len(guards)==r['count'] and all(x['won'] for x in seq))
        assert 0<=r['scenes']<=3
        branches.append(dict(**meta,detourWon=seq[0]['won'] if r['branch']!='skip' else None,
             firstGuardDamage=guards[0]['before'] if guards else None,
             arrivedHurt=int(any(f['before'] for f in guards)),
             finalReached=int(len(guards)==r['count'])))
        fights.extend(dict(**meta,**{k:v for k,v in x.items() if k!='scenes'},used=x['scenes']) for x in seq)
save('routes',branches)
save('route-fights',fights)
rc=[]
for rank in [None,0,1]:
    for b in ['skip','solo','pair','three','mixed','hold']:
        rs=[r for r in branches if r['branch']==b and (rank is None or r['rank']==rank)]
        if not rs:continue
        counts=dict(rank='Both' if rank is None else names[rank],branch=b,n=len(rs),
            detourWon=sum(r['detourWon'] or 0 for r in rs) if b!='skip' else None,
            hurt=sum(r['arrivedHurt'] for r in rs),final=sum(r['finalReached'] for r in rs),
            won=sum(r['cleared'] for r in rs),scenes=sum(r['scenes'] for r in rs),
            exhausted=sum(r['scenes']==3 for r in rs))
        rc.append(counts)
        print(*counts.values())
save('route-summary',rc)
print('mixed camp changed',sum(x[3]['cleared']>x[4]['cleared'] for x in routes),sum(x[3]['cleared']<x[4]['cleared'] for x in routes))
print('solo to mixed',sum(x[3]['cleared']>x[1]['cleared'] for x in routes),sum(x[3]['cleared']<x[1]['cleared'] for x in routes))
print('exhausted',sum(x['scenes']==3 for x in branches))
placement=read(root/'placement.json')
pr=[]
for t in [100]+targets:
    for space in ['world','dungeon']:
        rs=[x for x in placement if x['power']==t and x['area']==space]
        assert len(rs)==256 and len(key(rs,['i']))==256
        for r in rs:
            assert r['rate10'] <= r['rate20'] <= r['rate30'] <= r['eligible']
            assert r['eligible'] <= r['optional'] - r['specialist']
            if space=='dungeon':
                assert r['crossVisit'] <= r['mixedVisit'] <= r['visit'] <= min(1,r['eligible'])
            else:
                assert r['cross20'] <= r['mixed20'] <= r['rate20']
        pr.append(dict(area=space,target=t,maps=len(rs),guardians=sum(r['guards'] for r in rs),
             optional=sum(r['optional'] for r in rs),eligible=sum(r['eligible'] for r in rs),
             specialists=sum(r['specialist'] for r in rs),eligibleMaps=sum(r['eligible']>0 for r in rs),
             **{f'maps{x}':sum(r[f'rate{x}']>0 for r in rs) for x in [10,20,30]},
             multi20=sum(r['rate20']>1 for r in rs),sites20=sum(r['rate20'] for r in rs),
             visit=sum(r['visit'] for r in rs) if space=='dungeon' else None,
             adjacent=sum(r['crossVisit' if space=='dungeon' else 'cross20'] for r in rs),
             mixed=sum(r['mixedVisit' if space=='dungeon' else 'mixed20'] for r in rs)))
save('placement',pr)
injury=[]
probes=[]
for rank in range(2):
    xs=dataset('injury-'+str(rank))
    if final:
        eligible={x['index'] for x in trials if x['rank']==rank and x.get('stage')=='mid' and x['code']!='ef' and x['won'] and x['damage']}
        assert eligible=={x['index'] for x in xs}
    for row in xs:
        y=row['outcomes']
        assert y[0]['before']==row['wound']>0
        assert all(x['used']<=x['max'] for x in y)
        assert all(x['result'].get('draw',row['second'])==row['second'] for x in y)
        assert len({x['result']['die'] for x in y if not x['loss']})==1
        for x in y:
            injury.append({**{k:v for k,v in row.items() if k!='outcomes'},**{k:v for k,v in x.items() if k!='result'},'won':x['result']['won']})
            if not x['cached'] and not x['loss']:probes.append(x['result'])
save('injury',injury)
ic=[]
for rank in [None,0,1]:
    for n in [0,1,3]:
        xs=[x for x in injury if x['max']==n and (rank is None or rank==x['rank'])]
        if not xs:continue
        counts=dict(rank='Both' if rank is None else names[rank],limit=n,n=len(xs),won=sum(x['won'] for x in xs),
          fresh=sum(x['fresh'] for x in xs),hurt=sum(x['before']>0 for x in xs),used=sum(x['used'] for x in xs),
          exhausted=sum(x['used']==3 for x in xs),loss=sum(x['loss'] for x in xs))
        ic.append(counts)
        print('Wounded',*counts.values())
save('injury-summary',ic)
counted=trials+probes+[r for r in fights if not r['cached']]
totals=dict(combats=len(counted),matchups=len(trials),branches=len(branches),sequences=len(routes),
     distinctFights=len(counted)-len(trials)-len(probes),injuryFights=len(probes),replays=sum(r['replay']>0 for r in counted),
     commands=sum(r['replay'] for r in counted),longest=max(r['steps'] for r in counted),
     layouts=len(placement)//2,guardians=sum(r['guards'] for r in placement))
print(totals)
data=dict(summary=summary,players=players,routes=rc,injury=ic,placement=pr,totals=totals,history=history,
          crossings=[dict(target=t,n=a[t]) for t in targets])
(out/'stats.json').write_text(json.dumps(data,indent=1))
template=Path(__file__).with_name('report.html')
if template.exists():
    (out/'MUTTS-Build-Review-20.html').write_text(template.read_text().replace('__DATA__',json.dumps(data)))
