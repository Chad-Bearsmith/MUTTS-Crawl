"""Write the offline designer catalogue and check the paired samples."""
import csv
import gzip
import json
from collections import Counter, defaultdict
from pathlib import Path
import sys
from zipfile import ZipFile, ZIP_DEFLATED

root, baseline, dest = map(Path, sys.argv[1:4])
base = Path(__file__).resolve().parents[2]
dest.mkdir(exist_ok=True, parents=True)
name = 'MUTTS-Build-Review-16.5'
data = json.loads((root/'audit.json').read_text())
stats = data['stats']
items = data['output']
by_name = {r['name']: r for r in items}
assert len(by_name) == 128
data['journeys'] = json.loads((root/'play.json').read_text())
assert len(data['journeys']) == 8
data['scope'] = json.loads((root/'final/scope.json').read_text())
print(stats)
print('Progression', {k: sum(p[k] for p in data['journeys']) for k in ('commands','wins','clears')})
paths = []
def savecsv(label, rows):
    path=root/(label+'.csv')
    paths.append(path)
    with path.open('w', newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(dict.fromkeys(k for r in rows for k in r)))
        writer.writeheader()
        writer.writerows(rows)
def load(d, what):
    rows = [r for f in sorted(d.glob('*-take-'+what+'.json.gz')) for r in json.load(gzip.open(f))]
    return {(r['seed'],r['index'],r['k']):r for r in rows}
def evaluate(d):
    draws=load(d,'direct-48')
    routes=load(d,'routes-16')
    assert len(draws)==1536 and len(routes)==512
    boss=[r for r in draws.values() if r['results']]
    assert len(boss)==1032
    changed=[r for r in boss if r['a']!=r['b']]
    alt_count=62 if d!=baseline else 8
    for r in draws.values():
        assert (r['a']!=r['b'])==(r['tier']=='Heroic Boss' and r['a'] in ['Kiln','Molting'])
        if r in changed:
            alt=[o['plan'] for o in r['results'][1:]]
            assert r['b']==alt[0] and len(set(alt))==len(alt)==alt_count
            assert not set(alt).intersection({'Kiln','Molting'})
    for k,r in routes.items():
        assert all(draws[k][t]==r[t] for t in ['a','b','tier','draw','stairs','visit'])
        assert r['clearA']==r['clearB'] or (r['a']!=r['b'] and r['reached'])
    return draws,routes
old,oldroutes=evaluate(baseline)
new,routes=evaluate(root/'final')
for k,r in old.items():
    for t in ['draw','visit','index','count','tier','depth','stairs','moon','goal']:
        assert new[k][t]==r[t]
def results(rows,i):
    return [r['results'][min(i,len(r['results'])-1)] for r in rows if r['results']]
def account(rows,i):
    return dict(fights=len(rows),wins=sum(t['won'] for t in rows),acted=sum(t['legal'] for t in rows),
        lead=sum(t['first']=='player' for t in rows),leadWins=sum(t['won'] for t in rows if t['first']=='player'),
        opening=round(sum(t['damage'] for t in rows)/max(len(rows),1),1),
        dead=sum(t['dead'] for t in rows))
data['compare']=[]
rested=[]
trips=[]
for group,d,rt in [('10',old,oldroutes),('64',new,routes)]:
    for key,r in d.items():
        for i,outcome in enumerate(r['results']):
            rested.append(dict(pool=group,seed=key[0],index=key[1],k=key[2],draw=r['draw'],order=i,**outcome))
    for k,r in rt.items():
        trips.append(dict(pool=group,**{t:v for t,v in r.items() if t not in ['actualA','actualB']}))
    for i,arm in enumerate('AB'):
        all_r=list(rt.values())
        clear='clear'+arm
        t=account(results(d.values(),i),i)
        t.update(pool=group,arm=arm,rare=sum(r['a']!=r['b'] for r in d.values()) if not i else 0,
            reached=sum(r['reached'] for r in all_r),clears=sum(r[clear] for r in all_r))
        data['compare'].append(t)
        print(t)
savecsv('rested',rested)
savecsv('routes',trips)
for d,e,key1,key2 in [(oldroutes,routes,'clearA','clearA'),(routes,routes,'clearA','clearB')]:
    print('route pairs',Counter((r[key1],e[k][key2])for k,r in d.items()))
for d in (oldroutes,routes):
    for n in [1,2,3,'Heroic Boss','changed']:
        subset=[r for r in d.values() if n==r['count'] or n==r['tier'] or (n=='changed' and r['a']!=r['b'])]
        print(n,len(subset),*[sum(t[k] for t in subset) for k in ['reached','clearA','clearB']])
changed=[r for r in new.values() if r['a']!=r['b']]
all_alt=[a for r in changed for a in r['results'][1:]]
print('changed A,B,alternatives',*[account(x,0)for x in [results(changed,0),results(changed,1),all_alt]])
print('paired old vs expanded',Counter((r['results'][0]['won'],new[k]['results'][0]['won']) for k,r in old.items() if r['results']))
print('same boss repeated',*[sum(r['a']==d[s,i,k-1]['a'] for (s,i,k),r in d.items() if k>0) for d in [old,new]])
def matrix(d,n):
    rows=[r for i in range(64) for r in json.loads((root/d/('p%d.json'%i)).read_text())]
    assert len(rows)==64*n==len({(r['plan'],r['foe']) for r in rows})
    for t in ('plan','foe'):
        assert set(Counter((r[t],r['mist']) for r in rows).values())=={n//2}
    savecsv(d,[{k:' / '.join(v) if isinstance(v,list) else v for k,v in r.items()}for r in rows])
    print(d,len(rows),sum(r['won'] for r in rows),max(t['rounds'] for t in rows),sum(t['rounds']>20 for t in rows))
    return rows
first=matrix('post',64)
second=matrix('second',16)
data['pairs']=[[r['plan'],r['foe'],r['won'],r['rounds'],r['mist'],r['first'],r['pc'],r['foeUses']] for r in first]
stats.update(wins=sum(r['won'] for r in first),extra=sum(r['won'] for r in second))
plans=[]
for pc in [True,False]:
    what='plan' if pc else 'foe'
    uses='pc' if pc else 'foeUses'
    population=[r for r in items if r['pc']==pc]
    shapes=defaultdict(list)
    used=active=0
    for t in population:
        b=t['example']
        skills=b['skills']+[s for c in b['independent'] for s in c['skills']]
        key=tuple(sorted(tuple(sorted(x['id'] for x in p['bindings'] if not x['id'].startswith(('range.','damage.')))) for p in skills if p['fn']!='Flaw'))
        shapes[key].append(t['name'])
        sample=[r for r in first if r[what]==t['name']]
        assert len(sample)==64
        assert all((r['seed'],r['slot'])==(t['seed'],t['slot']) if pc else r['enemy']==t['seed'] for r in sample)
        t['wins']=sum(r['won'] for r in sample)
        t['second']=sum(r['won'] for r in second if r[what]==t['name'])
        t['calls']={p['name']:sum(p['name'] in r[uses] for r in sample) for p in skills if p['fn'] in ['Action','Reaction']}
        if t['added']:
            active+=len(t['calls'])
            used+=sum(n>0 for n in t['calls'].values())
            for s,n in t['calls'].items():
                if not n: print('unused',t['name'],s)
        if not pc:
            t['boss']=account([w for w in results(new.values(),0) if w['plan']==t['name']],0)
            t['swap']=account([a for a in all_alt if a['plan']==t['name']],0)
        plans.append({k:v for k,v in t.items() if k not in ['example','calls','boss','swap']})
    assert len(shapes)==64
    print(what,used,active,'active purchases used')
    order=sorted(population,key=lambda t:t['wins'])
    print('low, high',[(t['name'],t['wins'],t['second']) for t in order[:5]+order[-4:]])
    for added in [False,True]:
        rows=[t for t in population if t['added']==added]
        print(what,added,len(rows),sum(t['wins'] for t in rows),sum(t['second'] for t in rows))
savecsv('catalogue',plans)
if (base/'scripts/review165/catalogue.html').exists():
    web=(base/'scripts/review165/catalogue.html').read_text()
    record=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
    assert web.count('REVIEW_DATA')==1
    (dest/(name+'.html')).write_text(web.replace('REVIEW_DATA',record))
    doc=base/'docs/BUILD-REVIEW-16.5.md'
    if doc.exists():
        (dest/(name+'.md')).write_text(doc.read_text())
        with ZipFile(dest/(name+'.zip'),'w',compression=ZIP_DEFLATED) as z:
            for p in paths: z.write(p,'results/'+p.name)
            z.writestr('results/study.json',record)
            z.write(dest/(name+'.html'),name+'.html')
            for p in [doc,base/'docs/BUILD-REVIEW-16.md',*sorted((base/'scripts/review165').glob('*')),*sorted((base/'scripts').glob('review16*.*'))]:
                if p.is_file(): z.write(p,p.relative_to(base).as_posix())
            for p in sorted((root/'final').glob('*.gz')): z.write(p,'results/final/'+p.name)
            for p in sorted(baseline.glob('*-take-*-*.json.gz')):
                if p.name.endswith(('-direct-48.json.gz','-routes-16.json.gz')):z.write(p,'baseline/'+p.name)
            for sub in ['post','second']:
                for p in (root/sub).glob('p*.json'):z.write(p,'results/'+sub+'/'+p.name)
            for sub in ['audit.json','play.json','final/scope.json']:z.write(root/sub,'results/'+sub)
