"""Assemble the frozen Review 19 data with Python 3.11+ and no dependencies."""
import csv
import json
import math
import statistics as st
import sys
from collections import Counter
from pathlib import Path

root, out = map(Path, sys.argv[1:3])
out.mkdir(exist_ok=True, parents=True)
partial = '--progress' in sys.argv
panels = {
    'pilot': {125:['f','ff','e'],140:['e','ff','fff'],150:['b','h','fff','ffff','ee']},
    'reverse': {125:['ff'],140:['fff'],150:['ffff','ee']},
    'check': {125:['ff','e'],140:['fff','e'],150:['b','ffff','ee']},
    'growth': {175:['j','ffff','ee']},
    'later': {185:['j','hh','hhh']},
    'laterCheck': {185:['j','hh','hhh']},
    'middle': {145:['e','fff']},
    'crowd': {200:['hhh','hhhh']},
    'heroes': {175:['j','hh'],200:['k','hh','hhh','hhhh','jj']},
    'upper': {175:['hh'],200:['k','hh','jj']},
}
pairs = [8,16,36,26,17,75,22,34]
others = [9,29,51,12,20,86,102,53,2,13,21,23]
names = dict(f='Basic Foe', e='Basic Elite', b='Basic Boss', h='Heroic Foe',
             j='Heroic Elite', k='Heroic Boss', ff='2 Basic Foes', fff='3 Basic Foes',
             ffff='4 Basic Foes', ee='2 Basic Elites', hh='2 Heroic Foes', jj='2 Heroic Elites', hhh='3 Heroic Foes', hhhh='4 Heroic Foes')
def read(path):
    return json.loads((root / path).read_text())

def export(name, rows):
    with (out / (name+'.csv')).open('w', newline='') as f:
        w=csv.DictWriter(f, fieldnames=rows[0])
        w.writeheader()
        w.writerows(rows)

schedule = read('schedule.json')
checkpoints = {(p['seed'],p['arm'],p['target']):p for p in read('checkpoints.json')}
assert len(checkpoints)==443
for group in schedule.values():
    assert len(group)==64
    for slot in range(4):
        assert len(set(x['plans'][slot] for x in group))==64
    assert all(len(set(x['plans']))==4 for x in group)
records=[]
for stage, specs in panels.items():
    extra = stage in ('check','heroes','laterCheck')
    block = 20 if extra else 0
    target = root/('extension' if stage in ('crowd','heroes','later','laterCheck') else 'data')/f'{stage}-{block}'
    files = sorted(target.glob('*.json'))
    if partial and len(files)!=(60 if extra else 128):
        print(stage,'pending',len(files))
        continue
    assert len(files)==(60 if extra else 128),stage
    for file in files:
        index,arm=file.stem.split('-')
        index=int(index)
        assert 0<=index<(60 if extra else 64)
        assert arm=='take' or (not extra and arm=='universal')
        seed=others[index%12] if extra else pairs[index%8]
        rows=json.loads(file.read_text())
        expected = {(b,f) for b,v in specs.items() for f in v if (seed,arm,b) in checkpoints}
        assert len(rows)==len(expected)
        assert {(x['target'],x['form']) for x in rows}==expected
        panel=schedule[str(block)][index]
        assert len({x['die'] for x in rows})==1
        for x in rows:
            assert (x['index'],x['seed'],x['arm'],x['stage'],x['block'])==(index,seed,arm,stage,block)
            f=x['form']
            plans=panel['plans'][:len(f)]
            if stage=='reverse':
                plans=plans[::-1]
            assert x['draw']==panel['draw'] and x['plans']=='|'.join(plans)
            cp=checkpoints[seed,arm,x['target']]
            assert all(x[k]==v for k,v in cp.items() if k in x)
            assert x['power']>=x['target']
            assert x['result'] in ('won','dead','survived'), x
            assert x['won']==int(x['result']=='won')
            assert x['position']==x['order'].index('p')+1
            assert bool(x['turn']) or not x['action']
            assert x['round']>=3
        if stage=='pilot':
            b,h=[next(x for x in rows if x['form']==f) for f in ('b','h')]
            assert all(b[k]==h[k] for k in b if k!='form')
        records+=rows

def calc(g):
    n=len(g)
    rounds=[x['round']-2 for x in g]
    wins=[x for x in g if x['won']]
    return dict(n=n,wins=len(wins),first=sum(x['position']==1 for x in g),
                noAction=sum(not x['action'] for x in g),noTurn=sum(not x['turn'] for x in g),
                noAttack=sum(not x['attacks'] for x in g),
                before=sum(x['early'] for x in g),attacks=sum(x['incoming'] for x in g),
                mean=round(st.mean(rounds),2),median=st.median(rounds),
                p90=sorted(rounds)[math.ceil(n*.9)-1],longest=max(rounds),
                hurt=round(100*st.mean(x['damage']/x['hp'] for x in wins),1) if wins else None,
                responses=sum(x['guard'] for x in g),
                winsBehind=sum(x['position']>1 for x in wins),
                lossesWithoutAction=sum(not x['action'] and not x['won'] for x in g),
                noActionButAttacked=sum(not x['action'] and x['attacks']>0 for x in g))
def key(x):
    return (x['arm'],x['index'])

def select(stage,b,f,arm='both'):
    return sorted((x for x in records if x['stage']==stage and x['target']==b and x['form']==f
                   and (arm=='both' or x['arm']==arm)),key=key)

def delta(a,b):
    assert len(a)==len(b)
    assert [(key(x),x['seed'],x['draw'],x['die']) for x in a]==[(key(x),x['seed'],x['draw'],x['die']) for x in b]
    return dict(gain=sum(y['won']>x['won'] for x,y in zip(a,b)),
                loss=sum(y['won']<x['won'] for x,y in zip(a,b)),
                gainAction=sum(bool(y['action'])>bool(x['action']) for x,y in zip(a,b)),
                lossAction=sum(bool(y['action'])<bool(x['action']) for x,y in zip(a,b)))

totals=[]
for stage,specs in panels.items():
    for b,forms in specs.items():
        for f in forms:
            for arm in (['take'] if stage in ('check','heroes','laterCheck') else ['both','take','universal']):
                g=select(stage,b,f,arm)
                if not g: continue
                info=calc(g)
                totals.append(dict(stage=stage,target=b,form=f,arm=arm,**info))
                if arm in ('both', 'take') and (stage in ('check','heroes','laterCheck') or arm=='both'):
                    print(stage,b,f,' '.join(str(info[k]) for k in ('n','wins','first','noAction','noTurn','noAttack','mean','p90','longest','hurt')),
                          [sum(x['won'] for x in g if x['arm']==a) for a in ('take','universal')])
if partial: sys.exit()
assert len(records)==4607
assert len({(x['stage'],x['arm'],x['index'],x['target'],x['form']) for x in records})==len(records)
assert sum(x['form']=='h' for x in records)==128
for stage in ['pilot','growth','upper','reverse']:
    for x in (x for x in records if x['stage']==stage and x['arm']=='take'):
        assert x['seed']==pairs[x['index']%8]
compares=[]
def compare(phase,stage,b,f,other,c,h):
    for arm in (['take'] if stage in ('check','heroes','laterCheck') else ['both','take','universal']):
        a,z=select(stage,b,f,arm),select(other,c,h,arm)
        d=delta(a,z)
        compares.append(dict(test=phase,arm=arm,fromStage=stage,fromTarget=b,fromForm=f,
                             toStage=other,toTarget=c,toForm=h,n=len(a),**d))
        if stage in ('check','heroes','laterCheck') or arm=='both':
            print(phase,b,f,c,h,*d.values())
for t,f,h in [(125,'e','ff'),(140,'e','fff'),(150,'b','ffff'),(150,'b','ee')]:
    for stage in ('pilot','check'):
        compare(stage,stage,t,f,stage,t,h)
    compare('reordered','pilot',t,h,'reverse',t,h)
for b,f,h in [(125,'f','ff'),(140,'ff','fff'),(150,'fff','ffff'),(150,'ffff','ee')]:
    compare('formation','pilot',b,f,'pilot',b,h)
for stage,b,f,other,c in [('pilot',125,'ff','pilot',140),('pilot',140,'fff','pilot',150),
                         ('pilot',150,'ffff','growth',175),('pilot',150,'ee','growth',175),
                         ('upper',175,'hh','upper',200)]:
    compare('growth',stage,b,f,other,c,f)
compare('alternate','middle',145,'e','middle',145,'fff')
compare('alternate','pilot',140,'fff','middle',145,'fff')
compare('earlier','later',185,'j','later',185,'hhh')
compare('earlier','laterCheck',185,'j','laterCheck',185,'hhh')
compare('progression','later',185,'hhh','crowd',200,'hhh')
compare('midpoint','later',185,'j','later',185,'hh')
compare('midpoint','laterCheck',185,'j','laterCheck',185,'hh')
compare('midpoint','upper',175,'hh','later',185,'hh')
compare('heroicCheck','heroes',175,'j','heroes',175,'hh')
for h in ('hh','hhh','hhhh','jj'):
    compare('heroicCheck','heroes',200,'k','heroes',200,h)
compare('heroic','growth',175,'j','upper',175,'hh')
for h in ('hh','jj'):compare('heroic','upper',200,'k','upper',200,h)
for h in ('hhh','hhhh'):
    compare('heroic','upper',200,'k','crowd',200,h)
for f in ('ffff','ee'):
    compare('later','growth',175,'j','growth',175,f)
for b,f,h in [(125,'e','ff'),(140,'e','fff'),(150,'b','ffff'),(150,'b','ee')]:
    g,z=select('pilot',b,f),select('pilot',b,h)
    print(b,h,'wins by paired start',[(seed,sum(x['won'] for x in g if x['seed']==seed),sum(x['won'] for x in z if x['seed']==seed)) for seed in pairs])
    print('reversed',Counter((x['won'],y['won']) for x,y in zip(z,select('reverse',b,h))))
print('earliest',min(x['round'] for x in records),'longest',max(x['round'] for x in records), 'steps',max(x['steps'] for x in records))
print('resolutions',Counter(x['result'] for x in records))
print('action',Counter((bool(x['turn']),bool(x['action']),x['won']) for x in records))
export('encounters',records)
export('summary',totals)
export('contrasts',compares)
export('crossings',list(checkpoints.values()))
# Designer's proposal only. Eligibility changes neither the engine nor the encounter draw.
thresholds=[]
for i,rank in enumerate(['Basic','Heroic','Legendary','Mythic']):
    base=100+50*i
    if not i:
        thresholds.append(dict(bp=base,solo='Basic Foe',group='—'))
    thresholds.append(dict(bp=base+25,solo=rank+' Elite',group='2 '+rank+' Foes'))
    thresholds.append(dict(bp=base+37.5,solo='—',group='3 '+rank+' Foes'))
    solo=rank+' Boss'
    if i<3:
        solo+=' / '+['Heroic','Legendary','Mythic'][i]+' Foe'
    thresholds.append(dict(bp=base+50,solo=solo,group='4 '+rank+' Foes or 2 '+rank+' Elites'))
assert [r['bp'] for r in thresholds]==[100,125,137.5,150,175,187.5,200,225,237.5,250,275,287.5,300]
export('thresholds',thresholds)
payload={'thresholds':thresholds,'forms':names,'rows':[[r[k] for k in ('stage','target','form','arm','seed','plan','index','won','position','turn','action','round','attacks','early','incoming','damage','hp','power','plans','draw')] for r in records if r['form']!='h']}
template=Path(__file__).with_name('report.html')
if template.exists():
    html=template.read_text()
    assert html.count('/*EVIDENCE*/null')==1
    packed=json.dumps(payload,separators=(',',':')).replace('<','\\u003c')
    (out/'MUTTS-Build-Review-19.html').write_text(html.replace('/*EVIDENCE*/null',packed))
