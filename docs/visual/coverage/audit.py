"""Read approved material and Journey data. Never import assets into the game.
Python 3.12+, Pillow, Node 24 and the project's existing TypeScript dependency.
"""
import argparse
import csv
import hashlib
import io
import json
import re
import subprocess
import wave
from collections import Counter, defaultdict
from pathlib import Path

from PIL import Image

C = Path(__file__).resolve().parent
V = C.parent
A = V / 'approved'
ROOT = V.parents[1]
args = argparse.ArgumentParser()
args.add_argument('--reviews', type=Path, help='Directory containing the named review exports')
args.add_argument('--write', action='store_true', help='Refresh only the derived audit tables')
options = args.parse_args()
errors = []


def verify(ok, message):
    if not ok:
        errors.append(str(message))


def digest(path):
    with path.open('rb') as src:
        return hashlib.file_digest(src, 'sha256').hexdigest()


def relative(path):
    return path.resolve().relative_to(ROOT).as_posix()


def output(name, text):
    p = C / name
    if options.write:
        p.write_text(text)
    else:
        verify(p.is_file() and p.read_text() == text, f'Review changes to {name}')


def table(name, rows):
    content = io.StringIO()
    writer = csv.DictWriter(content, fieldnames=list(rows[0]), lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
    output(name, content.getvalue())


def manifest(p):
    hashes = {}
    for line in p.read_text().splitlines():
        sha, raw = line.split(maxsplit=1)
        item = Path(raw)
        if '..' in item.parts or item.is_absolute() or not re.fullmatch('[0-9a-f]{64}', sha):
            raise ValueError(line)
        verify(item.as_posix() not in hashes, f'Duplicate {line}')
        hashes[item.as_posix()] = sha
    return hashes


probe = json.loads(subprocess.check_output(['node', str(C / 'probe.mjs')], cwd=ROOT))
retired = {s[:64] for s in (V / 'retired-do-not-use/retired.sha256').read_text().splitlines()}
by_sha = defaultdict(list)
entries = []
known = set()
packages = sorted(p for p in A.iterdir() if p.is_dir())
for folder in packages:
    hashes = manifest(folder / 'SHA256SUMS')
    actual = {f.relative_to(folder).as_posix() for f in folder.rglob('*') if f.is_file()}
    verify(actual == set(hashes) | {'SHA256SUMS'}, f'File list mismatch in {folder.name}')
    for name, sha in hashes.items():
        path = folder / name
        verify(digest(path) == sha and sha not in retired, path)
        by_sha[sha].append(relative(path))
        known.add(path.resolve())
        dimensions = ''
        if path.suffix == '.png':
            with Image.open(path) as im:
                dimensions = '%dx%d' % im.size
                im.verify()
        elif path.suffix == '.wav':
            with wave.open(str(path)) as w:
                verify((w.getframerate(), w.getsampwidth(), w.getnchannels()) == (32000, 2, 2), path)
                verify(len(w.readframes(w.getnframes())) == w.getnframes() * 4, path)
                dimensions = f'{w.getnframes()} frames'
        entries.append(dict(path=relative(path), size=dimensions, bytes=path.stat().st_size, sha256=sha))
for path in (ROOT/'src', ROOT/'public', ROOT/'dist', V/'source-grid-128'):
    for item in sorted(path.rglob('*')):
        if item.is_file():
            verify(digest(item) not in retired, f'Retired digest in {item}')
            if path.name == 'source-grid-128':
                known.add(item.resolve())
verify(digest(V/'source-grid-128/characters.png') ==
       'fe3e1a3d28217a85a7c194dbc0eee826b7466a0b29fda292828d033b4707da66', 'Original sheet')
for name, wh, sha in [
        ('icon-192',192,'1a2828981f8761b3b28ff0cc67af132a2f052f128bddbcb714fa166878605216'),
        ('icon-512',512,'84e44aba30b2530b9ab276210e919f35e57fec05c45f12f82de517f3cc15ed2f'),
        ('favicon',16,digest(A/'favicon-01/01-Golden-M.png'))]:
    p = ROOT / 'public' / (name+'.png')
    verify(digest(p) == sha and Image.open(p).size == (wh, wh), p)
for p in sorted((ROOT/'public').glob('*')):
    verify(p.name in ('favicon.png','icon-192.png','icon-512.png','manifest.webmanifest'), p)

# The first eight use a review-approved runtime crop. All other crops are files.
actors = []
names = set()
crops = set()
casts = {f['name']: f for f in probe['forms']}
draws = defaultdict(list)


def picture(file, wh):
    verify(file.resolve() in known, file)
    with Image.open(file) as image:
        if wh:
            verify(image.size == wh, file)
        return image.convert('RGBA')


def pixels(frame, origin, size):
    x, y = origin
    verify(x >= 0 and y >= 0 and x+size <= frame.width and y+size <= frame.height, origin)
    return frame.crop((x, y, x+size, y+size)).tobytes()


def collect(folder, index, kind, atlas=None, heads=None):
    data = json.loads((folder / index).read_text())
    for row in data['frames']:
        key = row.get('key', row.get('id'))
        name = row.get('name',key)
        art = folder / row.get('file',f'frames/{key}.png')
        frame = picture(art,(128,128))
        rgba = frame.tobytes()
        hashed = hashlib.sha256(rgba).hexdigest()
        verify(hashed not in names and frame.getbbox(), f'Empty or repeated {key}')
        names.add(hashed)
        verify(row.get('sha256RGBA',hashed) == hashed, f'RGBA mismatch {key}')
        verify(set(rgba[3::4]) == {0,255}, f'Alpha {key}')
        cell = row.get('cell')
        if atlas:
            # C01–08 and C09–16 have independent cell coordinates.
            if folder.name=='enemy-study-01':
                atlas,heads=art.parent.parent/'stances.png',art.parent.parent/'headshots.png'
            point = (cell['x'],cell['y']) if isinstance(cell,dict) else tuple(cell[:2])
            verify(pixels(picture(folder/atlas,None),point,128) == rgba, f'Atlas {key}')
        if key in probe['sourceGridOrigins']:
            origin = probe['sourceGridOrigins'][key]
            portrait = 'scripts/sprites/portrait.ts#sourceGridOrigins'
        else:
            origin = row.get('portraitOrigin',row.get('head',[])[:2])
            path = folder / row.get('portrait',row.get('headshot',f'headshots/{key}.png'))
            portrait = relative(path)
            verify(picture(path,(64,64)).tobytes() == pixels(frame,origin,64), f'Portrait {key}')
        crop = pixels(frame,origin,64)
        if heads:
            verify(pixels(picture(folder/heads,None),[k//2 for k in point],64) == crop,
                   f'Portrait atlas {key}')
        crop_hash = hashlib.sha256(crop).hexdigest()
        verify(crop_hash not in crops, f'Duplicate portrait {key}')
        crops.add(crop_hash)
        if kind == 'Person':
            family, pool, base = key,'Player or NPC',key
        else:
            runtime_name = 'Courier' if key=='C01' else name
            f = casts.get(runtime_name)
            family = f['family'] if f else ''
            pool = f['pool'] if f else 'Unassigned'
            base = row.get('baseId',key)
            if f:
                draws[runtime_name].append(key)
                verify(row.get('pool',pool) == pool and row.get('family',family) == family,key)
        actors.append(dict(key=key,base=base,kind=kind,art_name='Porcelain carp' if base=='C25' else name,
                           runtime_family=family,pool=pool,stance=relative(art),portrait=portrait,
                           crop_x=origin[0],crop_y=origin[1],lift=row.get('lift',0),
                           stance_rgba=hashed,portrait_rgba=crop_hash))


collect(V/'source-grid-128','characters.json','Person','characters.png')
collect(A/'sheet-d','characters.json','Person','characters.png','headshots.png')
for sheet in 'ABCDEF':
    collect(A/'players-04d-v1'/sheet,'frames.json','Person','characters.png','headshots.png')
for group in ['shared-08-v1','ledger-08-v2']:
    collect(A/group,'characters.json','Person')
verify([a['key'] for a in actors] == probe['models'],'Character identity/order')
for folder,prefix in [('enemy-study-01','roster/'),('creature-study-02',''),('cast-06a-v1','')]:
    collect(A/folder,'creatures.json','Creature',prefix+'stances.png',prefix+'headshots.png')
collect(A/'tidehouse-snail-v2','creatures.json','Creature')
creatures = [a for a in actors if a['kind']=='Creature']
expected = {f'C{n:02d}' for n in range(1,26)}-{'C19'}
verify({x['base'] for x in creatures} == expected,'Creature bases')
verify({x['key'] for x in creatures} == (expected-{'C25'})|{'A1','B1','B2','B3','A4','B4'},'Drawings')
verify(set(casts) == set(draws), f'Uncovered cast {set(casts)-set(draws)}')
print('Manifests',len(packages),'entries',len(entries),'actors',len(actors),'crops',len(crops))

# Trace ingredients that can be missed when an approved folder contains only
# screens or code excerpts. Hash matches are evidence of location, not permission
# to ship review scripts, comparison data, or whole screenshots.
external = []
textures = {}
for batch in ['04c-v5','04d-v6','06c-v6','07c-v4','08i-v3','09d-v2','UI-Review-v2']:
    ui = batch == 'UI-Review-v2'
    package = batch if ui else 'Batch-'+batch
    listing = V/'review/ui-v2/SHA256SUMS' if ui else V/('batch-'+batch+'.sha256')
    for name,sha in manifest(listing).items():
        if batch == '04c-v5' and name not in ['source/type.cjs','source/art/Crossing.png','source/art/Title.png']: continue
        if batch == '04d-v6' and name!='source/font.cjs': continue
        if batch == '06c-v6' and not (name.endswith('-leather.png') or name in ['source/panels.js','source/layout.js','source/stages.mjs']): continue
        if batch == '07c-v4' and not (name.startswith('source/') and
                (name.endswith(('.cjs','.js')) or name in ['source/inputs/grove.png','source/inputs/hills.json'])): continue
        verify(sha not in retired,'Retired '+name)
        if options.reviews:
            path = options.reviews/package/name
            verify(path.is_file() and digest(path)==sha,f'Check exported {package}/{name}')
            if name.endswith('-leather.png'):
                verify(Image.open(path).size==(140,270),path)
        if name.endswith('-leather.png'):
            textures[Path(name).stem[:-8]]=sha
        if batch=='08i-v3' and name.startswith(('source/scripts/','source/src/')):
            local=name[len('source/'):]
            verify(digest(ROOT/local)==sha,local)
            by_sha[sha].append(local)
        external.append(dict(package=package,file=name,sha256=sha,repository_match=' | '.join(by_sha.get(sha,[]))))
verify(set(textures)=={v['theme'] for v in probe['themes'].values()},'Theme coverage')

def dimensions(group, name, size):
    with Image.open(A/group/name) as im:
        verify(im.size==size,(name,im.size,size))


for stage in ['environments','fields-06c-v3','fields-06c-v5']:
    for p in (A/stage).glob('*.png'):
        if p.name != 'Panels.png' and not p.name.endswith('-leather.png'):
            dimensions(stage,p.name,(680,540))
for group,name in [('bellwater-08a-v3','Bell-Steps'),('mill-town-08b-v3','Mill-Yard'),
                   ('market-lane-08a-v5','Market-Lane'),('interface-04c-v5','Crossing')]:
    dimensions(group,name+'.png',(960,540) if name=='Crossing' else (680,540))
for town in ['Bellwater','Mill']:
    for role in ['Rest','Market','Fusion','Flaws']:
        dimensions('daylight-08g-v1',f'art/{town}-{role}.png',(680,540))
places=['Bellwater','Mill-Town','Flooded-Belfry','Sunken-Kiln','Moon-Orchard','Lantern-Weir','Westwind-Mill','Glassmakers-Arch']
verify([p['id'] for p in json.loads((A/'locations-07b-v5/places.json').read_text())]==places,'Location order')
for place in places:
    dimensions('locations-07b-v5','sprites/'+place+'.png',(256,256))
for place in places[:3]+['Lantern-Weir']:
    verify((A/f'locations-07b-v5/water/{place}-River.png').is_file(),place)
dimensions('roadside-07a-v4','Trees-160.png',(640,160))
for room in ['Belfry','Kiln']:
    dimensions('dungeon-water-v1',f'source/{room}.png',(4160,2304))
for scene in ['Moonlit-Belfry','Flooded-Belfry','Sunken-Kiln']:
    verify((A/f'dungeon-water-v1/source/{scene}/terrain.js').is_file(),scene)
features={'exit':'town-exit','up':'ascent','down':'descent grate','key':'key','chest':'chest chest-open',
          'secret':'cache cache-empty','valve':'wheel wheel-turned','merchant':'resident','bell':'bell',
          'seal':'seal','relic':'relic'}
verify(set(features)==set(probe['probes']['roles']),'Unknown site')
for group in ['belfry-09b-v1','kiln-09c-v1']:
    for stem in (' '.join(features.values())+' town-lift').split():
        if stem!='resident': verify(A/group/'art'/(stem+'.png') in known,group+'/'+stem)
for group,n,frames in [('music-10a-v1',2,None),('music-10b-v1',3,None),
                        ('music-10c-v1',4,[2688000,46400,119040,251200]),('pulse-10a-v2',6,None)]:
    paths=sorted((A/group).rglob('*.wav'))
    verify(len(paths)==n,group)
    if frames:
        for f,length in zip(paths,frames):
            with wave.open(str(f)) as w:
                verify(w.getnframes()==length,f)
    if group=='pulse-10a-v2': verify(all(f.parent.name=='B' for f in paths),group)
print('External review inputs',len(external),'local matches',sum(bool(x['repository_match']) for x in external))
print('Textures only in exports',[t for t,h in textures.items() if not by_sha[h]])
print('Files by type',Counter(Path(e['path']).suffix for e in entries))

if errors: raise SystemExit('Check failed: '+str(errors[:14]))

# Validate the manually reviewed state matrix against the TypeScript unions.
matrix=list(csv.DictReader((C/'states.psv').read_text().splitlines(),delimiter='|'))
keys=set()
classified=set()
for i,row in enumerate(matrix,1):
    verify(None not in row and row['Remaining work'] and int(row['ID'])==i,row)
    for name in row['Approved evidence'].split():
        verify(name in {p.name for p in packages}|{'Batch-08i-v3','UI-Review-v2'},name)
        classified.add(name)
    for path in row['Engine source'].split():
        verify((ROOT/path).is_file(),path)
    for key in row['State keys'].split():
        verify(key not in keys, 'Duplicate '+key)
        keys.add(key)
expected={f"{cat}:{name.replace(' ','_')}" for cat,items in probe['states'].items() for name in items}
verify(keys==expected,f'Unreviewed or obsolete states {keys^expected}')
superseded={'bellwater-fusion-08e-v4-02','mill-fusion-08e-v6','bellwater-market-08d-v11',
            'mill-market-08d-v15','inns-08c-v2'}
classified.update(['sheet-d','players-04d-v1','creature-study-02','enemy-study-01','tidehouse-snail-v2',
                   'market-lane-08a-v5',*superseded])
verify(not ({p.name for p in packages}-classified),'Unclassified approval directory')
# Classify by purpose, not by whether a file lives in an approved folder.
frames={x[k] for x in actors for k in ['stance','portrait']}
for path in sorted((V/'source-grid-128').rglob('*')):
    if path.is_file():
        entries.append(dict(path=relative(path),size=('%dx%d'%Image.open(path).size if path.suffix=='.png' else ''),
                            bytes=path.stat().st_size,sha256=digest(path)))
for e in entries:
    p=ROOT/e['path']
    folder=p.relative_to(A).parts[0] if p.is_relative_to(A) else 'source-grid-128'
    purpose='Reference or supporting material'
    if e['path'] in frames: purpose='Indexed drawing or crop'
    elif folder in superseded: purpose='Earlier room lighting - use 08g'
    elif folder=='market-lane-08a-v5': purpose='Reserved for another location'
    elif folder in ('launcher-01','favicon-01'): purpose='Launcher reference'
    elif p.suffix=='.wav':purpose='Audio master'
    elif p.parent.name=='art' and folder=='daylight-08g-v1':purpose='Service background'
    elif p.name in ('Bell-Steps.png','Mill-Yard.png','Crossing.png','Title.png'):purpose='Scene or title layer'
    elif folder in ('environments','fields-06c-v3','fields-06c-v5') and e['size']=='680x540':purpose='Battlefield'
    elif folder=='locations-07b-v5' and p.parent.name=='sprites':purpose='Location sprite'
    elif p.name=='Trees-160.png':purpose='Vegetation atlas'
    elif folder=='dungeon-water-v1' and e['size']=='4160x2304':purpose='Corrected water source'
    elif folder in ('belfry-09a-v3','belfry-09b-v1','kiln-09c-v1') and p.parent.name=='art':
        if p.stem=='water':purpose='Earlier water - use dungeon-water-v1'
        elif p.stem in ('Rowan','Sexton','Owl','Crab','Newt','P31','P26','P38','P64','design-06'):
            purpose='Example actor - replace with runtime cast'
        else:purpose='Dungeon material or prop - check revision and geometry'
    e['purpose']=purpose
verify(sum(x['purpose']=='Battlefield' for x in entries)==7,'Stage count')
verify(len(actors)==101 and len(crops)==101,'Roster size')
if errors: raise SystemExit('Check failed: '+str(errors[:20]))
print('Rows',len(matrix),'keys',len(keys),'classified files',len(entries))
print(dict(Counter(r['First action'] for r in matrix)))
table('coverage.csv',matrix)
table('files.csv',entries)
table('drawings.csv',actors)
table('review-inputs.csv',external)
probe['castDrawings']=dict(draws)
probe['objectSources']=features
probe['panelTextures']=textures
output('journey.json',json.dumps(probe,indent=2,ensure_ascii=False)+'\n')
if errors: raise SystemExit('\n'.join(errors))
print('PASS', 'with external review exports' if options.reviews else 'repository checks only')
