"""Validate the matched schedule, then export designer-facing evidence. Python 3.11+."""
import csv
import json
import statistics as st
import sys
from collections import Counter
from pathlib import Path

root = Path(sys.argv[1])
out = Path(sys.argv[2])
out.mkdir(exist_ok=True, parents=True)
bands = [150, 175, 200]
targets = {150: 'Basic Boss', 175: 'Heroic Elite', 200: 'Heroic Boss'}
def read(name):
    return json.loads((root / name).read_text())

def export(name, rows):
    with (out / (name+'.csv')).open('w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=rows[0])
        w.writeheader()
        w.writerows(rows)

def rating(value):
    return max(100, min(275, int(value // 25)*25))

def results(rows):
    return dict(n=len(rows), wins=sum(x['won'] for x in rows),
                first=sum(x['pcFirst'] for x in rows),
                turns=sum(x['turn'] > 0 for x in rows),
                wonFirst=sum(x['pcFirst']*x['won'] for x in rows),
                attacked=sum(x['attacks'] > 0 for x in rows))

def rank(xs):
    order = sorted(xs)
    return [order.index(x) + (order.count(x)+1)/2 for x in xs]

def difference(a, b):
    assert len(a) == len(b)
    return (sum(y > x for x,y in zip(a,b)), sum(y < x for x,y in zip(a,b)))

history = read('history.json')
checkpoints, duels, data = [], [], []
draws = {}
observed = set()
for p in read('profiles.json'):
    arm,s,b = k = p['arm'],p['seed'],p['band']
    assert k not in observed
    observed.add(k)
    f = read(f'duels/{arm}-{s}-{b}.json')
    stats = f['stats']
    for prop in stats.keys() & p.keys():
        assert stats[prop] == p[prop]
    assert stats['cutoff'] == p['threshold']
    assert rating(p['top5']) == b and p['ready'] == stats['innate']
    assert stats['health'] + stats['stamina'] == p['universal']
    entry = next(h for h in history if (h['arm'],h['seed'],h['band'])==k)
    for prop in ('attempt', 'clears', 'shared', 'plan'):
        assert entry[prop] == (p | stats)[prop]
    d = stats | {i:v for i,v in p.items() if i not in ('threshold','ready')}
    d.update({i+'Band':rating(p[i]) for i in ('top3','fixed','all','afterAll')})
    r = {}
    seen = set()
    for row in f['rows']:
        a,i,c = row['condition'],row['index'],row['ceiling']
        assert c <= b and row['tier']==targets[c] and row['won'] in (0,1)
        assert (a, i, c) not in seen
        seen.add((a,i,c))
        assert draws.setdefault(i, (row['draw'],row['plan'])) == (row['draw'],row['plan'])
        duels.append(dict(arm=arm, seed=s, band=b, starter=d['plan'], **row))
    for c in bands:
        if c > b:
            continue
        for a in (['earned','relieved'] if c==200 and arm=='take' else ['earned']):
            n = 64 if c==200 and a=='earned' else 12
            trials = [x for x in f['rows'] if x['condition']==a and x['ceiling']==c]
            assert [x['index'] for x in trials]==list(range(n)), k
            key = str(c) if a=='earned' else 'reliefSample'
            r[key] = results(trials) | dict(bits=''.join(str(x['won']) for x in trials))
            d.update({key+'_'+i:v for i,v in results(trials).items()})
    assert len(seen)==sum(x['n'] for x in r.values())
    checkpoints.append(d)
    data.append(dict(d, fights=r))
assert len(set(d for d,_ in draws.values()))==len(set(v for _,v in draws.values()))==64
assert len(observed)==79 and len(duels)==3212 and len(history)==1495
assert Counter((x['arm'],x['band']) for x in data)=={
    ('take',150):20,('take',175):20,('take',200):15,('universal',150):8,('universal',175):8,('universal',200):8}
base = [x for x in data if x['arm']=='take']
late = [x for x in base if x['band']==200]
complete = {x['seed'] for x in late}
paired = {x['seed'] for x in data if x['arm']=='universal'}
assert len(paired)==8 and paired <= complete
assert all(x['plan']==next(y['plan'] for y in base if y['seed']==x['seed']) for x in data)
assert len({x['plan'] for x in late})==13
print(len(observed),len(duels),len(history),'records')
print('formula / lower / higher / median')
for key in ('top3','top5','fixed','all'):
    print(key, sum(rating(x[key])<x['band'] for x in base),sum(rating(x[key])>x['band'] for x in base),st.median(x[key] for x in base))
print('reward',sum(x['all']>x['afterAll'] for x in base),sum(x['allBand']>x['afterAllBand'] for x in base))
for b in bands:
    group=[x for x in base if x['band']==b]
    print(b,'shared in top 5, Defend in top 5, has Defend, Innate, visits median, 4+1 drops, top3 up, all median',sum(x['universalCounted'] for x in group),sum(x['guardCounted'] for x in group),sum(x['guard']!=None for x in group),sum(x['innate'] for x in group),st.median(x['attempt'] for x in group),sum(x['fixedBand']<b for x in group),sum(x['top3Band']>b for x in group),st.median(x['all'] for x in group))

def panel(b,c,arm='take',seeds=None):
    return [x for x in duels if x['arm']==arm and x['band']==b and x['ceiling']==c and x['condition']=='earned' and (seeds is None or x['seed'] in seeds)]

for b in bands:
    for c in bands:
        if c>b: continue
        print(b,c,'all',*results(panel(b,c)).values(),'same 15',*results(panel(b,c,seeds=complete)).values())
        a,z = [panel(b,c,arm,paired) for arm in ('take','universal')]
        assert [(x['seed'],x['draw']) for x in a]==[(x['seed'],x['draw']) for x in z]
        print('  same 8',*results(a).values(),'->',*results(z).values(),difference([r['won'] for r in a],[r['won'] for r in z]))
clean=[x for x in duels if x['condition']=='relieved']
before=[x for x in panel(200,200) if x['index']<12]
assert [(x['seed'],x['draw']) for x in clean]==[(x['seed'],x['draw']) for x in before]
print('relief',results(before),results(clean),difference([x['won'] for x in before],[x['won'] for x in clean]))
for x in sorted(late,key=lambda x:x['200_wins']):
    print(x['plan'],*[x[i] for i in ('seed','top5','fixed','stamina','shared','physical','init','defense','offense','flaws','200_first','200_turns','200_wins')])
for key in ('top5','top3','fixed','all','init','stamina','defense','offense','physical','flaws','200_first'):
    t=[x for x in late if x[key]!=None]
    print(key,*(round(st.correlation(rank([x[key] for x in t]),rank([sum(map(int,x['fights']['200']['bits'][a:z])) for x in t])),2) for a,z in ((0,64),(0,12),(12,64))))
for arm in ['take','universal']:
    g=[x for x in data if x['arm']==arm and x['band']==200 and x['seed'] in paired]
    keys=('seed','attempt','clears','shared','init','defense','offense','flaws','200_first','200_turns','200_wins')
    print(arm,*keys)
    for x in g: print(*[x[i] for i in keys])
    print('sum',*[sum(x[i] for x in g) for i in keys])
    print('median',*[st.median(x[i] for x in g) for i in keys])
    print('main12 vs other52',sum(sum(map(int,x['fights']['200']['bits'][:12])) for x in g),sum(sum(map(int,x['fights']['200']['bits'][12:])) for x in g))
    print('at or above 5th',sum(x['universalCounted'] for x in g))
# Every changed Defend decision is a real in-engine fork. A fight without
# a selected owner Defend has the same result in both policies by definition.
checks=[]
for x in late:
    seed=x['seed']
    block=read(f'checks/{seed}.json')
    original=panel(200,200,seeds={seed})
    assert len(block)==len(original)==64
    for a,b in zip(block,original):
        assert a['enemy']==b['plan']
        assert all(a[k]==b[k] for k in ('seed','draw','turn','round','won','pcFirst'))
        if b['index']<12:
            r=next(y for y in clean if y['seed']==seed and y['draw']==a['draw'])
            assert (a['reliefWin'],a['reliefFirst'],a['reliefTurn'])==(r['won'],r['pcFirst'],r['turn'])
    checks.extend(block)
    x['checks']={k:sum(z[k] for z in block) for k in ('free','paid','won','skipWin','acted','skipAct','reliefWin')}
    x['checks']['defended']=sum(z['paid']+z['free']>0 for z in block)
    x['checks']['early']=sum(z['early']>0 for z in block)
    for field in ('skipWin','reliefWin'):
        x['fights'][field]={'bits':''.join(str(z[field]) for z in block)}
assert len(checks)==960
used=sum(x['paid']+x['free']>0 for x in checks)
print('unique simulations',len(duels)+len(checks)-len(clean)+used)
print('defend forks',used,'owner Defend choices',sum(x['paid']+x['free'] for x in checks))
for c in (checks,[x for x in checks if x['pcFirst']],[x for x in checks if not x['pcFirst']]):
    print(len(c),'used,early,free,paid,won,acted,turn',
          sum(x['paid']+x['free']>0 for x in c),sum(x['early']>0 for x in c),
          sum(x['free'] for x in c),sum(x['paid'] for x in c),sum(x['won'] for x in c),
          sum(x['acted'] for x in c),sum(x['turn']>0 for x in c))
    for k in ('skip','relief'):
        print(k,'wins,turns,flips',sum(x[k+'Win'] for x in c),sum(x[k+'Turn']>0 for x in c),
              difference([x['won'] for x in c],[x[k+'Win'] for x in c]))
print('details',[(x['seed'],x['checks']['defended'],x['checks']['skipWin'],x['checks']['won'],x['checks']['reliefWin']) for x in late])
print('changes to initiative order',sum(x['pcFirst']!=x['reliefFirst'] for x in checks))
export('defense',checks)

for row in checkpoints:
    if row['band']==200 and row['arm']=='take':
        tested=next(x for x in late if x['seed']==row['seed'])
        row.update({'boss_'+k:v for k,v in tested['checks'].items()})
keys = list(dict.fromkeys(key for row in checkpoints for key in row))
export('checkpoints',[{key:row.get(key) for key in keys} for row in checkpoints])
export('encounters',duels)
export('progression',[dict(x, trained=' | '.join(x['trained'])) for x in history])
payload = {'data':data, 'plans':[draws[i][1] for i in range(64)]}
js = json.dumps(payload,separators=(',',':')).replace('<','\\u003c')
(out/'summary.json').write_text(js)
template = Path(__file__).with_name('report.html')
if template.is_file():
    html=template.read_text()
    assert html.count('/*EVIDENCE*/null')==1
    (out/'MUTTS-Build-Review-18.html').write_text(html.replace('/*EVIDENCE*/null',js))
