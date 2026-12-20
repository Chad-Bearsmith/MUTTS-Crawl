"""Verify every exported set. Run with the scratch folder and output folder."""
import collections as co
import csv
import gzip
import io
import json
from pathlib import Path
import sys
import zipfile

root, out = map(Path, sys.argv[1:])
repo = Path(__file__).resolve().parents[1]
prefix = "MUTTS-Build-Review-15"
seeds = {8,9,29,16,51,75,12,34,26,36,20,86,102,53,2,13,21,22,17,23}
pilot = {8,9,16,29,51,75,26,36}
layer = {26,34,86}
names = {"Kiln", "Molting"}
groups = ["keep","take","trim","support"]
expected = {(s,r) for r in groups for s in (pilot if r == "support" else seeds)}


def read(path):
    return json.loads(gzip.decompress(path.read_bytes()))


def group(rows, *cols):
    d = co.defaultdict(list)
    for row in rows:
        d[tuple(row[k] for k in cols)].append(row)
    return d


def csvbytes(rows):
    f = io.StringIO(newline="")
    w = csv.DictWriter(f, fieldnames=list(dict.fromkeys(k for row in rows for k in row)))
    w.writeheader()
    w.writerows(rows)
    return f.getvalue().encode("utf-8-sig")


def validate():
    histories, options, cuts, support, checks, organic, index = [], [], [], [], [], [], {}
    forks, bands, routes = set(), set(), []
    for s, r in sorted(expected):
        key = f"{s}-{r}"
        data = read(root / (key + ".data.gz"))
        check = read(root / (key + ".check.gz"))
        save = read(root / (key + ".save.gz"))
        last = data["rows"][-1]
        assert len(save["history"]) == check["commands"] == last["commands"]
        assert save["seed"] == s and save["choice"] == s % 3
        assert last["attempt"] == check["checkedRows"] <= 72
        assert last["attempt"] == 72 or last["band"] == 200
        assert all(a["seed"] == s and a["route"] == r for a in data["rows"])
        assert sum(a["type"] == "finish" for a in save["history"]) == check["fights"]
        assert sum(len(a["train"]) for a in save["history"] if a["type"] == "training") == check["training"]
        flees = sum(a["type"] == "flee" for a in save["history"])
        for a in data["rows"]:
            if a["band"] >= 150:
                index.setdefault((s,r,a["band"]),a)
        bands |= {(s,r,b) for b in check["bands"]}
        forks |= {(s,b) for b in check["forks"]}
        histories.extend(data["rows"])
        for dest, kind in [(options,"events"),(cuts,"cuts"),(support,"support")]:
            dest.extend(dict(seed=s,route=r,**x) for x in data.get(kind,[]))
        exchanges = [a for a in data["events"] if a["action"] == "exchange"]
        assert all(a["total"]+a["gain"]-a["projected"] == 25 and a["projected"] >= 60 for a in exchanges)
        assert r != "keep" or not exchanges
        checks.append(dict(seed=s,route=r,commands=last["commands"],attempts=check["checkedRows"],
                           finished=check["fights"],fled=flees,trained=check["training"],paid=check["paid"]))
        organic.extend(check["encounters"])
        routes.append(dict(**last,offers=sum(e["offer"] for e in data["events"]),
                           at=exchanges[0]["bp"] if exchanges else 0,
                           cuts=len(data.get("cuts",[])),support=", ".join(x["target"] for x in data.get("support",[]))))
    assert set(index) == bands
    full = {(s,r) for s,r,b in bands if b == 200}
    required = {"pilot": {(s,"take",200) for s in pilot},
                "earlier": {(s,r,b) for s,r,b in bands if r == "take" and b in (150,175)},
                "test": {(s,r,200) for s,r in full},
                "fresh": {(s,r,200) for s,r in full if r != "keep"},
                "layer": {(s,"take",200) for s in layer},
                "fork": {(s,r,b) for s,b in forks for r in ["free","innate"]}}
    duels, seen, decks = [], set(), {}
    for sample, keys in required.items():
        rows = [dict(sample=sample, **r) for f in sorted(root.glob(sample+"-*.results.gz")) for r in read(f)]
        splits = group(rows, "seed","route","band")
        assert keys == set(splits), (sample, keys-set(splits), set(splits)-keys)
        duels.extend(rows)
        for (s,r,b), matches in splits.items():
            by = group(matches,"draw")
            modes = {"pilot":{"base","far","kite","press","far-kite-press"},"layer":{"base","skip"}}.get(sample,{"base"})
            n = {"pilot":3,"test":5,"fresh":4,"fork":3,"earlier":3,"layer":8}[sample]
            expect = {k:n for k in names}
            if sample == "fresh" and r == "take":
                expect.update(Breakwater=2,Marksman=2)
            assert co.Counter(z[0]["plan"] for z in by.values()) == expect
            for (draw,), z in by.items():
                assert len(z) == len(modes) and set(a["mode"] for a in z) == modes
                assert len(set(a["first"] for a in z)) == 1
                assert all(a["first"] in {"player","enemy0"} and a["won"] in (0,1) for a in z)
                if sample != "fork":
                    assert all(a["total"] == index[s,r,b]["total"] for a in z)
                for a in z:
                    k = (draw,s,b,r,a["mode"])
                    assert k not in seen
                    seen.add(k)
            deckkey = (sample,s if sample == "fresh" else 0)
            keys = {k[0] for k,v in by.items() if v[0]["plan"] in names}
            assert decks.setdefault(deckkey,keys) == keys
        if sample == "fork":
            for pair in group(rows,"seed","band","draw").values():
                a,c = sorted(pair,key=lambda x:x["route"])
                assert a["first"] == c["first"] and a["total"]-c["total"] == 25
    assert sum(map(len,decks.values())) == len(set.union(*decks.values()))
    return {"routes":routes,"attempts":histories,"guard-menus":options,"removals":cuts,
            "passives":support,"replays":checks,"journey-opponents":organic,"duels":duels}


def export(tables):
    out.mkdir(exist_ok=True,parents=True)
    # Compact array inputs keep HTML usable offline, including on phones.
    payload = {}
    for table,cols in [("duels","sample seed route band plan mode first won acted"),
                       ("routes","seed plan route attempt clears power name bp total innate offers at cuts support")]:
        cols = cols.split()
        if table == "duels":
            pool = [list(dict.fromkeys(a[k] for a in tables[table])) for k in cols]
            packed = "".join(chr(65+values.index(a[k])) for a in tables[table] for k,values in zip(cols,pool))
            payload[table] = [cols,pool,packed]
        else:
            payload[table] = [cols,[[a[k] for k in cols] for a in tables[table]]]
    payload["commands"] = sum(a["commands"] for a in tables["replays"])
    text = (repo/"scripts/review15.html").read_text()
    html = text.replace("/*DATA*/",json.dumps(payload,separators=(",",":")).replace("</","<\\/"))
    (out/(prefix+".html")).write_text(html)
    with zipfile.ZipFile(out/(prefix+".zip"),"w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for key,rows in tables.items():
            z.writestr(key+".csv",csvbytes(rows))
        z.write(repo/"docs/BUILD-REVIEW-15.md","README.md")
        for f in (repo/"scripts").glob("review15*"):
            z.write(f,"scripts/"+f.name)
        z.write(repo/"scripts/review11-play.mjs","scripts/review11-play.mjs")


if __name__ == "__main__":
    data=validate()
    print({k:len(v) for k,v in data.items()})
    export(data)
