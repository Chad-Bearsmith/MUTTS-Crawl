"""Verify paired draws, print the decision tables and export a self-contained review."""
from pathlib import Path
import csv, gzip, io, json, sys, zipfile
from statistics import mean
from collections import Counter

root, out = map(Path, sys.argv[1:])
base = Path(__file__).resolve().parent
title = 'MUTTS-Build-Review-16'
pool = ['Breakwater','Spindle','Tollkeeper','Leech','Harrier','Ambusher','Marksman','Gambit']
reserved = ['Kiln','Molting']
seeds = [8,9,29,16,51,75,12,34,26,36,20,86,102,53,2,13,21,22,17,23]
heroic = 'Heroic Boss'
metrics = ['damage','pressure','legal','acted','ever','won','dead','rounds']
fields = ['plan','first','threshold','buildSeed'] + metrics

def read(seed, suffix):
    with gzip.open(root/f'{seed}-take{suffix}.gz','rt') as f:
        return json.load(f)

def index(rows, n):
    by = {(r['index'],r['k']):r for r in rows}
    assert len(rows)==len(by)==n*2
    assert set(by)=={(i,k) for i in [2,3] for k in range(n)}
    return by

def flat(r,results):
    return {**r, **{prefix+k.upper()[0]+k[1:]: v for prefix,f in results.items() if f for k,v in f.items()}}

def fmt(items):
    values = [len(items), sum(f['first']=='enemy0' for f in items)]
    for key in metrics:
        total = sum(f[key] for f in items)
        values.append(round(total / len(items), 2) if key in ['damage', 'rounds'] else total)
    return values

def table(label, rows):
    assert rows
    x,y = zip(*rows)
    print(label,fmt(x),fmt(y), 'flips',*[sum(a['won']==i and b['won']!=i for a,b in rows) for i in [0,1]])

def diff(rows,k):
    return mean(b[k]-a[k] for a,b in rows)

def main():
    out.mkdir(exist_ok=True, parents=True)
    builds,draws,duels,routes,pairs=[],[],[],[],[]
    scope=json.loads((root/'scope.json').read_text())
    assert [r['band'] for r in scope]==list(range(100,301,25))
    for seed in seeds:
        build=read(seed,'.data')['rows'][-1]
        builds.append(build)
        if build['band']!=200:
            assert build['attempt']==72
            continue
        direct=index(read(seed,'-direct-48.json'),48)
        real=index(read(seed,'-routes-16.json'),16)
        for key, meta in direct.items():
            fs=meta.pop('results')
            assert meta['seed']==seed and meta['visit']==build['attempt']+meta['k']
            assert meta['tier'] in (heroic,'Heroic Elite')
            assert 1<=meta['count']<=meta['depth']<=3
            selected=meta['a']!=meta['b']
            assert selected==(meta['a'] in reserved and meta['tier']==heroic)
            assert len(fs)==(9 if selected else int(meta['tier']==heroic))
            draws.append(meta)
            if fs:
                a=fs[0]
                b=fs[1] if selected else a
                assert (a['plan'],b['plan'])==(meta['a'],meta['b'])
                if selected:
                    assert sorted(f['plan'] for f in fs[1:])==sorted(pool)
                assert len({f['threshold'] for f in fs})==1
                for i,f in enumerate(fs):
                    assert set(f)==set(fields)
                    assert f['acted']<=f['legal']<=f['ever']
                    if f['first']=='player':
                        assert not f['damage'] and not f['dead']
                    duels.append(dict(meta,order=i,**f))
                pairs.append((meta,a,b,fs[1:]))
            if key in real:
                v=real[key]
                assert all(v[k]==n for k,n in meta.items())
                x,y=v.pop('actualA',None),v.pop('actualB',None)
                assert bool(x)==bool(y)==bool(fs and v['reached'])
                assert not v['reached'] or v['stairsWon']==v['count']-1
                assert v['reached'] or not(v['clearA'] or v['clearB'])
                if not selected:
                    assert v['clearA']==v['clearB'] and x==y
                if x:
                    assert x['buildSeed']==a['buildSeed'] and y['buildSeed']==b['buildSeed']
                    assert x['won']==v['clearA'] and y['won']==v['clearB']
                    if v['count']==1:
                        assert a==x and b==y, (meta,x,a)
                routes.append(flat(v,dict(actualA=x,actualB=y)))
    assert len(set(r['draw'] for r in draws))==len(draws)
    changed=[r for r in pairs if r[0]['a']!=r[0]['b']]
    # Reject incomplete runs and stale headline numbers in the offline report.
    assert (len(draws),len(pairs),len(changed),len(routes)) == (1536,1032,198,512)
    assert sum(b['legal']-a['legal'] for _,a,b,_ in changed) == 47
    both = [(a,b) for _,a,b,_ in changed if a['first']==b['first']=='enemy0']
    assert (len(both),sum(a['legal'] for a,b in both),sum(b['legal'] for a,b in both)) == (110,8,26)
    assert (sum(r['clearA'] for r in routes),sum(r['clearB'] for r in routes)) == (187,201)
    print('earned',len(builds),sum(r['band']==200 for r in builds),sum(r['commands'] for r in builds),sum(r['attempt'] for r in builds),sum(r['clears'] for r in builds))
    print('draws', len(draws), Counter(r['count'] for r in draws),len(pairs), len(changed),len(duels),sum(r['retained'] for r in draws),sum(r['optional'] for r in draws))
    print('n bossFirst',*metrics)
    for label,rows in [('all',pairs),('changed',changed),
        *[(name,[r for r in changed if r[0]['a']==name]) for name in reserved],
        ('first half',[r for r in changed if r[0]['k']<24]),('second half',[r for r in changed if r[0]['k']>=24]),
        *[(index,[r for r in changed if r[0]['index']==index]) for index in [2,3]]]:
        table(label,[(a,b) for _,a,b,_ in rows])
    for lead in ['player','enemy0']:
        for second in ['player','enemy0']:
            xy=[(a,b) for _,a,b,_ in changed if a['first']==lead and b['first']==second]
            if xy: table(lead+' to '+second,xy)
    for name in pool:
        table(name,[(a,next(x for x in fs if x['plan']==name)) for _,a,b,fs in changed])
    for name in ['all',*reserved]:
        rows=[(a,f) for m,a,b,fs in changed if name=='all' or m['a']==name for f in fs]
        table('equal '+name,rows)
        table('equal boss twice '+name,[(a,b) for a,b in rows if a['first']==b['first']=='enemy0'])
    for label,sub in [('affected',changed),('all',pairs)]:
        participants = sorted({m['seed'] for m,a,b,fs in sub})
        for k in ['legal','won']:
            ds=[diff([(a,b) for m,a,b,fs in sub if m['seed']!=seed],k) for seed in participants]
            equiv=[diff([(a,f) for m,a,b,fs in sub if m['seed']!=seed for f in (fs or [a]*8)],k) for seed in participants]
            print('omit one',label,k,*(round(100*v,2) for v in (min(ds),max(ds),min(equiv),max(equiv))))
    for label,r in [('all',routes),('boss',[x for x in routes if x['tier']==heroic]),('changed',[x for x in routes if x['a']!=x['b']]),*[(n,[x for x in routes if x['count']==n]) for n in (1,2,3)]]:
        print('paths',label,len(r),sum(x['reached'] for x in r),sum(x.get('injury',0)>0 for x in r),Counter((x['clearA'],x['clearB']) for x in r), sum(x.get('actualALegal',0) for x in r),sum(x.get('actualBLegal',0) for x in r))
    print('audits',sum(('actualAWon' in r)*(1+int(r['a']!=r['b'])) for r in routes))
    print('by player',[(r['seed'],r['plan'],len(xx:= [(a,b) for m,a,b,fs in changed if m['seed']==r['seed']]),sum(a['won'] for a,b in xx),sum(b['won'] for a,b in xx)) for r in builds])
    data=dict(builds=builds,pool=pool,draws=len(draws),paths=routes,
              boss=[[m['seed'],m['index'],m['k'],[[f[k] for k in fields] for f in [a,*fs]]] for m,a,b,fs in pairs],fields=fields)
    template=base/'review16.html'
    html = template.read_text().replace('__DATA__',json.dumps(data,separators=(',',':')))
    (out/(title+'.html')).write_text(html)
    (out/(title+'.md')).write_text((base.parent/'docs/BUILD-REVIEW-16.md').read_text())
    with zipfile.ZipFile(out/(title+'.zip'),'w',zipfile.ZIP_DEFLATED) as z:
        for name,rows in [('journeys',builds),('assignments',draws),('rested',duels),('routes',routes),('scope',scope)]:
            s=io.StringIO()
            writer=csv.DictWriter(s, fieldnames=list(dict.fromkeys(k for r in rows for k in r)))
            writer.writeheader()
            writer.writerows(rows)
            z.writestr(name+'.csv',s.getvalue())
        for file in list(base.glob('review16*'))+[base.parent/'docs/BUILD-REVIEW-16.md']:
            if file.is_file():
                z.write(file,str(file.relative_to(base.parent)))
if __name__=='__main__':
    main()
